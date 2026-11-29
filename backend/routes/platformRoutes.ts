import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import dayjs from 'dayjs';
import { Request, Response, Router } from 'express';
import { Types } from 'mongoose';
import { AuthedRequest, requireAuth, requireRole } from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { resolveSafeUploadPath, uploadMiddleware } from '../middlewares/upload';
import { ActivityLog } from '../models/ActivityLog';
import { Assignment } from '../models/Assignment';
import { Category } from '../models/Category';
import { Comment } from '../models/Comment';
import { Course } from '../models/Course';
import { CourseAnnouncement } from '../models/CourseAnnouncement';
import { Discussion } from '../models/Discussion';
import { Enrollment } from '../models/Enrollment';
import { Notification } from '../models/Notification';
import { Submission } from '../models/Submission';
import { SystemConfig } from '../models/SystemConfig';
import { User } from '../models/User';
import { UserSetting } from '../models/UserSetting';
import { logActivity } from '../services/activityService';
import { getOnlineUserIds } from '../sockets/index';
import { escapeRegex } from '../utils/learningMath';

const router = Router();

// --- Notifications ---
router.get(
  '/notifications',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const notifications = await Notification.find({ recipient: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  }),
);

router.patch(
  '/notifications/read-all',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    await Notification.updateMany(
      { recipient: req.user!._id, isRead: false },
      { isRead: true },
    );
    res.json({ message: 'Đã đánh dấu tất cả thông báo là đã đọc' });
  }),
);

router.patch(
  '/notifications/:id/read',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user!._id },
      { isRead: true },
      { new: true },
    );
    if (!notif) throw new HttpError(404, 'Không tìm thấy thông báo');
    res.json({ notification: notif });
  }),
);

router.delete(
  '/notifications/:id',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user!._id,
    });
    if (!deleted) throw new HttpError(404, 'Không tìm thấy thông báo');
    res.json({ message: 'Đã xóa thông báo' });
  }),
);

// --- Calendar ---
router.get(
  '/calendar',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    let courseIds: Types.ObjectId[] = [];
    if (req.user!.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user!._id }).select('course');
      courseIds = enrollments.map((e) => e.course);
    } else if (req.user!.role === 'teacher') {
      const owned = await Course.find({ teacher: req.user!._id }).select('_id');
      courseIds = owned.map((c) => c._id);
    } else {
      const all = await Course.find({}).select('_id');
      courseIds = all.map((c) => c._id);
    }

    const [courses, assignments, announcements] = await Promise.all([
      Course.find({ _id: { $in: courseIds } }).select('title startDate endDate meetingUrl').lean(),
      Assignment.find({ course: { $in: courseIds }, status: 'Published' })
        .populate('course', 'title')
        .select('title dueDate course maxScore')
        .lean(),
      CourseAnnouncement.find({ course: { $in: courseIds }, scheduledAt: { $ne: null } })
        .populate('course', 'title')
        .lean(),
    ]);

    const events: Array<{
      id: string;
      title: string;
      date: string;
      type: 'course_start' | 'assignment_due' | 'live_session';
      courseTitle: string;
      link: string;
    }> = [];

    for (const c of courses) {
      if (c.startDate) {
        events.push({
          id: `course-${c._id}`,
          title: `Khai giảng: ${c.title}`,
          date: new Date(c.startDate).toISOString(),
          type: 'course_start',
          courseTitle: c.title,
          link: `/student/learn/${c._id}`,
        });
      }
    }

    for (const a of assignments) {
      events.push({
        id: `assign-${a._id}`,
        title: `Hạn nộp: ${a.title}`,
        date: new Date(a.dueDate).toISOString(),
        type: 'assignment_due',
        courseTitle: (a.course as { title?: string })?.title || 'Khóa học',
        link: req.user!.role === 'teacher' ? '/teacher/assignments' : '/student/assignments',
      });
    }

    for (const ann of announcements) {
      if (ann.scheduledAt) {
        events.push({
          id: `live-${ann._id}`,
          title: ann.title,
          date: new Date(ann.scheduledAt).toISOString(),
          type: 'live_session',
          courseTitle: (ann.course as { title?: string })?.title || 'Lớp trực tuyến',
          link: ann.meetingUrl || `/student/learn/${(ann.course as { _id?: unknown })?._id || ''}`,
        });
      }
    }

    res.json({ events });
  }),
);

