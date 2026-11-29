# BIGBANG CLASS — Online Learning Platform

BIGBANG CLASS is a full-stack MERN (MongoDB, Mongoose, Express, React, Node.js, Socket.io) online learning platform featuring role-based dashboards for **Administrators**, **Teachers**, and **Students**, real-time notifications, curriculum and material management, assignment submissions & grading, live discussions, and Light/Dark themes.

## Project Structure

```
├── backend/                  # Modular Express + Mongoose + Socket.io backend
│   ├── config/               # Environment & MongoDB connection (supports embedded MongoDB fallback)
│   ├── middlewares/          # JWT auth, RBAC, Multer upload, centralized error handler
│   ├── models/               # 16 Mongoose schemas (User, Course, Enrollment, Assignment, etc.)
│   ├── routes/               # RESTful API modules (/api/auth, /api/courses, /api/assignments, etc.)
│   ├── services/             # Activity audit logs, Nodemailer fallback, real-time notifications
│   ├── sockets/              # Socket.io server for notifications, presence, progress & discussions
│   ├── utils/                # Pure calculation & sanitization helpers + node:test unit tests
│   └── seed.ts               # Idempotent development seed dataset
├── frontend/                 # Modular React + Vite + Tailwind CSS v4 frontend
│   └── src/
│       ├── components/       # Reusable UI (BrandLogo, CourseCard, FileUploader, NotificationDropdown, etc.)
│       ├── contexts/         # AuthContext, SocketContext, ThemeContext, ToastContext
│       ├── layouts/          # PublicLayout & responsive DashboardLayout
│       ├── pages/            # Public, Auth, Student, Teacher, Admin & Common pages
│       ├── routes/           # Role-based ProtectedRoute
│       ├── services/         # Axios client with automatic silent refresh token interceptor
│       └── types/            # Shared TypeScript interfaces
├── public/                   # Static public assets including BIGBANG CLASS brand logo\n├── docs/design-references/   # UI reference screenshots (not required at runtime)
└── server.ts                 # Unified Express + Socket.io + Vite server entry point (port 3000)
```

## Setup & Running Locally

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment variables**
   Copy `.env.example` to `.env` and fill in values as needed:
   - `MONGODB_URI`: Optional in development — when left empty, `backend/config/db.ts` automatically starts an embedded MongoDB server (`mongodb-memory-server`) so you can run the full Mongoose database immediately without external setup. Provide a MongoDB Atlas or local `mongod` URI for persistent production storage.
   - `JWT_SECRET` / `JWT_REFRESH_SECRET`: Signing secrets for JWT access and refresh tokens.
   - `SEED_DEMO_PASSWORD`: Password used by `backend/seed.ts` when seeding demo accounts.
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`: Optional SMTP credentials for Nodemailer password reset emails (logs safely to console if unset).
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Optional Cloudinary configuration (defaults to local confined disk storage under `backend/uploads/`).

3. **Start development server**
   ```bash
   npm run dev
   ```
   The server automatically connects to MongoDB, seeds initial academic data if empty, starts Socket.io, and serves the app at `http://localhost:3000`.

4. **Build & run in production**
   ```bash
   npm run build
   npm start
   ```

5. **Run unit tests**
   ```bash
   npx --yes tsx --test backend/utils/learningMath.test.ts
   ```

## Demo Accounts (Development Seed)

When `backend/seed.ts` runs in development (default password controlled via `SEED_DEMO_PASSWORD`, or `BigBang@2026!` in local non-production dev):

- **Admin**: `admin@bigbangclass.edu`
- **Teachers**: `sarah.chen@bigbangclass.edu`, `marcus.reed@bigbangclass.edu`, `linh.nguyen@bigbangclass.edu`
- **Students**: `alex.rivera@bigbangclass.edu`, `minh.tran@bigbangclass.edu` (10 seeded student accounts total)
