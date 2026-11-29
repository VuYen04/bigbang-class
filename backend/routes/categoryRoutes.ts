import { Request, Response, Router } from 'express';
import { AuthedRequest, requireAuth, requireRole } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { Category } from '../models/Category';
import { Course } from '../models/Course';
import { logActivity } from '../services/activityService';
import { slugify } from '../utils/learningMath';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const includeInactive = req.query.includeInactive === 'true';
    const filter: Record<string, unknown> = includeInactive ? {} : { status: 'active' };
    const categories = await Category.find(filter).sort({ name: 1 }).lean();

    const courseCounts = await Course.aggregate([
      { $match: { status: 'Published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(courseCounts.map((c) => [String(c._id), c.count as number]));

    res.json({
      categories: categories.map((cat) => ({
        ...cat,
        courseCount: countMap.get(String(cat._id)) || 0,
      })),
    });
  }),
);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { name, description, icon, status } = req.body ?? {};
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new HttpError(400, 'Tên danh mục là bắt buộc');
    }
    const baseSlug = slugify(name.trim());
    const existing = await Category.findOne({ slug: baseSlug });
    if (existing) {
      throw new HttpError(409, 'Danh mục này đã tồn tại');
    }

    const category = await Category.create({
      name: name.trim(),
      slug: baseSlug,
      description: typeof description === 'string' ? description.trim() : '',
      icon: typeof icon === 'string' && icon.trim() ? icon.trim() : 'BookOpen',
      status: status === 'inactive' ? 'inactive' : 'active',
    });

    await logActivity({
      user: req.user!._id,
      action: 'CATEGORY_CREATED',
      description: `Đã tạo danh mục "${category.name}"`,
      targetType: 'Category',
      targetId: category._id.toString(),
    });

    res.status(201).json({ category });
  }),
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { name, description, icon, status } = req.body ?? {};
    const updates: Record<string, unknown> = {};
    if (typeof name === 'string' && name.trim().length >= 2) {
      updates.name = name.trim();
      updates.slug = slugify(name.trim());
    }
    if (typeof description === 'string') updates.description = description.trim();
    if (typeof icon === 'string' && icon.trim()) updates.icon = icon.trim();
    if (status === 'active' || status === 'inactive') updates.status = status;

    const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!category) throw new HttpError(404, 'Không tìm thấy danh mục');

    res.json({ category });
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const inUse = await Course.countDocuments({ category: req.params.id });
    if (inUse > 0) {
      throw new HttpError(400, 'Không thể xóa danh mục đang có khóa học sử dụng');
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) throw new HttpError(404, 'Không tìm thấy danh mục');
    res.json({ message: 'Đã xóa danh mục' });
  }),
);

export default router;
