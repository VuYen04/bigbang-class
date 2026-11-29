import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import {
  AuthedRequest,
  hashToken,
  requireAuth,
  signAccessToken,
  signRefreshToken,
} from '../middlewares/auth';
import { asyncHandler, HttpError } from '../middlewares/errorHandler';
import { SystemConfig } from '../models/SystemConfig';
import { User } from '../models/User';
import { UserSetting } from '../models/UserSetting';
import { logActivity } from '../services/activityService';
import { sendEmail } from '../services/emailService';

const router = Router();

function setRefreshCookie(req: Request, res: Response, refreshToken: string) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie('bb_refresh_token', refreshToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

function clearRefreshCookie(req: Request, res: Response) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie('bb_refresh_token', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/api/auth',
  });
}

function sanitizeUser(user: {
  _id: unknown;
  fullName: string;
  email: string;
  avatar: string;
  role: string;
  status: string;
  bio: string;
  phone: string;
  lastActiveAt: Date;
  createdAt: Date;
}) {
  return {
    _id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    avatar: user.avatar,
    role: user.role,
    status: user.status,
    bio: user.bio,
    phone: user.phone,
    lastActiveAt: user.lastActiveAt,
    createdAt: user.createdAt,
  };
}

router.post(
  '/register',
  asyncHandler(async (req: Request, res: Response) => {
    const { fullName, email, password, requestedRole } = req.body ?? {};
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      throw new HttpError(400, 'Họ tên phải có ít nhất 2 ký tự');
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new HttpError(400, 'Vui lòng nhập địa chỉ email hợp lệ');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      throw new HttpError(400, 'Mật khẩu phải có ít nhất 6 ký tự');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new HttpError(409, 'Email này đã được đăng ký tài khoản');
    }

    const sysConfig = await SystemConfig.findOne({ key: 'global' });
    const allowTeacher = Boolean(sysConfig?.allowTeacherSelfRegister);
    const assignedRole =
      requestedRole === 'teacher' && allowTeacher ? 'teacher' : 'student';

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: assignedRole,
      status: 'active',
    });

    const settings = await UserSetting.create({ user: user._id });

    const payload = {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    user.refreshTokenHashes = [hashToken(refreshToken)];
    await user.save();

    await logActivity({
      user: user._id,
      action: 'REGISTER',
      description: `${user.fullName} đã đăng ký tài khoản (${user.role})`,
      targetType: 'User',
      targetId: user._id.toString(),
    });

    setRefreshCookie(req, res, refreshToken);
    res.status(201).json({
      user: sanitizeUser(user),
      settings,
      accessToken,
    });
  }),
);

router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      throw new HttpError(400, 'Vui lòng nhập email và mật khẩu');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+password +refreshTokenHashes',
    );
    if (!user) {
      throw new HttpError(401, 'Email hoặc mật khẩu không chính xác');
    }
    if (user.status === 'blocked') {
      throw new HttpError(403, 'Tài khoản của bạn đã bị quản trị viên tạm khóa');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new HttpError(401, 'Email hoặc mật khẩu không chính xác');
    }

    const payload = {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    const tokenHash = hashToken(refreshToken);
    user.refreshTokenHashes = [...(user.refreshTokenHashes || []).slice(-4), tokenHash];
    user.lastActiveAt = new Date();
    await user.save();

    let settings = await UserSetting.findOne({ user: user._id });
    if (!settings) {
      settings = await UserSetting.create({ user: user._id });
    }

    await logActivity({
      user: user._id,
      action: 'LOGIN',
      description: `${user.fullName} đã đăng nhập`,
      targetType: 'User',
      targetId: user._id.toString(),
    });

    setRefreshCookie(req, res, refreshToken);
    res.json({
      user: sanitizeUser(user),
      settings,
      accessToken,
    });
  }),
);