// --- Tải tệp ---
router.post(
  '/uploads',
  requireAuth,
  uploadMiddleware.single('file'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    if (!req.file) {
      throw new HttpError(400, 'Chưa có tệp nào được tải lên');
    }
    res.status(201).json({
      file: {
        name: req.file.originalname,
        url: `/api/uploads/${encodeURIComponent(req.file.filename)}`,
        fileType: req.file.mimetype || 'application/octet-stream',
        size: req.file.size,
      },
    });
  }),
);

router.get(
  '/uploads/:filename',
  asyncHandler(async (req: Request, res: Response) => {
    const filePath = resolveSafeUploadPath(String(req.params.filename));
    if (!filePath || !fs.existsSync(filePath)) {
      throw new HttpError(404, 'Không tìm thấy tệp');
    }
    res.sendFile(filePath);
  }),
);

// --- Admin & Reports ---
router.get(
  '/admin/overview',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req: AuthedRequest, res: Response) => {
    const [
      totalUsers,
      totalAdmins,
      totalTeachers,
      totalStudents,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      totalAssignments,
      totalSubmissions,
      categories,
      courses,
      enrollments,
      users,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'teacher' }),
      User.countDocuments({ role: 'student' }),
      Course.countDocuments(),
      Course.countDocuments({ status: 'Published' }),
      Enrollment.countDocuments(),
      Assignment.countDocuments(),
      Submission.countDocuments(),
      Category.find().lean(),
      Course.find().select('category').lean(),
      Enrollment.find().select('enrolledAt progress').lean(),
      User.find().select('createdAt role').lean(),
    ]);

    const coursesByCategory = categories.map((cat) => ({
      name: cat.name,
      courses: courses.filter((c) => String(c.category) === String(cat._id)).length,
    }));

    const userGrowth = Array.from({ length: 6 }).map((_, idx) => {
      const m = dayjs().subtract(5 - idx, 'month');
      const mStart = m.startOf('month').toDate();
      const mEnd = m.endOf('month').toDate();
      return {
        month: `Th${m.month() + 1}`,
        users: users.filter((u) => new Date(u.createdAt) >= mStart && new Date(u.createdAt) <= mEnd)
          .length,
        enrollments: enrollments.filter(
          (e) => new Date(e.enrolledAt) >= mStart && new Date(e.enrolledAt) <= mEnd,
        ).length,
      };
    });

    const roleDistribution = [
      { name: 'Học viên', value: totalStudents },
      { name: 'Giảng viên', value: totalTeachers },
      { name: 'Quản trị', value: totalAdmins },
    ];

    res.json({
      stats: {
        totalUsers,
        totalAdmins,
        totalTeachers,
        totalStudents,
        totalCourses,
        publishedCourses,
        totalEnrollments,
        totalAssignments,
        totalSubmissions,
        onlineCount: getOnlineUserIds().length,
      },
      coursesByCategory,
      userGrowth,
      roleDistribution,
    });
  }),
);

router.get(
  '/admin/users',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));

    const query: Record<string, unknown> = {};
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ fullName: rx }, { email: rx }];
    }
    if (role === 'admin' || role === 'teacher' || role === 'student') query.role = role;
    if (status === 'active' || status === 'blocked') query.status = status;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const onlineSet = new Set(getOnlineUserIds());
    res.json({
      users: users.map((u) => ({
        ...u,
        isOnline: onlineSet.has(String(u._id)),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }),
);

router.post(
  '/admin/users',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { fullName, email, password, role } = req.body ?? {};
    if (!fullName || !email || !password || String(password).length < 6) {
      throw new HttpError(400, 'Vui lòng nhập họ tên, email và mật khẩu (tối thiểu 6 ký tự)');
    }
    const existing = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (existing) throw new HttpError(409, 'Email đã được đăng ký');

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const assignedRole = ['admin', 'teacher', 'student'].includes(role) ? role : 'student';

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      password: hashedPassword,
      role: assignedRole,
      status: 'active',
    });
    await UserSetting.create({ user: user._id });

    await logActivity({
      user: req.user!._id,
      action: 'USER_CREATED_BY_ADMIN',
      description: `Quản trị viên đã tạo tài khoản ${assignedRole} cho ${user.email}`,
      targetType: 'User',
      targetId: user._id.toString(),
    });

    res.status(201).json({
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  }),
);

