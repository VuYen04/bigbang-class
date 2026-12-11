import { Response, Router } from 'express';
import mongoose from 'mongoose';
import { AuthedRequest, optionalAuth, requireAuth, requireRole } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { Assignment } from '../models/Assignment';
import { syncAssignmentData } from '../services/assignmentDataService';
import { Chapter } from '../models/Chapter';
import { Course } from '../models/Course';
import { CourseAnnouncement } from '../models/CourseAnnouncement';
import { Enrollment } from '../models/Enrollment';
import { Lesson } from '../models/Lesson';
import { Submission } from '../models/Submission';
import { logActivity } from '../services/activityService';
import { broadcastNotificationToUsers } from '../services/notificationService';
import { calculateAveragePercentage, escapeRegex, isSafeHttpUrl, slugify } from '../utils/learningMath';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const teacher = typeof req.query.teacher === 'string' ? req.query.teacher.trim() : '';
    const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
    const enrollmentFilter =
      typeof req.query.enrollmentStatus === 'string' ? req.query.enrollmentStatus.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

    const query: Record<string, unknown> = { status: 'Published' };

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: rx }, { description: rx }];
    }
    if (category && mongoose.isValidObjectId(category)) {
      query.category = new mongoose.Types.ObjectId(category);
    }
    if (teacher && mongoose.isValidObjectId(teacher)) {
      query.teacher = new mongoose.Types.ObjectId(teacher);
    }
    if (level === 'Beginner' || level === 'Intermediate' || level === 'Advanced') {
      query.level = level;
    }

    let enrolledCourseIds: string[] = [];
    if (req.user) {
      const myEnrollments = await Enrollment.find({ student: req.user._id }).select('course progress status');
      enrolledCourseIds = myEnrollments.map((e) => e.course.toString());
      if (enrollmentFilter === 'enrolled') {
        query._id = { $in: enrolledCourseIds.map((id) => new mongoose.Types.ObjectId(id)) };
      } else if (enrollmentFilter === 'not-enrolled') {
        query._id = { $nin: enrolledCourseIds.map((id) => new mongoose.Types.ObjectId(id)) };
      }
    }

    const total = await Course.countDocuments(query);
    const courses = await Course.find(query)
      .populate('category', 'name slug icon')
      .populate('teacher', 'fullName avatar bio')
      .sort({ createdAt: -1 })
      .lean();

    const courseIds = courses.map((c) => c._id);
    const [enrollmentCounts, lessonCounts] = await Promise.all([
      Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Lesson.aggregate([
        { $match: { course: { $in: courseIds }, isPublished: true } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
    ]);

    const enrollMap = new Map(enrollmentCounts.map((e) => [String(e._id), e.count as number]));
    const lessonMap = new Map(lessonCounts.map((l) => [String(l._id), l.count as number]));
    const enrolledSet = new Set(enrolledCourseIds);

    let enriched = courses.map((c) => ({
      ...c,
      studentCount: enrollMap.get(String(c._id)) || 0,
      lessonCount: lessonMap.get(String(c._id)) || 0,
      isEnrolled: enrolledSet.has(String(c._id)),
    }));

    if (sort === 'popular') {
      enriched = enriched.sort((a, b) => b.studentCount - a.studentCount);
    }

    const startIdx = (page - 1) * limit;
    const paged = enriched.slice(startIdx, startIdx + limit);

    res.json({
      courses: paged,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }),
);

router.get(
  '/teacher/mine',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const filter = req.user!.role === 'admin' ? {} : { teacher: req.user!._id };
    const courses = await Course.find(filter)
      .populate('category', 'name slug icon')
      .populate('teacher', 'fullName avatar')
      .sort({ updatedAt: -1 })
      .lean();

    const ids = courses.map((c) => c._id);
    const [enrollAgg, lessonAgg, assignmentAgg] = await Promise.all([
      Enrollment.aggregate([
        { $match: { course: { $in: ids } } },
        { $group: { _id: '$course', count: { $sum: 1 }, avgProgress: { $avg: '$progress' } } },
      ]),
      Lesson.aggregate([
        { $match: { course: { $in: ids } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Assignment.aggregate([
        { $match: { course: { $in: ids } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
    ]);

    const enrollMap = new Map(enrollAgg.map((e) => [String(e._id), e]));
    const lessonMap = new Map(lessonAgg.map((l) => [String(l._id), l.count as number]));
    const assignMap = new Map(assignmentAgg.map((a) => [String(a._id), a.count as number]));

    res.json({
      courses: courses.map((c) => {
        const stats = enrollMap.get(String(c._id));
        return {
          ...c,
          studentCount: stats ? stats.count : 0,
          avgProgress: stats ? Math.round(stats.avgProgress || 0) : 0,
          lessonCount: lessonMap.get(String(c._id)) || 0,
          assignmentCount: assignMap.get(String(c._id)) || 0,
        };
      }),
    });
  }),
);

router.get(
  '/:slugOrId',
  optionalAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const key = String(req.params.slugOrId);
    const course = mongoose.isValidObjectId(key)
      ? await Course.findById(key)
          .populate('category', 'name slug icon')
          .populate('teacher', 'fullName email avatar bio')
          .lean()
      : await Course.findOne({ slug: key })
          .populate('category', 'name slug icon')
          .populate('teacher', 'fullName email avatar bio')
          .lean();

    if (!course) {
      throw new HttpError(404, 'Không tìm thấy khóa học');
    }

    const isOwnerOrAdmin =
      req.user &&
      (req.user.role === 'admin' || String(course.teacher._id) === req.user._id);

    if (course.status !== 'Published' && !isOwnerOrAdmin) {
      throw new HttpError(403, 'Khóa học này hiện chưa được xuất bản');
    }

    const [chapters, lessons, studentCount, enrollment, announcements] = await Promise.all([
      Chapter.find({ course: course._id }).sort({ order: 1 }).lean(),
      Lesson.find({ course: course._id, ...(isOwnerOrAdmin ? {} : { isPublished: true }) })
        .sort({ order: 1 })
        .select('chapter title description duration order isPublished videoUrl materials')
        .lean(),
      Enrollment.countDocuments({ course: course._id }),
      req.user
        ? Enrollment.findOne({ student: req.user._id, course: course._id }).lean()
        : null,
      CourseAnnouncement.find({ course: course._id })
        .populate('teacher', 'fullName avatar')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const curriculum = chapters.map((ch) => ({
      ...ch,
      lessons: lessons.filter((l) => String(l.chapter) === String(ch._id)),
    }));

    res.json({
      course: {
        ...course,
        studentCount,
        lessonCount: lessons.length,
        isEnrolled: Boolean(enrollment),
        enrollment,
      },
      curriculum,
      announcements,
    });
  }),
);

router.post(
  '/',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const {
      title,
      slug: rawSlug,
      description,
      thumbnail,
      category,
      level,
      objectives,
      requirements,
      status,
      startDate,
      endDate,
      maxStudents,
      estimatedDuration,
      meetingUrl,
    } = req.body ?? {};

    if (!title || typeof title !== 'string' || title.trim().length < 3) {
      throw new HttpError(400, 'Tên khóa học phải có ít nhất 3 ký tự');
    }
    if (!description || typeof description !== 'string' || description.trim().length < 10) {
      throw new HttpError(400, 'Mô tả khóa học phải có ít nhất 10 ký tự');
    }
    if (!category || !mongoose.isValidObjectId(category)) {
      throw new HttpError(400, 'Vui lòng chọn danh mục hợp lệ');
    }
    if (meetingUrl && !isSafeHttpUrl(String(meetingUrl))) {
      throw new HttpError(400, 'Liên kết phòng học phải là URL http/https hợp lệ');
    }

    const baseSlug = slugify(typeof rawSlug === 'string' && rawSlug.trim() ? rawSlug : title);
    const existingSlug = await Course.findOne({ slug: baseSlug });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const course = await Course.create({
      title: title.trim(),
      slug: finalSlug,
      description: description.trim(),
      thumbnail: typeof thumbnail === 'string' ? thumbnail.trim() : '',
      category,
      teacher: req.user!._id,
      level: ['Beginner', 'Intermediate', 'Advanced'].includes(level) ? level : 'Beginner',
      objectives: Array.isArray(objectives) ? objectives.map(String).filter(Boolean) : [],
      requirements: Array.isArray(requirements) ? requirements.map(String).filter(Boolean) : [],
      status: ['Draft', 'Published', 'Archived'].includes(status) ? status : 'Draft',
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      maxStudents: Number(maxStudents) > 0 ? Number(maxStudents) : 200,
      estimatedDuration: typeof estimatedDuration === 'string' && estimatedDuration.trim() ? estimatedDuration.trim() : '6 tuần',
      meetingUrl: typeof meetingUrl === 'string' ? meetingUrl.trim() : '',
    });

    await logActivity({
      user: req.user!._id,
      action: 'COURSE_CREATED',
      description: `Đã tạo khóa học "${course.title}"`,
      targetType: 'Course',
      targetId: course._id.toString(),
    });

    res.status(201).json({ course });
  }),
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const course = await Course.findById(req.params.id);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');

    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn chỉ có thể chỉnh sửa khóa học do mình phụ trách');
    }

    const body = req.body ?? {};
    if (typeof body.title === 'string' && body.title.trim().length >= 3) {
      course.title = body.title.trim();
    }
    if (typeof body.description === 'string' && body.description.trim().length >= 10) {
      course.description = body.description.trim();
    }
    if (typeof body.thumbnail === 'string') course.thumbnail = body.thumbnail.trim();
    if (body.category && mongoose.isValidObjectId(body.category)) course.category = body.category;
    if (['Beginner', 'Intermediate', 'Advanced'].includes(body.level)) course.level = body.level;
    if (Array.isArray(body.objectives)) course.objectives = body.objectives.map(String).filter(Boolean);
    if (Array.isArray(body.requirements)) course.requirements = body.requirements.map(String).filter(Boolean);
    if (['Draft', 'Published', 'Archived'].includes(body.status)) course.status = body.status;
    if (body.startDate !== undefined) course.startDate = body.startDate ? new Date(body.startDate) : undefined;
    if (body.endDate !== undefined) course.endDate = body.endDate ? new Date(body.endDate) : undefined;
    if (Number(body.maxStudents) > 0) course.maxStudents = Number(body.maxStudents);
    if (typeof body.estimatedDuration === 'string') course.estimatedDuration = body.estimatedDuration.trim();
    if (typeof body.meetingUrl === 'string') {
      if (body.meetingUrl.trim() && !isSafeHttpUrl(body.meetingUrl.trim())) {
        throw new HttpError(400, 'Liên kết phòng học không hợp lệ');
      }
      course.meetingUrl = body.meetingUrl.trim();
    }

    await course.save();

    await logActivity({
      user: req.user!._id,
      action: 'COURSE_UPDATED',
      description: `Đã cập nhật khóa học "${course.title}" (${course.status})`,
      targetType: 'Course',
      targetId: course._id.toString(),
    });

    res.json({ course });
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const course = await Course.findById(req.params.id);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');

    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn chỉ có thể xóa khóa học do mình phụ trách');
    }

    await Promise.all([
      Chapter.deleteMany({ course: course._id }),
      Lesson.deleteMany({ course: course._id }),
      Assignment.deleteMany({ course: course._id }),
      Enrollment.deleteMany({ course: course._id }),
      CourseAnnouncement.deleteMany({ course: course._id }),
      course.deleteOne(),
    ]);
    await syncAssignmentData();

    res.json({ message: 'Đã xóa khóa học thành công' });
  }),
);

router.get(
  '/:id/students',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const course = await Course.findById(req.params.id);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền truy cập');
    }

    const enrollments = await Enrollment.find({ course: course._id })
      .populate('student', 'fullName email avatar lastActiveAt status')
      .sort({ enrolledAt: -1 })
      .lean();

    const assignments = await Assignment.find({ course: course._id }).select('_id maxScore').lean();
    const assignmentIds = assignments.map((a) => a._id);
    const maxMap = new Map(assignments.map((a) => [String(a._id), a.maxScore]));
    const submissions = await Submission.find({ assignment: { $in: assignmentIds } }).lean();

    const students = enrollments.map((enr) => {
      const sid = String((enr.student as { _id: unknown })._id);
      const studentSubs = submissions.filter((s) => String(s.student) === sid);
      const avgGrade = calculateAveragePercentage(
        studentSubs.map((s) => ({
          score: s.score,
          maxScore: maxMap.get(String(s.assignment)) || 100,
          status: s.status,
        })),
      );
      return {
        ...enr,
        submissionCount: studentSubs.length,
        avgGrade,
        submissions: studentSubs,
      };
    });

    res.json({ students });
  }),
);

