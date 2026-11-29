import dayjs from 'dayjs';
import { Response, Router } from 'express';
import { Types } from 'mongoose';
import { AuthedRequest, requireAuth, requireRole } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { ActivityLog } from '../models/ActivityLog';
import { Assignment } from '../models/Assignment';
import { Chapter } from '../models/Chapter';
import { Course } from '../models/Course';
import { CourseAnnouncement } from '../models/CourseAnnouncement';
import { Enrollment } from '../models/Enrollment';
import { Lesson } from '../models/Lesson';
import { LessonProgress } from '../models/LessonProgress';
import { Notification } from '../models/Notification';
import { Submission } from '../models/Submission';
import { logActivity } from '../services/activityService';
import { createAndSendNotification } from '../services/notificationService';
import { emitToCourse, emitToUser } from '../sockets/index';
import { calculateAveragePercentage, calculateCourseProgress } from '../utils/learningMath';

const router = Router();

router.get(
  '/enrollments/mine',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const enrollments = await Enrollment.find({ student: req.user!._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'teacher', select: 'fullName avatar' },
        ],
      })
      .sort({ lastAccessedAt: -1 })
      .lean();

    const valid = enrollments.filter((e) => Boolean(e.course));
    const courseIds = valid.map((e) => (e.course as unknown as { _id: Types.ObjectId })._id);

    const lessons = await Lesson.find({ course: { $in: courseIds }, isPublished: true })
      .select('_id course title order')
      .sort({ order: 1 })
      .lean();

    const enriched = valid.map((e) => {
      const cid = String((e.course as unknown as { _id: Types.ObjectId })._id);
      const courseLessons = lessons.filter((l) => String(l.course) === cid);
      const completedSet = new Set((e.completedLessons || []).map(String));
      const nextLesson =
        courseLessons.find((l) => !completedSet.has(String(l._id))) || courseLessons[0] || null;
      return {
        ...e,
        totalLessons: courseLessons.length,
        completedCount: completedSet.size,
        nextLesson,
      };
    });

    res.json({ enrollments: enriched });
  }),
);

router.post(
  '/enrollments',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { courseId } = req.body ?? {};
    if (!courseId) throw new HttpError(400, 'Thiếu mã khóa học');

    const course = await Course.findById(courseId);
    if (!course || course.status !== 'Published') {
      throw new HttpError(404, 'Khóa học hiện không khả dụng để ghi danh');
    }

    const existing = await Enrollment.findOne({ student: req.user!._id, course: course._id });
    if (existing) {
      throw new HttpError(409, 'Bạn đã ghi danh khóa học này rồi');
    }

    const currentCount = await Enrollment.countDocuments({ course: course._id });
    if (currentCount >= course.maxStudents) {
      throw new HttpError(400, 'Khóa học đã đạt sĩ số tối đa');
    }

    const enrollment = await Enrollment.create({
      student: req.user!._id,
      course: course._id,
      status: 'active',
      progress: 0,
      completedLessons: [],
    });

    await logActivity({
      user: req.user!._id,
      action: 'ENROLLED',
      description: `${req.user!.fullName} đã ghi danh khóa "${course.title}"`,
      targetType: 'Course',
      targetId: course._id.toString(),
    });

    await createAndSendNotification({
      recipient: course.teacher,
      title: 'Học viên mới ghi danh',
      message: `${req.user!.fullName} vừa tham gia "${course.title}"`,
      type: 'enrollment',
      relatedId: course._id.toString(),
      link: `/teacher/students?courseId=${course._id.toString()}`,
    });

    res.status(201).json({ enrollment });
  }),
);