router.patch(
  '/admin/users/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { fullName, role, status, bio, phone } = req.body ?? {};
    const target = await User.findById(req.params.id);
    if (!target) throw new HttpError(404, 'Không tìm thấy người dùng');

    if (String(target._id) === req.user!._id && status === 'blocked') {
      throw new HttpError(400, 'Bạn không thể tự khóa tài khoản quản trị của chính mình');
    }

    if (typeof fullName === 'string' && fullName.trim()) target.fullName = fullName.trim();
    if (role === 'admin' || role === 'teacher' || role === 'student') target.role = role;
    if (status === 'active' || status === 'blocked') target.status = status;
    if (typeof bio === 'string') target.bio = bio.trim();
    if (typeof phone === 'string') target.phone = phone.trim();

    await target.save();

    await logActivity({
      user: req.user!._id,
      action: status === 'blocked' ? 'USER_BLOCKED' : 'USER_UPDATED',
      description: `Quản trị viên đã cập nhật ${target.email} (vai trò: ${target.role}, trạng thái: ${target.status})`,
      targetType: 'User',
      targetId: target._id.toString(),
    });

    res.json({ user: target });
  }),
);

router.delete(
  '/admin/users/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    if (req.params.id === req.user!._id) {
      throw new HttpError(400, 'Bạn không thể tự xóa tài khoản của chính mình');
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) throw new HttpError(404, 'Không tìm thấy người dùng');
    res.json({ message: 'Đã xóa tài khoản' });
  }),
);

router.get(
  '/admin/courses',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const query: Record<string, unknown> = {};
    if (search) query.title = new RegExp(escapeRegex(search), 'i');
    if (['Draft', 'Published', 'Archived'].includes(status)) query.status = status;

    const courses = await Course.find(query)
      .populate('category', 'name')
      .populate('teacher', 'fullName email')
      .sort({ createdAt: -1 })
      .lean();

    const enrollCounts = await Enrollment.aggregate([
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(enrollCounts.map((e) => [String(e._id), e.count as number]));

    res.json({
      courses: courses.map((c) => ({
        ...c,
        studentCount: countMap.get(String(c._id)) || 0,
      })),
    });
  }),
);

router.patch(
  '/admin/courses/:id/moderate',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { status } = req.body ?? {};
    if (!['Draft', 'Published', 'Archived'].includes(status)) {
      throw new HttpError(400, 'Trạng thái không hợp lệ');
    }
    const course = await Course.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!course) throw new HttpError(404, 'Không tìm thấy khóa học');

    await logActivity({
      user: req.user!._id,
      action: 'COURSE_MODERATED',
      description: `Quản trị viên đã đặt trạng thái "${course.title}" thành ${status}`,
      targetType: 'Course',
      targetId: course._id.toString(),
    });

    res.json({ course });
  }),
);

router.get(
  '/admin/logs',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    const query = action ? { action } : {};
    const logs = await ActivityLog.find(query)
      .populate('user', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ logs });
  }),
);

router.get(
  '/admin/reported-content',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req: AuthedRequest, res: Response) => {
    const [discussions, comments] = await Promise.all([
      Discussion.find({ 'reports.0': { $exists: true } })
        .populate('author', 'fullName email')
        .populate('course', 'title')
        .lean(),
      Comment.find({ 'reports.0': { $exists: true } })
        .populate('author', 'fullName email')
        .lean(),
    ]);
    res.json({ discussions, comments });
  }),
);

