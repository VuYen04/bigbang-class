import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useTheme } from '../contexts/ThemeContext';
import { getRoleLabel } from '../utils/i18nLabels';
import { BrandLogo } from '../components/common/BrandLogo';
import { UserAvatar } from '../components/common/UserAvatar';
import { NotificationDropdown } from '../components/notifications/NotificationDropdown';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

function getNavItems(role: 'student' | 'teacher' | 'admin'): NavItem[] {
  if (role === 'teacher') {
    return [
      { to: '/teacher', label: 'Tổng quan', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
      { to: '/teacher/courses', label: 'Khóa học của tôi', icon: <BookOpen className="w-4 h-4" /> },
      { to: '/teacher/assignments', label: 'Bài tập & Chấm điểm', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { to: '/teacher/students', label: 'Sinh viên', icon: <Users className="w-4 h-4" /> },
      { to: '/teacher/announcements', label: 'Thông báo lớp', icon: <Megaphone className="w-4 h-4" /> },
      { to: '/teacher/discussions', label: 'Thảo luận', icon: <MessageSquare className="w-4 h-4" /> },
      { to: '/courses', label: 'Kho khóa học', icon: <Compass className="w-4 h-4" /> },
    ];
  }
  if (role === 'admin') {
    return [
      { to: '/admin', label: 'Tổng quan', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
      { to: '/admin/users', label: 'Người dùng', icon: <Users className="w-4 h-4" /> },
      { to: '/admin/categories', label: 'Danh mục', icon: <FolderKanban className="w-4 h-4" /> },
      { to: '/admin/courses', label: 'Khóa học', icon: <BookOpen className="w-4 h-4" /> },
      { to: '/admin/logs', label: 'Nhật ký hoạt động', icon: <Activity className="w-4 h-4" /> },
      { to: '/admin/reports', label: 'Báo cáo & Kiểm duyệt', icon: <BarChart3 className="w-4 h-4" /> },
      { to: '/admin/settings', label: 'Cấu hình hệ thống', icon: <Shield className="w-4 h-4" /> },
    ];
  }
  return [
    { to: '/student', label: 'Tổng quan', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
    { to: '/student/courses', label: 'Khóa học của tôi', icon: <GraduationCap className="w-4 h-4" /> },
    { to: '/student/assignments', label: 'Bài tập', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { to: '/student/grades', label: 'Bảng điểm', icon: <Award className="w-4 h-4" /> },
    { to: '/student/calendar', label: 'Lịch học', icon: <Calendar className="w-4 h-4" /> },
    { to: '/student/discussions', label: 'Thảo luận', icon: <MessageSquare className="w-4 h-4" /> },
    { to: '/courses', label: 'Khám phá khóa học', icon: <Compass className="w-4 h-4" /> },
  ];
}

export function DashboardLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { onlineUserIds } = useSocket();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const navItems = getNavItems(user.role);
  const isOnline = onlineUserIds.includes(user._id);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebarLinks = (isMobile = false) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => {
            if (isMobile) setMobileOpen(false);
          }}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#0D9488] text-white'
                : 'text-[#4A6662] dark:text-[#8CB0AC] hover:bg-[#ECF3F1] dark:hover:bg-[#16292B] hover:text-[#0F2422] dark:hover:text-[#ECF7F5]'
            }`
          }
        >
          <span className="shrink-0">{item.icon}</span>
          {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F7F6] text-[#0F2422] dark:bg-[#091314] dark:text-[#ECF7F5]">
      {/* Thanh điều hướng Desktop */}
      <aside
        className={`hidden lg:flex flex-col border-r border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#0D191B] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#D6E5E2] dark:border-[#1E3437]">
          <BrandLogo to="/" compact={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="w-8 h-8 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] flex items-center justify-center text-[#4A6662] dark:text-[#8CB0AC] hover:text-[#0F2422] dark:hover:text-white"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderSidebarLinks(false)}

        <div className="p-3 border-t border-[#D6E5E2] dark:border-[#1E3437] space-y-1">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#0D9488] text-white'
                  : 'text-[#4A6662] dark:text-[#8CB0AC] hover:bg-[#ECF3F1] dark:hover:bg-[#16292B]'
              }`
            }
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Cài đặt</span>}
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Ngăn kéo điều hướng Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white dark:bg-[#0D191B] h-full flex flex-col border-r border-[#D6E5E2] dark:border-[#1E3437] z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#D6E5E2] dark:border-[#1E3437]">
              <BrandLogo to="/" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Đóng menu điều hướng"
                className="w-9 h-9 rounded-lg flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks(true)}
            <div className="p-3 border-t border-[#D6E5E2] dark:border-[#1E3437] space-y-1">
              <Link
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#4A6662] dark:text-[#8CB0AC]"
              >
                <Settings className="w-4 h-4" /> Cài đặt
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#E11D48] dark:text-[#FB7185]"
              >
                <LogOut className="w-4 h-4" /> Đăng xuất
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Khung nội dung chính */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-3 sm:px-6 border-b border-[#D6E5E2] dark:border-[#1E3437] bg-white/90 dark:bg-[#0D191B]/90 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden w-9 h-9 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Chuyển sang giao diện ${theme === 'light' ? 'tối' : 'sáng'}`}
              className="w-10 h-10 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] flex items-center justify-center hover:border-[#0D9488] transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <NotificationDropdown />

            <Link
              to="/settings"
              className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] hover:border-[#0D9488] transition-colors"
            >
              <UserAvatar name={user.fullName} avatar={user.avatar} size="sm" isOnline={isOnline} />
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#0F2422] dark:text-[#ECF7F5] max-w-[120px] truncate">
                  {user.fullName}
                </p>
                <p className="text-[11px] text-[#4A6662] dark:text-[#8CB0AC]">
                  {getRoleLabel(user.role)}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
