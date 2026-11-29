import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { BrandLogo } from '../components/common/BrandLogo';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'teacher' ? '/teacher' : '/student';

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F7F6] text-[#0F2422] dark:bg-[#091314] dark:text-[#ECF7F5]">
      <header className="sticky top-0 z-40 border-b border-[#D6E5E2] dark:border-[#1E3437] bg-white/90 dark:bg-[#0D191B]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <BrandLogo to="/" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A6662] dark:text-[#8CB0AC]">
            <Link
              to="/"
              className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
            >
              Trang chủ
            </Link>
            <Link
              to="/courses"
              className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
            >
              Khóa học
            </Link>
            <a
              href="/#categories"
              className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
            >
              Danh mục
            </a>
            <a
              href="/#about"
              className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
            >
              Giới thiệu
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Chuyển sang giao diện ${theme === 'light' ? 'tối' : 'sáng'}`}
              className="w-10 h-10 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] flex items-center justify-center text-[#0F2422] dark:text-[#ECF7F5] hover:border-[#0D9488] transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {user ? (
              <Link
                to={dashboardPath}
                className="hidden sm:inline-flex px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Bảng điều khiển
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#0F2422] dark:text-[#ECF7F5] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] whitespace-nowrap shrink-0 transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  Bắt đầu học
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Mở menu điều hướng"
              className="md:hidden w-10 h-10 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#0D191B] px-4 py-4 space-y-2">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Trang chủ
            </Link>
            <Link
              to="/courses"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Khóa học
            </Link>
            <a
              href="/#categories"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Danh mục
            </a>
            <a
              href="/#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Giới thiệu
            </a>
            <div className="pt-2 border-t border-[#D6E5E2] dark:border-[#1E3437] flex gap-2">
              {user ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold"
                >
                  Mở Bảng điều khiển
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-sm font-semibold"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold"
                  >
                    Đăng ký
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#0D191B] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo to="/" />
            <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC] max-w-md">
              BIGBANG CLASS kết nối giảng viên và sinh viên với giáo trình bài bản, phòng học tương
              tác trực tiếp, phản hồi tức thì và theo dõi tiến độ minh bạch.
            </p>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-3">Nền tảng</h4>
            <ul className="space-y-2 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
              <li><Link to="/courses" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF]">Danh sách khóa học</Link></li>
              <li><a href="/#categories" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF]">Danh mục đào tạo</a></li>
              <li><a href="/#faq" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF]">Câu hỏi thường gặp</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold mb-3">Tài khoản</h4>
            <ul className="space-y-2 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
              <li><Link to="/login" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF]">Đăng nhập</Link></li>
              <li><Link to="/register" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF]">Tạo tài khoản Học viên</Link></li>
              <li><Link to="/forgot-password" className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF]">Khôi phục mật khẩu</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-[#E4EFEC] dark:border-[#182A2D] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
          <span>© 2026 BIGBANG CLASS. Bảo lưu mọi quyền.</span>
          <span>Nền tảng Học tập Trực tuyến Hiện đại</span>
        </div>
      </footer>
    </div>
  );
}
