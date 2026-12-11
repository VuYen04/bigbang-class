import { Response, Router } from 'express';
import { AuthedRequest, requireAuth, requireRole } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { Assignment } from '../models/Assignment';
import { Course } from '../models/Course';
import { Enrollment } from '../models/Enrollment';
import { Submission } from '../models/Submission';
import { logActivity } from '../services/activityService';
import { syncAssignmentData } from '../services/assignmentDataService';
import {
  broadcastNotificationToUsers,
  createAndSendNotification,
} from '../services/notificationService';
import { calculateAveragePercentage, resolveAssignmentStatus } from '../utils/learningMath';

const router = Router();

router.get(
  '/assignments',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const courseIdFilter =
      typeof req.query.courseId === 'string' ? req.query.courseId.trim() : '';

    if (req.user!.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user!._id }).select('course');
      const enrolledIds = enrollments.map((e) => e.course);
      const query: Record<string, unknown> = {
        course: courseIdFilter ? courseIdFilter : { $in: enrolledIds },
        status: 'Published',
      };
      if (courseIdFilter && !enrolledIds.some((id) => id.toString() === courseIdFilter)) {
        throw new HttpError(403, 'Bạn chưa ghi danh khóa học này');
      }

      const assignments = await Assignment.find(query)
        .populate({
          path: 'course',
          select: 'title slug teacher',
          populate: { path: 'teacher', select: 'fullName avatar' },
        })
        .sort({ dueDate: 1 })
        .lean();

      const subs = await Submission.find({
        student: req.user!._id,
        assignment: { $in: assignments.map((a) => a._id) },
      }).lean();
      const subMap = new Map(subs.map((s) => [String(s.assignment), s]));

      res.json({
        assignments: assignments.map((a) => {
          const submission = subMap.get(String(a._id)) || null;
          return {
            ...a,
            submission,
            derivedStatus: resolveAssignmentStatus(a.dueDate, submission),
          };
        }),
      });
      return;
    }

    const courseQuery = req.user!.role === 'admin' ? {} : { teacher: req.user!._id };
    const teacherCourses = await Course.find(courseQuery).select('_id').lean();
    const teacherCourseIds = teacherCourses.map((c) => c._id);

    const assignments = await Assignment.find({
      course: courseIdFilter ? courseIdFilter : { $in: teacherCourseIds },
    })
      .populate('course', 'title slug')
      .sort({ createdAt: -1 })
      .lean();

    const subStats = await Submission.aggregate([
      { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
      {
        $group: {
          _id: '$assignment',
          total: { $sum: 1 },
          graded: {
            $sum: { $cond: [{ $eq: ['$status', 'Graded'] }, 1, 0] },
          },
        },
      },
    ]);
    const statsMap = new Map(subStats.map((s) => [String(s._id), s]));

    res.json({
      assignments: assignments.map((a) => {
        const st = statsMap.get(String(a._id));
        return {
          ...a,
          submissionCount: st?.total || 0,
          gradedCount: st?.graded || 0,
        };
      }),
    });
  }),
);

router.post(
  '/assignments',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const {
      courseId,
      title,
      description,
      attachments,
      openDate,
      dueDate,
      maxScore,
      allowLateSubmission,
      status,
    } = req.body ?? {};

    if (!courseId || !title || !description || !dueDate) {
      throw new HttpError(400, 'Vui lòng nhập đầy đủ khóa học, tiêu đề, mô tả và hạn nộp');
    }

    const course = await Course.findById(courseId);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn chỉ có thể tạo bài tập cho khóa học của mình');
    }

    const assignment = await Assignment.create({
      course: course._id,
      title: String(title).trim(),
      description: String(description).trim(),
      attachments: Array.isArray(attachments) ? attachments : [],
      openDate: openDate ? new Date(openDate) : undefined,
      dueDate: new Date(dueDate),
      maxScore: Number(maxScore) > 0 ? Number(maxScore) : 100,
      allowLateSubmission: allowLateSubmission !== false,
      status: ['Draft', 'Published', 'Closed'].includes(status) ? status : 'Published',
    });

    await syncAssignmentData();

    if (assignment.status === 'Published') {
      const enrollments = await Enrollment.find({ course: course._id }).select('student');
      await broadcastNotificationToUsers(
        enrollments.map((e) => e.student),
        {
          title: `Bài tập mới trong ${course.title}`,
          message: `${assignment.title} · Hạn nộp ${new Date(assignment.dueDate).toLocaleDateString('vi-VN')}`,
          type: 'assignment',
          relatedId: assignment._id.toString(),
          link: '/student/assignments',
        },
      );
    }

    const populated = await assignment.populate('course', 'title slug');
    res.status(201).json({ assignment: populated });
  }),
);

