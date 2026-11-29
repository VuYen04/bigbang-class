import { Response, Router } from 'express';
import { AuthedRequest, requireAuth, requireRole } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { Chapter } from '../models/Chapter';
import { Course } from '../models/Course';
import { Lesson } from '../models/Lesson';
import { isSafeHttpUrl } from '../utils/learningMath';

const router = Router();

async function assertCourseOwnerOrAdmin(courseId: string, req: AuthedRequest) {
  const course = await Course.findById(courseId);
  if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');
  if (req.user!.role !== 'admin' && String(course.teacher) !== req.user!._id) {
    throw new HttpError(403, 'Chỉ giảng viên phụ trách hoặc quản trị viên mới có thể chỉnh sửa giáo trình');
  }
  return course;
}

router.post(
  '/chapters',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { courseId, title, description } = req.body ?? {};
    if (!courseId || !title || typeof title !== 'string') {
      throw new HttpError(400, 'Vui lòng nhập tên chương học');
    }
    await assertCourseOwnerOrAdmin(String(courseId), req);
    const maxOrder = await Chapter.countDocuments({ course: courseId });
    const chapter = await Chapter.create({
      course: courseId,
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      order: maxOrder + 1,
    });
    res.status(201).json({ chapter });
  }),
);

router.patch(
  '/chapters/reorder',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { courseId, orderedIds } = req.body ?? {};
    if (!courseId || !Array.isArray(orderedIds)) {
      throw new HttpError(400, 'Thiếu thông tin sắp xếp chương');
    }
    await assertCourseOwnerOrAdmin(String(courseId), req);
    await Promise.all(
      orderedIds.map((id: string, index: number) =>
        Chapter.findOneAndUpdate({ _id: id, course: courseId }, { order: index + 1 }),
      ),
    );
    res.json({ message: 'Đã cập nhật thứ tự chương' });
  }),
);

router.patch(
  '/chapters/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) throw new HttpError(404, 'Không tìm thấy chương học');
    await assertCourseOwnerOrAdmin(String(chapter.course), req);

    const { title, description, order } = req.body ?? {};
    if (typeof title === 'string' && title.trim()) chapter.title = title.trim();
    if (typeof description === 'string') chapter.description = description.trim();
    if (typeof order === 'number' && order >= 1) chapter.order = order;
    await chapter.save();
    res.json({ chapter });
  }),
);

router.delete(
  '/chapters/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) throw new HttpError(404, 'Không tìm thấy chương học');
    await assertCourseOwnerOrAdmin(String(chapter.course), req);
    await Lesson.deleteMany({ chapter: chapter._id });
    await chapter.deleteOne();
    res.json({ message: 'Đã xóa chương học' });
  }),
);

router.post(
  '/lessons',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { courseId, chapterId, title, description, content, videoUrl, duration, isPublished, materials } =
      req.body ?? {};
    if (!courseId || !chapterId || !title || typeof title !== 'string') {
      throw new HttpError(400, 'Vui lòng nhập đầy đủ khóa học, chương và tên bài học');
    }
    await assertCourseOwnerOrAdmin(String(courseId), req);

    if (videoUrl && !isSafeHttpUrl(String(videoUrl))) {
      throw new HttpError(400, 'Liên kết video phải là URL http/https hợp lệ');
    }

    const orderCount = await Lesson.countDocuments({ chapter: chapterId });
    const lesson = await Lesson.create({
      course: courseId,
      chapter: chapterId,
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      content: typeof content === 'string' ? content : '',
      videoUrl: typeof videoUrl === 'string' ? videoUrl.trim() : '',
      duration: Number(duration) > 0 ? Number(duration) : 15,
      order: orderCount + 1,
      isPublished: isPublished !== false,
      materials: Array.isArray(materials) ? materials : [],
    });

    res.status(201).json({ lesson });
  }),
);

router.patch(
  '/lessons/reorder',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { chapterId, courseId, orderedIds } = req.body ?? {};
    if (!chapterId || !courseId || !Array.isArray(orderedIds)) {
      throw new HttpError(400, 'Thiếu thông tin sắp xếp bài học');
    }
    await assertCourseOwnerOrAdmin(String(courseId), req);
    await Promise.all(
      orderedIds.map((id: string, idx: number) =>
        Lesson.findOneAndUpdate({ _id: id, chapter: chapterId }, { order: idx + 1 }),
      ),
    );
    res.json({ message: 'Đã cập nhật thứ tự bài học' });
  }),
);

router.patch(
  '/lessons/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) throw new HttpError(404, 'Không tìm thấy bài học');
    await assertCourseOwnerOrAdmin(String(lesson.course), req);

    const { title, description, content, videoUrl, duration, isPublished, materials } = req.body ?? {};
    if (typeof title === 'string' && title.trim()) lesson.title = title.trim();
    if (typeof description === 'string') lesson.description = description.trim();
    if (typeof content === 'string') lesson.content = content;
    if (typeof videoUrl === 'string') {
      if (videoUrl.trim() && !isSafeHttpUrl(videoUrl.trim())) {
        throw new HttpError(400, 'Liên kết video không hợp lệ');
      }
      lesson.videoUrl = videoUrl.trim();
    }
    if (Number(duration) > 0) lesson.duration = Number(duration);
    if (typeof isPublished === 'boolean') lesson.isPublished = isPublished;
    if (Array.isArray(materials)) lesson.materials = materials;

    await lesson.save();
    res.json({ lesson });
  }),
);

router.delete(
  '/lessons/:id',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) throw new HttpError(404, 'Không tìm thấy bài học');
    await assertCourseOwnerOrAdmin(String(lesson.course), req);
    await lesson.deleteOne();
    res.json({ message: 'Đã xóa bài học' });
  }),
);

router.post(
  '/lessons/:id/materials',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) throw new HttpError(404, 'Không tìm thấy bài học');
    await assertCourseOwnerOrAdmin(String(lesson.course), req);

    const { name, url, fileType, size, sourceType } = req.body ?? {};
    if (!name || !url || !isSafeHttpUrl(String(url))) {
      throw new HttpError(400, 'Tên tài liệu và URL hợp lệ là bắt buộc');
    }

    lesson.materials.push({
      name: String(name).trim(),
      url: String(url).trim(),
      fileType: String(fileType || 'link'),
      size: Number(size || 0),
      sourceType:
        sourceType === 'youtube' || sourceType === 'external' ? sourceType : 'upload',
    });
    await lesson.save();
    res.status(201).json({ lesson });
  }),
);

router.delete(
  '/lessons/:id/materials/:materialId',
  requireAuth,
  requireRole('teacher', 'admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) throw new HttpError(404, 'Không tìm thấy bài học');
    await assertCourseOwnerOrAdmin(String(lesson.course), req);

    lesson.materials = lesson.materials.filter(
      (m) => String(m._id) !== String(req.params.materialId),
    );
    await lesson.save();
    res.json({ lesson });
  }),
);

export default router;
