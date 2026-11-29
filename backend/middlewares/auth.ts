import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, UserRole } from '../models/User';

export interface AuthPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export interface AuthedRequest extends Request {
  user?: {
    _id: string;
    fullName: string;
    email: string;
    role: UserRole;
    status: 'active' | 'blocked';
    avatar: string;
  };
}

export function signAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '15m' });
}

export function signRefreshToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục' });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    const user = await User.findById(decoded.sub).select('fullName email role status avatar');

    if (!user) {
      res.status(401).json({ message: 'Không tìm thấy tài khoản' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({ message: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.' });
      return;
    }

    req.user = {
      _id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
    };
    next();
  } catch {
    res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
  }
}

export async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      next();
      return;
    }
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    const user = await User.findById(decoded.sub).select('fullName email role status avatar');
    if (user && user.status === 'active') {
      req.user = {
        _id: user._id.toString(),
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        avatar: user.avatar,
      };
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này' });
      return;
    }
    next();
  };
}