router.patch(
  '/assignments/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) throw new HttpError(404, 'Không tìm thấy bài tập');

    const course = await Course.findById(assignment.course);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền thực hiện thao tác này');
    }

    const body = req.body ?? {};
    if (typeof body.title === 'string' && body.title.trim()) assignment.title = body.title.trim();
    if (typeof body.description === 'string' && body.description.trim()) {
      assignment.description = body.description.trim();
    }
    if (Array.isArray(body.attachments)) assignment.attachments = body.attachments;
    if (body.openDate !== undefined) {
      assignment.openDate = body.openDate ? new Date(body.openDate) : undefined;
    }
    if (body.dueDate) assignment.dueDate = new Date(body.dueDate);
    if (Number(body.maxScore) > 0) assignment.maxScore = Number(body.maxScore);
    if (typeof body.allowLateSubmission === 'boolean') {
      assignment.allowLateSubmission = body.allowLateSubmission;
    }
    if (['Draft', 'Published', 'Closed'].includes(body.status)) assignment.status = body.status;

    await assignment.save();
    await syncAssignmentData();
    res.json({ assignment });
  }),
);

router.delete(
  '/assignments/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) throw new HttpError(404, 'Không tìm thấy bài tập');
    const course = await Course.findById(assignment.course);
    if (course && req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền xóa bài tập này');
    }
    await Submission.deleteMany({ assignment: assignment._id });
    await assignment.deleteOne();
    await syncAssignmentData();
    res.json({ message: 'Đã xóa bài tập' });
  }),
);

router.post(
  '/submissions',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { assignmentId, content, files } = req.body ?? {};
    if (!assignmentId) throw new HttpError(400, 'Thiếu mã bài tập');

    const hasContent = typeof content === 'string' && content.trim().length > 0;
    const hasFiles = Array.isArray(files) && files.length > 0;
    if (!hasContent && !hasFiles) {
      throw new HttpError(400, 'Vui lòng nhập nội dung trả lời hoặc đính kèm tệp trước khi nộp');
    }

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment || assignment.status !== 'Published') {
      throw new HttpError(404, 'Bài tập hiện không mở cổng nộp bài');
    }

    const enrollment = await Enrollment.findOne({
      student: req.user!._id,
      course: assignment.course,
    });
    if (!enrollment) {
      throw new HttpError(403, 'Bạn phải ghi danh khóa học này mới có thể nộp bài');
    }

    const now = new Date();
    const isLate = now.getTime() > new Date(assignment.dueDate).getTime();
    if (isLate && !assignment.allowLateSubmission) {
      throw new HttpError(400, 'Đã quá hạn nộp và bài tập này không cho phép nộp muộn');
    }

    const existing = await Submission.findOne({
      assignment: assignment._id,
      student: req.user!._id,
    });

    if (existing && existing.status === 'Graded') {
      throw new HttpError(400, 'Bài tập này đã được chấm điểm');
    }

    let submission;
    if (existing) {
      existing.content = typeof content === 'string' ? content.trim() : '';
      existing.files = Array.isArray(files) ? files : [];
      existing.submittedAt = now;
      existing.status = isLate ? 'Late' : 'Submitted';
      existing.attemptNumber += 1;
      submission = await existing.save();
    } else {
      submission = await Submission.create({
        assignment: assignment._id,
        student: req.user!._id,
        content: typeof content === 'string' ? content.trim() : '',
        files: Array.isArray(files) ? files : [],
        submittedAt: now,
        status: isLate ? 'Late' : 'Submitted',
        attemptNumber: 1,
      });
    }

    const course = await Course.findById(assignment.course).select('teacher title');
    if (course) {
      await createAndSendNotification({
        recipient: course.teacher,
        title: `Có bài nộp mới trong ${course.title}`,
        message: `${req.user!.fullName} vừa nộp "${assignment.title}"`,
        type: 'assignment',
        relatedId: assignment._id.toString(),
        link: `/teacher/assignments?assignmentId=${assignment._id.toString()}`,
      });
    }

    res.status(201).json({ submission });
  }),
);