router.patch(
  '/admin/reported-content/:type/:id/resolve',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { action } = req.body ?? {};
    if (req.params.type === 'discussion') {
      if (action === 'delete') {
        await Comment.deleteMany({ discussion: req.params.id });
        await Discussion.findByIdAndDelete(req.params.id);
      } else {
        await Discussion.findByIdAndUpdate(req.params.id, { reports: [] });
      }
    } else if (req.params.type === 'comment') {
      if (action === 'delete') {
        await Comment.findByIdAndDelete(req.params.id);
      } else {
        await Comment.findByIdAndUpdate(req.params.id, { reports: [] });
      }
    }
    res.json({ message: 'Đã xử lý nội dung báo cáo' });
  }),
);

router.get(
  '/admin/config',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req: AuthedRequest, res: Response) => {
    let config = await SystemConfig.findOne({ key: 'global' });
    if (!config) config = await SystemConfig.create({ key: 'global' });
    res.json({ config });
  }),
);

router.patch(
  '/admin/config',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { allowTeacherSelfRegister, maintenanceMode, maxUploadSizeMb, platformNotice } =
      req.body ?? {};
    const updates: Record<string, unknown> = { updatedBy: req.user!._id };
    if (typeof allowTeacherSelfRegister === 'boolean') {
      updates.allowTeacherSelfRegister = allowTeacherSelfRegister;
    }
    if (typeof maintenanceMode === 'boolean') updates.maintenanceMode = maintenanceMode;
    if (Number(maxUploadSizeMb) >= 1 && Number(maxUploadSizeMb) <= 100) {
      updates.maxUploadSizeMb = Number(maxUploadSizeMb);
    }
    if (typeof platformNotice === 'string') updates.platformNotice = platformNotice.trim();

    const config = await SystemConfig.findOneAndUpdate(
      { key: 'global' },
      { $set: updates },
      { new: true, upsert: true },
    );
    res.json({ config });
  }),
);

router.get(
  '/reports',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const range = typeof req.query.range === 'string' ? req.query.range : 'month';
    const since =
      range === 'day'
        ? dayjs().subtract(1, 'day').toDate()
        : range === 'year'
          ? dayjs().subtract(1, 'year').toDate()
          : dayjs().subtract(30, 'day').toDate();

    const [courses, enrollments, submissions, assignments, users] = await Promise.all([
      Course.find().populate('teacher', 'fullName').lean(),
      Enrollment.find({ enrolledAt: { $gte: since } }).populate('student', 'fullName email').lean(),
      Submission.find({ submittedAt: { $gte: since } }).populate('student', 'fullName').lean(),
      Assignment.find().select('_id dueDate').lean(),
      User.find({ createdAt: { $gte: since } }).lean(),
    ]);

    const popularCourses = await Promise.all(
      courses.map(async (c) => {
        const count = await Enrollment.countDocuments({ course: c._id });
        const enrs = await Enrollment.find({ course: c._id }).select('progress').lean();
        const avgCompletion =
          enrs.length > 0
            ? Math.round(enrs.reduce((acc, e) => acc + (e.progress || 0), 0) / enrs.length)
            : 0;
        return {
          courseId: String(c._id),
          title: c.title,
          teacherName: (c.teacher as { fullName?: string })?.fullName || 'Giảng viên',
          enrollments: count,
          avgCompletion,
        };
      }),
    );

    popularCourses.sort((a, b) => b.enrollments - a.enrollments);

    const assignDueMap = new Map(assignments.map((a) => [String(a._id), new Date(a.dueDate)]));
    const onTimeCount = submissions.filter((s) => {
      const due = assignDueMap.get(String(s.assignment));
      return due ? new Date(s.submittedAt) <= due : s.status !== 'Late';
    }).length;
    const onTimeRate =
      submissions.length > 0 ? Math.round((onTimeCount / submissions.length) * 100) : 100;

    res.json({
      range,
      newUsersCount: users.length,
      newEnrollmentsCount: enrollments.length,
      submissionsCount: submissions.length,
      onTimeRate,
      popularCourses: popularCourses.slice(0, 8),
    });
  }),
);

export default router;