router.get(
  '/progress/course/:courseId',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const courseId = String(req.params.courseId);
    const course = await Course.findById(courseId)
      .populate('category', 'name slug icon')
      .populate('teacher', 'fullName email avatar bio')
      .lean();
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');

    const isTeacherOrAdmin =
      req.user!.role === 'admin' || String(course.teacher._id) === req.user!._id;

    let enrollment = await Enrollment.findOne({
      student: req.user!._id,
      course: course._id,
    });

    if (!enrollment && !isTeacherOrAdmin) {
      throw new HttpError(403, 'Vui lòng ghi danh khóa học để vào phòng học');
    }

    if (enrollment) {
      enrollment.lastAccessedAt = new Date();
      await enrollment.save();
    }

    const [chapters, lessons, progressDocs, announcements] = await Promise.all([
      Chapter.find({ course: course._id }).sort({ order: 1 }).lean(),
      Lesson.find({ course: course._id, ...(isTeacherOrAdmin ? {} : { isPublished: true }) })
        .sort({ order: 1 })
        .lean(),
      LessonProgress.find({ student: req.user!._id, course: course._id }).lean(),
      CourseAnnouncement.find({ course: course._id })
        .populate('teacher', 'fullName avatar')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const progressMap = new Map(progressDocs.map((p) => [String(p.lesson), p]));

    const curriculum = chapters.map((ch) => ({
      ...ch,
      lessons: lessons
        .filter((l) => String(l.chapter) === String(ch._id))
        .map((l) => {
          const lp = progressMap.get(String(l._id));
          return {
            ...l,
            isCompleted: Boolean(lp?.isCompleted),
            notes: lp?.notes || '',
          };
        }),
    }));

    res.json({
      course,
      enrollment,
      curriculum,
      announcements,
    });
  }),
);

router.post(
  '/progress/lessons/:lessonId/complete',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) throw new HttpError(404, 'Không tìm thấy bài học');

    const enrollment = await Enrollment.findOne({
      student: req.user!._id,
      course: lesson.course,
    });
    if (!enrollment) {
      throw new HttpError(403, 'Bạn cần ghi danh khóa học này trước');
    }

    const desired =
      typeof req.body?.completed === 'boolean' ? req.body.completed : true;

    await LessonProgress.findOneAndUpdate(
      { student: req.user!._id, lesson: lesson._id },
      {
        student: req.user!._id,
        course: lesson.course,
        lesson: lesson._id,
        isCompleted: desired,
        completedAt: desired ? new Date() : undefined,
        lastViewedAt: new Date(),
      },
      { upsert: true, new: true },
    );

    const publishedLessons = await Lesson.find({
      course: lesson.course,
      isPublished: true,
    }).select('_id');
    const publishedIds = publishedLessons.map((l) => l._id.toString());

    const completedRecords = await LessonProgress.find({
      student: req.user!._id,
      course: lesson.course,
      isCompleted: true,
    }).select('lesson');

    const completedIds = completedRecords.map((r) => r.lesson.toString());
    const progress = calculateCourseProgress(completedIds, publishedIds);

    enrollment.completedLessons = completedRecords.map((r) => r.lesson);
    enrollment.progress = progress;
    enrollment.lastAccessedAt = new Date();
    if (progress === 100 && enrollment.status !== 'completed') {
      enrollment.status = 'completed';
      enrollment.completedAt = new Date();
    } else if (progress < 100 && enrollment.status === 'completed') {
      enrollment.status = 'active';
      enrollment.completedAt = undefined;
    }
    await enrollment.save();

    const course = await Course.findById(lesson.course).select('teacher title');
    const eventPayload = {
      studentId: req.user!._id,
      courseId: lesson.course.toString(),
      lessonId: lesson._id.toString(),
      completed: desired,
      progress,
    };

    emitToUser(req.user!._id, 'progress:updated', eventPayload);
    if (course) {
      emitToUser(course.teacher.toString(), 'progress:updated', eventPayload);
    }
    emitToCourse(lesson.course.toString(), 'progress:updated', eventPayload);

    await logActivity({
      user: req.user!._id,
      action: desired ? 'LESSON_COMPLETED' : 'LESSON_UNCHECKED',
      description: `${req.user!.fullName} đã đánh dấu "${lesson.title}" là ${desired ? 'hoàn thành' : 'chưa hoàn thành'}`,
      targetType: 'Lesson',
      targetId: lesson._id.toString(),
    });

    res.json({
      progress,
      completedLessons: completedIds,
      status: enrollment.status,
    });
  }),
);

