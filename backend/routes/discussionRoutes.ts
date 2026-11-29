import { Response, Router } from 'express';
import { AuthedRequest, requireAuth } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { Comment } from '../models/Comment';
import { Course } from '../models/Course';
import { Discussion } from '../models/Discussion';
import { Enrollment } from '../models/Enrollment';
import { createAndSendNotification } from '../services/notificationService';
import { emitToCourse } from '../sockets/index';

const router = Router();

async function assertCourseAccess(courseId: string, userId: string, role: string) {
  const course = await Course.findById(courseId);
  if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
  if (role === 'admin' || String(course.teacher) === userId) return course;
  const enrolled = await Enrollment.findOne({ student: userId, course: courseId });
  if (!enrolled) {
    throw new HttpError(403, 'Chỉ thành viên khóa học mới có thể tham gia thảo luận nội bộ');
  }
  return course;
}

router.get(
  '/discussions',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId.trim() : '';

    let courseFilter: Record<string, unknown> = {};
    if (courseId) {
      await assertCourseAccess(courseId, req.user!._id, req.user!.role);
      courseFilter = { course: courseId };
    } else if (req.user!.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user!._id }).select('course');
      courseFilter = { course: { $in: enrollments.map((e) => e.course) } };
    } else if (req.user!.role === 'teacher') {
      const owned = await Course.find({ teacher: req.user!._id }).select('_id');
      courseFilter = { course: { $in: owned.map((c) => c._id) } };
    }

    const discussions = await Discussion.find(courseFilter)
      .populate('author', 'fullName avatar role')
      .populate('course', 'title slug')
      .sort({ isPinned: -1, createdAt: -1 })
      .lean();

    const commentCounts = await Comment.aggregate([
      { $match: { discussion: { $in: discussions.map((d) => d._id) } } },
      { $group: { _id: '$discussion', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(commentCounts.map((c) => [String(c._id), c.count as number]));

    res.json({
      discussions: discussions.map((d) => ({
        ...d,
        commentCount: countMap.get(String(d._id)) || 0,
      })),
    });
  }),
);

router.post(
  '/discussions',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { courseId, title, content } = req.body ?? {};
    if (!courseId || !title || !content) {
      throw new HttpError(400, 'Vui lòng chọn khóa học, tiêu đề và nội dung thảo luận');
    }

    const course = await assertCourseAccess(String(courseId), req.user!._id, req.user!.role);

    const discussion = await Discussion.create({
      course: course._id,
      author: req.user!._id,
      title: String(title).trim(),
      content: String(content).trim(),
    });

    const populated = await Discussion.findById(discussion._id)
      .populate('author', 'fullName avatar role')
      .populate('course', 'title slug')
      .lean();

    emitToCourse(course._id.toString(), 'discussion:created', {
      ...populated,
      commentCount: 0,
    });

    if (String(course.teacher) !== req.user!._id) {
      await createAndSendNotification({
        recipient: course.teacher,
        title: `Chủ đề thảo luận mới trong ${course.title}`,
        message: `${req.user!.fullName}: ${discussion.title}`,
        type: 'discussion',
        relatedId: discussion._id.toString(),
        link: `/teacher/discussions?courseId=${course._id.toString()}`,
      });
    }

    res.status(201).json({ discussion: { ...populated, commentCount: 0 } });
  }),
);

router.post(
  '/discussions/:id/like',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) throw new HttpError(404, 'Không tìm thấy chủ đề thảo luận');

    const uid = req.user!._id;
    const hasLiked = discussion.likes.some((id) => String(id) === uid);
    if (hasLiked) {
      discussion.likes = discussion.likes.filter((id) => String(id) !== uid);
    } else {
      discussion.likes.push(uid as unknown as (typeof discussion.likes)[number]);
    }
    await discussion.save();
    res.json({ likes: discussion.likes });
  }),
);

