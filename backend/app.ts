import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler } from './middlewares/errorHandler';
import assignmentRoutes from './routes/assignmentRoutes';
import authRoutes from './routes/authRoutes';
import categoryRoutes from './routes/categoryRoutes';
import courseRoutes from './routes/courseRoutes';
import curriculumRoutes from './routes/curriculumRoutes';
import discussionRoutes from './routes/discussionRoutes';
import learningRoutes from './routes/learningRoutes';
import platformRoutes from './routes/platformRoutes';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );

  app.use(morgan('tiny'));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'bigbang-class-api' });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api', curriculumRoutes);
  app.use('/api', learningRoutes);
  app.use('/api', assignmentRoutes);
  app.use('/api', discussionRoutes);
  app.use('/api', platformRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API route not found' });
  });

  app.use(errorHandler);
  return app;
}