router.patch(
  '/progress/lessons/:lessonId/notes',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) throw new HttpError(404, 'Không tìm thấy bài học');

    const notes = typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 5000) : '';
    const record = await LessonProgress.findOneAndUpdate(
      { student: req.user!._id, lesson: lesson._id },
      {
        student: req.user!._id,
        course: lesson.course,
        lesson: lesson._id,
        notes,
        lastViewedAt: new Date(),
      },
      { upsert: true, new: true },
    );
    res.json({ notes: record.notes });
  }),
);

router.get(
  '/progress/student-dashboard',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const studentId = req.user!._id;
    const enrollments = await Enrollment.find({ student: studentId })
      .populate({
        path: 'course',
        populate: [
          { path: 'category', select: 'name icon' },
          { path: 'teacher', select: 'fullName avatar' },
        ],
      })
      .sort({ lastAccessedAt: -1 })
      .lean();

    const activeEnrollments = enrollments.filter((e) => Boolean(e.course));
    const courseIds = activeEnrollments.map(
      (e) => (e.course as unknown as { _id: Types.ObjectId })._id,
    );

    const [assignments, submissions, completedLessonsDocs, notifications, activityLogs, lessons] =
      await Promise.all([
        Assignment.find({ course: { $in: courseIds }, status: 'Published' })
          .populate('course', 'title slug')
          .sort({ dueDate: 1 })
          .lean(),
        Submission.find({ student: studentId }).lean(),
        LessonProgress.find({ student: studentId, isCompleted: true })
          .populate('lesson', 'duration title')
          .sort({ completedAt: -1 })
          .lean(),
        Notification.find({ recipient: studentId }).sort({ createdAt: -1 }).limit(6).lean(),
        ActivityLog.find({ user: studentId }).sort({ createdAt: -1 }).limit(8).lean(),
        Lesson.find({ course: { $in: courseIds }, isPublished: true }).select('_id course duration').lean(),
      ]);

    const subMap = new Map(submissions.map((s) => [String(s.assignment), s]));
    const now = new Date();
    const threeDaysLater = dayjs(now).add(5, 'day').toDate();

    let pendingAssignments = 0;
    let dueSoonCount = 0;
    const upcomingAssignments = assignments
      .map((a) => {
        const sub = subMap.get(String(a._id));
        const isDone = Boolean(sub);
        if (!isDone) {
          pendingAssignments += 1;
          if (new Date(a.dueDate) >= now && new Date(a.dueDate) <= threeDaysLater) {
            dueSoonCount += 1;
          }
        }
        return {
          ...a,
          submission: sub || null,
        };
      })
      .filter((a) => !a.submission || a.submission.status === 'Returned')
      .slice(0, 6);

    const assignMap = new Map(assignments.map((a) => [String(a._id), a.maxScore]));
    const averageScore = calculateAveragePercentage(
      submissions.map((s) => ({
        score: s.score,
        maxScore: assignMap.get(String(s.assignment)) || 100,
        status: s.status,
      })),
    );

    const totalProgress =
      activeEnrollments.length > 0
        ? Math.round(
            activeEnrollments.reduce((acc, e) => acc + (e.progress || 0), 0) /
              activeEnrollments.length,
          )
        : 0;

    const viDays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    // Dữ liệu biểu đồ tuần tính từ thời gian hoàn thành bài học thực tế
    const weeklySeries = Array.from({ length: 7 }).map((_, idx) => {
      const day = dayjs().subtract(6 - idx, 'day');
      const dayStart = day.startOf('day').toDate();
      const dayEnd = day.endOf('day').toDate();
      const dayDocs = completedLessonsDocs.filter((d) => {
        const dt = d.completedAt ? new Date(d.completedAt) : null;
        return dt && dt >= dayStart && dt <= dayEnd;
      });
      const minutes = dayDocs.reduce(
        (sum, d) => sum + ((d.lesson as { duration?: number } | null)?.duration || 20),
        0,
      );
      return {
        day: viDays[day.day()],
        lessons: dayDocs.length,
        minutes,
      };
    });

    const courseBreakdown = activeEnrollments.map((e) => {
      const courseObj = e.course as unknown as { _id: Types.ObjectId; title: string };
      const totalCourseLessons = lessons.filter(
        (l) => String(l.course) === String(courseObj._id),
      ).length;
      return {
        courseId: String(courseObj._id),
        title: courseObj.title,
        progress: e.progress,
        completed: e.completedLessons.length,
        total: totalCourseLessons,
      };
    });

    res.json({
      stats: {
        totalEnrolled: activeEnrollments.length,
        inProgressCount: activeEnrollments.filter((e) => e.status === 'active').length,
        completedCoursesCount: activeEnrollments.filter((e) => e.status === 'completed').length,
        completedLessonsCount: completedLessonsDocs.length,
        totalProgress,
        pendingAssignments,
        dueSoonCount,
        averageScore,
      },
      weeklySeries,
      courseBreakdown,
      enrollments: activeEnrollments,
      upcomingAssignments,
      notifications,
      activityLogs,
    });
  }),
);