router.get(
  '/submissions/assignment/:assignmentId',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment) throw new HttpError(404, 'Không tìm thấy bài tập');

    const course = await Course.findById(assignment.course);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền truy cập');
    }

    const submissions = await Submission.find({ assignment: assignment._id })
      .populate('student', 'fullName email avatar')
      .populate('gradedBy', 'fullName')
      .sort({ submittedAt: -1 })
      .lean();

    res.json({ assignment, submissions });
  }),
);

router.patch(
  '/submissions/:id/grade',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const submission = await Submission.findById(req.params.id);
    if (!submission) throw new HttpError(404, 'Không tìm thấy bài nộp');

    const assignment = await Assignment.findById(submission.assignment);
    if (!assignment) throw new HttpError(404, 'Không tìm thấy bài tập');

    const course = await Course.findById(assignment.course);
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
    if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
      throw new HttpError(403, 'Bạn không có quyền chấm bài nộp này');
    }

    const { score, feedback, status } = req.body ?? {};
    const targetStatus = status === 'Returned' ? 'Returned' : 'Graded';

    if (targetStatus === 'Graded') {
      const numScore = Number(score);
      if (Number.isNaN(numScore) || numScore < 0 || numScore > assignment.maxScore) {
        throw new HttpError(400, `Điểm số phải nằm trong khoảng từ 0 đến ${assignment.maxScore}`);
      }
      submission.score = numScore;
    } else if (score !== undefined && score !== null && score !== '') {
      submission.score = Number(score);
    }

    submission.feedback = typeof feedback === 'string' ? feedback.trim() : '';
    submission.status = targetStatus;
    submission.gradedBy = req.user!._id as unknown as typeof submission.gradedBy;
    submission.gradedAt = new Date();
    await submission.save();

    await logActivity({
      user: req.user!._id,
      action: 'SUBMISSION_GRADED',
      description: `${req.user!.fullName} đã ${targetStatus === 'Returned' ? 'trả lại' : 'chấm điểm'} "${assignment.title}"`,
      targetType: 'Submission',
      targetId: submission._id.toString(),
    });

    await createAndSendNotification({
      recipient: submission.student,
      title:
        targetStatus === 'Returned'
          ? `Yêu cầu chỉnh sửa: ${assignment.title}`
          : `Đã chấm điểm: ${assignment.title}`,
      message:
        targetStatus === 'Returned'
          ? `Giảng viên đã gửi lại bài "${assignment.title}" kèm nhận xét chỉnh sửa.`
          : `Bạn đạt ${submission.score}/${assignment.maxScore} điểm trong khóa ${course.title}.`,
      type: 'grade',
      relatedId: assignment._id.toString(),
      link: '/student/grades',
    });

    const populated = await submission.populate('student', 'fullName email avatar');
    res.json({ submission: populated });
  }),
);

router.get(
  '/submissions/my-grades',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const submissions = await Submission.find({ student: req.user!._id })
      .populate({
        path: 'assignment',
        select: 'title maxScore dueDate course',
        populate: { path: 'course', select: 'title slug' },
      })
      .populate('gradedBy', 'fullName')
      .sort({ updatedAt: -1 })
      .lean();

    const validSubs = submissions.filter((s) => Boolean(s.assignment));
    const overallAverage = calculateAveragePercentage(
      validSubs.map((s) => ({
        score: s.score,
        maxScore: (s.assignment as unknown as { maxScore?: number }).maxScore || 100,
        status: s.status,
      })),
    );

    const byCourseMap = new Map<
      string,
      { courseTitle: string; entries: { score?: number; maxScore: number; status: string }[] }
    >();

    for (const s of validSubs) {
      const assign = s.assignment as unknown as {
        maxScore: number;
        course?: { _id: unknown; title: string };
      };
      if (!assign.course) continue;
      const cid = String(assign.course._id);
      if (!byCourseMap.has(cid)) {
        byCourseMap.set(cid, { courseTitle: assign.course.title, entries: [] });
      }
      byCourseMap.get(cid)!.entries.push({
        score: s.score,
        maxScore: assign.maxScore || 100,
        status: s.status,
      });
    }

    const courseAverages = Array.from(byCourseMap.entries()).map(([courseId, val]) => ({
      courseId,
      courseTitle: val.courseTitle,
      average: calculateAveragePercentage(val.entries),
      gradedCount: val.entries.filter((e) => e.status === 'Graded').length,
    }));

    res.json({
      submissions: validSubs,
      overallAverage,
      courseAverages,
    });
  }),
);

export default router;