router.post(
  '/refresh',
  asyncHandler(async (req: Request, res: Response) => {
    const rawToken = req.cookies?.bb_refresh_token as string | undefined;
    if (!rawToken) {
      res.status(200).json({ user: null, accessToken: null, authenticated: false });
      return;
    }

    let decoded: { sub: string; role: string; email: string };
    try {
      decoded = jwt.verify(rawToken, env.JWT_REFRESH_SECRET) as {
        sub: string;
        role: string;
        email: string;
      };
    } catch {
      clearRefreshCookie(req, res);
      res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn' });
      return;
    }

    const user = await User.findById(decoded.sub).select('+refreshTokenHashes');
    if (!user || user.status === 'blocked') {
      clearRefreshCookie(req, res);
      res.status(401).json({ message: 'Phiên đăng nhập không khả dụng' });
      return;
    }

    const incomingHash = hashToken(rawToken);
    if (!user.refreshTokenHashes.includes(incomingHash)) {
      clearRefreshCookie(req, res);
      res.status(401).json({ message: 'Phiên đăng nhập đã bị thu hồi' });
      return;
    }

    const payload = {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    };
    const accessToken = signAccessToken(payload);
    const nextRefresh = signRefreshToken(payload);
    user.refreshTokenHashes = [
      ...user.refreshTokenHashes.filter((h) => h !== incomingHash).slice(-4),
      hashToken(nextRefresh),
    ];
    user.lastActiveAt = new Date();
    await user.save();

    let settings = await UserSetting.findOne({ user: user._id });
    if (!settings) {
      settings = await UserSetting.create({ user: user._id });
    }

    setRefreshCookie(req, res, nextRefresh);
    res.json({
      user: sanitizeUser(user),
      settings,
      accessToken,
    });
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req: Request, res: Response) => {
    const rawToken = req.cookies?.bb_refresh_token as string | undefined;
    if (rawToken) {
      try {
        const decoded = jwt.verify(rawToken, env.JWT_REFRESH_SECRET) as { sub: string };
        const user = await User.findById(decoded.sub).select('+refreshTokenHashes');
        if (user) {
          const incomingHash = hashToken(rawToken);
          user.refreshTokenHashes = user.refreshTokenHashes.filter((h) => h !== incomingHash);
          await user.save();
        }
      } catch {
        // Ignore expired token during logout
      }
    }
    clearRefreshCookie(req, res);
    res.json({ message: 'Đã đăng xuất thành công' });
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const user = await User.findById(req.user!._id);
    if (!user) throw new HttpError(404, 'Không tìm thấy người dùng');
    let settings = await UserSetting.findOne({ user: user._id });
    if (!settings) settings = await UserSetting.create({ user: user._id });
    res.json({ user: sanitizeUser(user), settings });
  }),
);

router.patch(
  '/profile',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { fullName, bio, phone, avatar } = req.body ?? {};
    const updates: Record<string, unknown> = {};
    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      updates.fullName = fullName.trim().slice(0, 120);
    }
    if (typeof bio === 'string') updates.bio = bio.trim().slice(0, 500);
    if (typeof phone === 'string') updates.phone = phone.trim().slice(0, 30);
    if (typeof avatar === 'string') updates.avatar = avatar.trim().slice(0, 500);

    const user = await User.findByIdAndUpdate(req.user!._id, updates, { new: true });
    if (!user) throw new HttpError(404, 'Không tìm thấy người dùng');
    res.json({ user: sanitizeUser(user) });
  }),
);

router.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!currentPassword || !newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new HttpError(400, 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 6 ký tự)');
    }

    const user = await User.findById(req.user!._id).select('+password');
    if (!user) throw new HttpError(404, 'Không tìm thấy người dùng');

    const ok = await bcrypt.compare(String(currentPassword), user.password);
    if (!ok) throw new HttpError(400, 'Mật khẩu hiện tại không chính xác');

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Đổi mật khẩu thành công' });
  }),
);

router.post(
  '/forgot-password',
  asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body ?? {};
    if (!email || typeof email !== 'string') {
      throw new HttpError(400, 'Vui lòng nhập email');
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (user) {
      const rawReset = crypto.randomBytes(24).toString('hex');
      user.resetPasswordToken = hashToken(rawReset);
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const resetUrl = `${env.APP_URL}/reset-password?token=${rawReset}`;
      await sendEmail({
        to: user.email,
        subject: 'BIGBANG CLASS — Đặt lại mật khẩu của bạn',
        text: `Đặt lại mật khẩu BIGBANG CLASS của bạn qua liên kết sau: ${resetUrl}`,
      });
    }
    res.json({
      message:
        'Nếu email khớp với một tài khoản trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.',
    });
  }),
);

router.post(
  '/reset-password',
  asyncHandler(async (req: Request, res: Response) => {
    const { token, newPassword } = req.body ?? {};
    if (!token || typeof token !== 'string' || !newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new HttpError(400, 'Mã đặt lại và mật khẩu mới (tối thiểu 6 ký tự) là bắt buộc');
    }
    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    if (!user) {
      throw new HttpError(400, 'Liên kết đặt lại không hợp lệ hoặc đã hết hạn');
    }
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay bây giờ.' });
  }),
);

router.get(
  '/settings',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    let settings = await UserSetting.findOne({ user: req.user!._id });
    if (!settings) settings = await UserSetting.create({ user: req.user!._id });
    res.json({ settings });
  }),
);

router.patch(
  '/settings',
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res: Response) => {
    const { theme, notificationPreferences, language } = req.body ?? {};
    const updates: Record<string, unknown> = {};
    if (theme === 'light' || theme === 'dark') updates.theme = theme;
    if (language === 'en' || language === 'vi') updates.language = language;
    if (notificationPreferences && typeof notificationPreferences === 'object') {
      updates.notificationPreferences = {
        assignments: Boolean(notificationPreferences.assignments),
        grades: Boolean(notificationPreferences.grades),
        announcements: Boolean(notificationPreferences.announcements),
        discussions: Boolean(notificationPreferences.discussions),
      };
    }

    const settings = await UserSetting.findOneAndUpdate(
      { user: req.user!._id },
      { $set: updates },
      { new: true, upsert: true },
    );
    res.json({ settings });
  }),
);