router.get(
  '/:id/announcements',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const announcements = await CourseAnnouncement.find({ course: req.params.id })
      .populate('teacher', 'fullName avatar')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ announcements });
  }),
);

router.post(
  '/:id/announcements',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const course = await Course.findById(req.params.id);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền thực hiện thao tác này');
    }

    const { title, content, meetingUrl, scheduledAt } = req.body ?? {};
    if (!title || !content) throw new HttpError(400, 'Tiêu đề và nội dung thông báo là bắt buộc');
    if (meetingUrl && !isSafeHttpUrl(String(meetingUrl))) {
      throw new HttpError(400, 'Liên kết phòng học không hợp lệ');
    }

    const announcement = await CourseAnnouncement.create({
      course: course._id,
      teacher: req.user!._id,
      title: String(title).trim(),
      content: String(content).trim(),
      meetingUrl: meetingUrl ? String(meetingUrl).trim() : '',
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
    });

    const enrollments = await Enrollment.find({ course: course._id }).select('student');
    await broadcastNotificationToUsers(
      enrollments.map((e) => e.student),
      {
        title: `Thông báo lớp ${course.title}`,
        message: announcement.title,
        type: 'announcement',
        relatedId: course._id.toString(),
        link: `/student/learn/${course._id.toString()}`,
      },
    );

    const populated = await announcement.populate('teacher', 'fullName avatar');
    res.status(201).json({ announcement: populated });
  }),
);

router.delete(
  '/announcements/:annId',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const ann = await CourseAnnouncement.findById(req.params.annId);
    if (!ann) throw new HttpError(404, 'Không tìm thấy thông báo');
    if (req.user!.role !== 'admin' && String(ann.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền xóa thông báo này');
    }
    await ann.deleteOne();
    res.json({ message: 'Đã xóa thông báo' });
  }),
);

export default router;