router.post(
  '/discussions/:id/report',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) throw new HttpError(404, 'Không tìm thấy chủ đề thảo luận');

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : 'Nội dung không phù hợp';
    discussion.reports.push({
      user: req.user!._id as unknown as (typeof discussion.reports)[number]['user'],
      reason: reason || 'Nội dung không phù hợp',
      createdAt: new Date(),
    });
    await discussion.save();
    res.json({ message: 'Đã gửi báo cáo kiểm duyệt' });
  }),
);

router.delete(
  '/discussions/:id',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) throw new HttpError(404, 'Không tìm thấy chủ đề thảo luận');

    const course = await Course.findById(discussion.course);
    const isAllowed =
      req.user!.role === 'admin' ||
      String(discussion.author) === req.user!._id ||
      (course && String(course.teacher) === req.user!._id);

    if (!isAllowed) throw new HttpError(403, 'Bạn không có quyền xóa thảo luận này');

    await Comment.deleteMany({ discussion: discussion._id });
    await discussion.deleteOne();
    res.json({ message: 'Đã xóa chủ đề thảo luận' });
  }),
);

router.get(
  '/discussions/:id/comments',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const discussion = await Discussion.findById(req.params.id);
    if (!discussion) throw new HttpError(404, 'Không tìm thấy chủ đề thảo luận');
    await assertCourseAccess(String(discussion.course), req.user!._id, req.user!.role);

    const comments = await Comment.find({ discussion: discussion._id })
      .populate('author', 'fullName avatar role')
      .sort({ createdAt: 1 })
      .lean();

    res.json({ comments });
  }),
);

router.post(
  '/comments',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { discussionId, content, parentCommentId } = req.body ?? {};
    if (!discussionId || !content || typeof content !== 'string') {
      throw new HttpError(400, 'Vui lòng nhập nội dung phản hồi');
    }

    const discussion = await Discussion.findById(discussionId);
    if (!discussion) throw new HttpError(404, 'Không tìm thấy chủ đề thảo luận');

    await assertCourseAccess(String(discussion.course), req.user!._id, req.user!.role);

    const comment = await Comment.create({
      discussion: discussion._id,
      author: req.user!._id,
      content: content.trim(),
      parentComment: parentCommentId || null,
    });

    const populated = await Comment.findById(comment._id)
      .populate('author', 'fullName avatar role')
      .lean();

    emitToCourse(discussion.course.toString(), 'comment:created', {
      discussionId: discussion._id.toString(),
      comment: populated,
    });

    if (String(discussion.author) !== req.user!._id) {
      await createAndSendNotification({
        recipient: discussion.author,
        title: 'Có phản hồi mới trong chủ đề của bạn',
        message: `${req.user!.fullName} đã trả lời "${discussion.title}"`,
        type: 'discussion',
        relatedId: discussion._id.toString(),
        link:
          req.user!.role === 'teacher'
            ? '/student/discussions'
            : '/student/discussions',
      });
    }

    res.status(201).json({ comment: populated });
  }),
);

router.post(
  '/comments/:id/like',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) throw new HttpError(404, 'Không tìm thấy bình luận');
    const uid = req.user!._id;
    const hasLiked = comment.likes.some((id) => String(id) === uid);
    if (hasLiked) {
      comment.likes = comment.likes.filter((id) => String(id) !== uid);
    } else {
      comment.likes.push(uid as unknown as (typeof comment.likes)[number]);
    }
    await comment.save();
    res.json({ likes: comment.likes });
  }),
);

router.post(
  '/comments/:id/report',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) throw new HttpError(404, 'Không tìm thấy bình luận');
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : 'Nội dung không phù hợp';
    comment.reports.push({
      user: req.user!._id as unknown as (typeof comment.reports)[number]['user'],
      reason: reason || 'Nội dung không phù hợp',
      createdAt: new Date(),
    });
    await comment.save();
    res.json({ message: 'Đã báo cáo bình luận' });
  }),
);

export default router;