router.get(
  '/public-config',
  asyncHandler(async (_req: Request, res: Response) => {
    const cfg = await SystemConfig.findOne({ key: 'global' });
    res.json({
      allowTeacherSelfRegister: Boolean(cfg?.allowTeacherSelfRegister),
      maintenanceMode: Boolean(cfg?.maintenanceMode),
      platformNotice: cfg?.platformNotice || '',
    });
  }),
);

const DEMO_ACCOUNTS_META = [
  {
    email: 'alex.rivera@bigbangclass.edu',
    role: 'student',
    roleLabel: 'Học viên',
    summary: 'Đã ghi danh 4 khóa học, có tiến độ, bảng điểm & bài tập.',
  },
  {
    email: 'minh.tran@bigbangclass.edu',
    role: 'student',
    roleLabel: 'Học viên 2',
    summary: 'Tài khoản học viên thứ 2 để kiểm tra thảo luận & tương tác.',
  },
  {
    email: 'sarah.chen@bigbangclass.edu',
    role: 'teacher',
    roleLabel: 'Giảng viên',
    summary: 'Phụ trách 2 khóa học, có bài nộp chờ chấm & lịch giảng.',
  },
  {
    email: 'marcus.reed@bigbangclass.edu',
    role: 'teacher',
    roleLabel: 'Giảng viên 2',
    summary: 'Giảng viên chuyên ngành Thiết kế Sản phẩm & UI/UX.',
  },
  {
    email: 'admin@bigbangclass.edu',
    role: 'admin',
    roleLabel: 'Quản trị viên',
    summary: 'Toàn quyền quản lý người dùng, danh mục, khóa học & báo cáo.',
  },
];

function isDemoModeEnabled(): boolean {
  return (
    !env.MONGODB_URI ||
    env.NODE_ENV !== 'production' ||
    process.env.ENABLE_DEMO_LOGIN === 'true'
  );
}

router.get(
  '/demo-accounts',
  asyncHandler(async (_req: Request, res: Response) => {
    if (!isDemoModeEnabled()) {
      res.json({ enabled: false, accounts: [] });
      return;
    }

    const emails = DEMO_ACCOUNTS_META.map((item) => item.email);
    const dbUsers = await User.find({ email: { $in: emails }, status: 'active' }).select(
      'fullName email role avatar',
    );
    const byEmail = new Map(dbUsers.map((u) => [u.email.toLowerCase(), u]));

    const accounts = DEMO_ACCOUNTS_META.map((meta) => {
      const user = byEmail.get(meta.email);
      if (!user) return null;
      return {
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        roleLabel: meta.roleLabel,
        summary: meta.summary,
        avatar: user.avatar,
      };
    }).filter(Boolean);

    const passwordHint = env.SEED_DEMO_PASSWORD || 'BigBang@2026!';
    res.json({ enabled: accounts.length > 0, accounts, passwordHint });
  }),
);

router.post(
  '/demo-login',
  asyncHandler(async (req: Request, res: Response) => {
    if (!isDemoModeEnabled()) {
      throw new HttpError(403, 'Chức năng đăng nhập nhanh demo không khả dụng');
    }
    const { email } = req.body ?? {};
    if (!email || typeof email !== 'string') {
      throw new HttpError(400, 'Vui lòng chọn tài khoản demo');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isAllowlisted = DEMO_ACCOUNTS_META.some((item) => item.email === normalizedEmail);
    if (!isAllowlisted) {
      throw new HttpError(403, 'Tài khoản này không nằm trong danh sách demo hợp lệ');
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+refreshTokenHashes');
    if (!user) {
      throw new HttpError(404, 'Không tìm thấy tài khoản demo');
    }
    if (user.status === 'blocked') {
      throw new HttpError(403, 'Tài khoản demo này hiện đang bị khóa');
    }

    const payload = {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    const tokenHash = hashToken(refreshToken);
    user.refreshTokenHashes = [...(user.refreshTokenHashes || []).slice(-4), tokenHash];
    user.lastActiveAt = new Date();
    await user.save();

    let settings = await UserSetting.findOne({ user: user._id });
    if (!settings) {
      settings = await UserSetting.create({ user: user._id });
    }

    await logActivity({
      user: user._id,
      action: 'LOGIN',
      description: `${user.fullName} đã đăng nhập nhanh (Demo)`,
      targetType: 'User',
      targetId: user._id.toString(),
    });

    setRefreshCookie(req, res, refreshToken);
    res.json({
      user: sanitizeUser(user),
      settings,
      accessToken,
    });
  }),
);

export default router;
