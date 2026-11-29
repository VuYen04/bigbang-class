import { Server as HttpServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { AuthPayload } from '../middlewares/auth';
import { User } from '../models/User';

let ioInstance: Server | null = null;
const onlineUserSockets = new Map<string, Set<string>>();

export function getOnlineUserIds(): string[] {
  return Array.from(onlineUserSockets.keys());
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

export function emitToCourse(courseId: string, event: string, payload: unknown) {
  if (!ioInstance) return;
  ioInstance.to(`course:${courseId}`).emit(event, payload);
}

export function emitGlobal(event: string, payload: unknown) {
  if (!ioInstance) return;
  ioInstance.emit(event, payload);
}

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.use(async (socket: Socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        (socket.handshake.headers.authorization?.replace('Bearer ', '') ?? '');

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
      const user = await User.findById(decoded.sub).select('role status fullName');
      if (!user || user.status === 'blocked') {
        return next(new Error('Unauthorized'));
      }

      socket.data.userId = user._id.toString();
      socket.data.role = user.role;
      socket.data.fullName = user.fullName;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const userId = socket.data.userId as string;
    if (!userId) return;

    socket.join(`user:${userId}`);

    if (!onlineUserSockets.has(userId)) {
      onlineUserSockets.set(userId, new Set());
    }
    onlineUserSockets.get(userId)!.add(socket.id);

    await User.findByIdAndUpdate(userId, { lastActiveAt: new Date() }).catch(() => {});
    io.emit('presence:update', { onlineUserIds: getOnlineUserIds() });

    socket.on('course:join', (courseId: string) => {
      if (typeof courseId === 'string' && /^[a-f\d]{24}$/i.test(courseId)) {
        socket.join(`course:${courseId}`);
      }
    });

    socket.on('course:leave', (courseId: string) => {
      if (typeof courseId === 'string' && /^[a-f\d]{24}$/i.test(courseId)) {
        socket.leave(`course:${courseId}`);
      }
    });

    socket.on('disconnect', async () => {
      const sockets = onlineUserSockets.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUserSockets.delete(userId);
          await User.findByIdAndUpdate(userId, { lastActiveAt: new Date() }).catch(() => {});
        }
      }
      io.emit('presence:update', { onlineUserIds: getOnlineUserIds() });
    });
  });

  ioInstance = io;
  return io;
}
