import React, { useState } from 'react';
import { Moon, Save, Sun } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await api.patch('/auth/profile', { fullName, phone, bio });
      await refreshUser();
      showToast('Đã cập nhật hồ sơ cá nhân', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingPassword(true);
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Đổi mật khẩu thành công', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout title="Cài đặt tài khoản">
      <div className="max-w-3xl space-y-6">
        {/* Theme Preference */}
        <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
          <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
            Giao diện hiển thị
          </h2>
          <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
            Chọn chế độ sáng hoặc tối ưa thích và đồng bộ trên mọi phiên đăng nhập.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setTheme('light', true)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                theme === 'light'
                  ? 'border-[#0D9488] bg-[#0D9488]/10 text-[#0D9488]'
                  : 'border-[#D6E5E2] dark:border-[#1E3437]'
              }`}
            >
              <Sun className="w-4 h-4" /> Chế độ Sáng
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark', true)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                theme === 'dark'
                  ? 'border-[#2DD4BF] bg-[#0D9488]/15 text-[#2DD4BF]'
                  : 'border-[#D6E5E2] dark:border-[#1E3437]'
              }`}
            >
              <Moon className="w-4 h-4" /> Chế độ Tối
            </button>
          </div>
        </div>

        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
            Thông tin cá nhân
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold mb-1.5">
                Họ và tên
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold mb-1.5">
                Số điện thoại
              </label>
              <input
                id="prof-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="prof-bio" className="block text-xs font-semibold mb-1.5">
              Giới thiệu bản thân
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </form>

        {/* Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
            Đổi mật khẩu
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cur-pass" className="block text-xs font-semibold mb-1.5">
                Mật khẩu hiện tại
              </label>
              <input
                id="cur-pass"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-pass" className="block text-xs font-semibold mb-1.5">
                Mật khẩu mới
              </label>
              <input
                id="new-pass"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="px-5 py-2.5 rounded-xl border border-[#0D9488] text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488] hover:text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {savingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