router.get(
  '/progress/teacher-dashboard',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const courseFilter = req.user!.role === 'admin' ? {} : { teacher: req.user!._id };
    const courses = await Course.find(courseFilter).select('_id title status level createdAt').lean();
    const courseIds = courses.map((c) => c._id);

    const [enrollments, assignments, recentLogs] = await Promise.all([
      Enrollment.find({ course: { $in: courseIds } })
        .populate('student', 'fullName avatar')
        .lean(),
      Assignment.find({ course: { $in: courseIds } }).select('_id title course maxScore').lean(),
      ActivityLog.find({ targetId: { $in: courseIds.map(String) } })
        .populate('user', 'fullName avatar role')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const assignmentIds = assignments.map((a) => a._id);
    const submissions = await Submission.find({ assignment: { $in: assignmentIds } })
      .populate('student', 'fullName avatar')
      .populate('assignment', 'title course maxScore')
      .sort({ submittedAt: -1 })
      .lean();

    const uniqueStudents = new Set(
      enrollments.map((e) => String((e.student as { _id: unknown } | null)?._id || e.student)),
    );
    const pendingGrading = submissions.filter(
      (s) => s.status === 'Submitted' || s.status === 'Late',
    );

    const courseChart = courses.map((c) => {
      const cEnr = enrollments.filter((e) => String(e.course) === String(c._id));
      const avgCompletion =
        cEnr.length > 0
          ? Math.round(cEnr.reduce((acc, e) => acc + (e.progress || 0), 0) / cEnr.length)
          : 0;
      const cAssignIds = new Set(
        assignments.filter((a) => String(a.course) === String(c._id)).map((a) => String(a._id)),
      );
      const cSubs = submissions.filter((s) =>
        cAssignIds.has(String((s.assignment as { _id: unknown })._id)),
      );
      const avgScore = calculateAveragePercentage(
        cSubs.map((s) => ({
          score: s.score,
          maxScore: (s.assignment as { maxScore?: number }).maxScore || 100,
          status: s.status,
        })),
      );
      return {
        courseId: String(c._id),
        name: c.title.length > 22 ? `${c.title.slice(0, 20)}…` : c.title,
        students: cEnr.length,
        completion: avgCompletion,
        avgScore,
      };
    });

    const overallCompletion =
      enrollments.length > 0
        ? Math.round(
            enrollments.reduce((acc, e) => acc + (e.progress || 0), 0) / enrollments.length,
          )
        : 0;

    res.json({
      stats: {
        totalCourses: courses.length,
        totalStudents: uniqueStudents.size,
        totalAssignments: assignments.length,
        needsGradingCount: pendingGrading.length,
        newSubmissionsCount: pendingGrading.length,
        overallCompletion,
      },
      courseChart,
      pendingGrading: pendingGrading.slice(0, 8),
      recentActivity: recentLogs,
    });
  }),
);

export default router;
