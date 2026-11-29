import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

const LandingPage = lazy(() =>
  import('./pages/public/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const CoursesCatalogPage = lazy(() =>
  import('./pages/public/CoursesCatalogPage').then((m) => ({ default: m.CoursesCatalogPage })),
);
const CourseDetailPage = lazy(() =>
  import('./pages/public/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })),
);

const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);

const StudentDashboardPage = lazy(() =>
  import('./pages/student/StudentDashboardPage').then((m) => ({
    default: m.StudentDashboardPage,
  })),
);
const MyCoursesPage = lazy(() =>
  import('./pages/student/MyCoursesPage').then((m) => ({ default: m.MyCoursesPage })),
);
const LearningRoomPage = lazy(() =>
  import('./pages/student/LearningRoomPage').then((m) => ({ default: m.LearningRoomPage })),
);
const StudentAssignmentsPage = lazy(() =>
  import('./pages/student/StudentAssignmentsPage').then((m) => ({
    default: m.StudentAssignmentsPage,
  })),
);
const MyGradesPage = lazy(() =>
  import('./pages/student/MyGradesPage').then((m) => ({ default: m.MyGradesPage })),
);
const CalendarPage = lazy(() =>
  import('./pages/student/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const DiscussionsPage = lazy(() =>
  import('./pages/student/DiscussionsPage').then((m) => ({ default: m.DiscussionsPage })),
);

const TeacherDashboardPage = lazy(() =>
  import('./pages/teacher/TeacherDashboardPage').then((m) => ({
    default: m.TeacherDashboardPage,
  })),
);
const TeacherCoursesPage = lazy(() =>
  import('./pages/teacher/TeacherCoursesPage').then((m) => ({ default: m.TeacherCoursesPage })),
);
const CourseCurriculumPage = lazy(() =>
  import('./pages/teacher/CourseCurriculumPage').then((m) => ({
    default: m.CourseCurriculumPage,
  })),
);
const TeacherAssignmentsPage = lazy(() =>
  import('./pages/teacher/TeacherAssignmentsPage').then((m) => ({
    default: m.TeacherAssignmentsPage,
  })),
);
const TeacherStudentsPage = lazy(() =>
  import('./pages/teacher/TeacherStudentsPage').then((m) => ({ default: m.TeacherStudentsPage })),
);
const TeacherAnnouncementsPage = lazy(() =>
  import('./pages/teacher/TeacherAnnouncementsPage').then((m) => ({
    default: m.TeacherAnnouncementsPage,
  })),
);

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminCoursesPage = lazy(() =>
  import('./pages/admin/AdminCoursesPage').then((m) => ({ default: m.AdminCoursesPage })),
);
const AdminLogsPage = lazy(() =>
  import('./pages/admin/AdminLogsPage').then((m) => ({ default: m.AdminLogsPage })),
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })),
);
const AdminConfigPage = lazy(() =>
  import('./pages/admin/AdminConfigPage').then((m) => ({ default: m.AdminConfigPage })),
);

const NotificationsPage = lazy(() =>
  import('./pages/common/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/common/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F7F6] dark:bg-[#091314]">
      <div className="w-8 h-8 rounded-full border-3 border-[#0D9488] border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Public */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/courses" element={<CoursesCatalogPage />} />
                  <Route path="/courses/:slugOrId" element={<CourseDetailPage />} />

                  {/* Auth */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                  {/* Shared Protected */}
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Student */}
                  <Route
                    path="/student"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <StudentDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/courses"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <MyCoursesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/learn/:courseId"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <LearningRoomPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/assignments"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <StudentAssignmentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/grades"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <MyGradesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/calendar"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <CalendarPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/discussions"
                    element={
                      <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                        <DiscussionsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Teacher */}
                  <Route
                    path="/teacher"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <TeacherDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/teacher/courses"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <TeacherCoursesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/teacher/courses/:courseId"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <CourseCurriculumPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/teacher/assignments"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <TeacherAssignmentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/teacher/students"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <TeacherStudentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/teacher/announcements"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <TeacherAnnouncementsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/teacher/discussions"
                    element={
                      <ProtectedRoute roles={['teacher', 'admin']}>
                        <DiscussionsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminUsersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/categories"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminCategoriesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/courses"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminCoursesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/logs"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminLogsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/reports"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminReportsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/settings"
                    element={
                      <ProtectedRoute roles={['admin']}>
                        <AdminConfigPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
