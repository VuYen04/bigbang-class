import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApp } from './backend/app';
import { connectDatabase } from './backend/config/db';
import { env } from './backend/config/env';
import { seedDatabaseIfEmpty } from './backend/seed';
import { syncAssignmentData } from './backend/services/assignmentDataService';
import { initSocketServer } from './backend/sockets/index';

async function bootstrap() {
  await connectDatabase();
  await seedDatabaseIfEmpty();
  await syncAssignmentData();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  if (env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[BIGBANG CLASS] Server running at http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
