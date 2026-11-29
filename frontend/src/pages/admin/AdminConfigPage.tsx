import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';

export function AdminConfigPage() {
  const { showToast } = useToast();
  const [allowTeacherSelfRegister, setAllowTeacherSelfRegister] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maxUploadSizeMb, setMaxUploadSizeMb] = useState(25);
  const [platformNotice, setPlatformNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/config').then((res) => {
      const cfg = res.data.config;
      if (cfg) {
        setAllowTeacherSelfRegister(Boolean(cfg.allowTeacherSelfRegister));
        setMaintenanceMode(Boolean(cfg.maintenanceMode));
        setMaxUploadSizeMb(Number(cfg.maxUploadSizeMb || 25));
        setPlatformNotice(cfg.platformNotice || '');
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.patch('/admin/config', {
        allowTeacherSelfRegister,
        maintenanceMode,
        maxUploadSizeMb,
        platformNotice,
      });
      showToast('Đã lưu cấu hình hệ thống', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Cấu hình hệ thống">
      <form
        onSubmit={handleSave}
        className="max-w-2xl rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4EFEC] dark:border-[#182A2D]">
          <div>
            <p className="text-sm font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
              Cho phép giảng viên tự đăng ký tài khoản
            </p>
            <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">
              Khi tắt, biểu mẫu đăng ký công khai chỉ tạo tài khoản Học viên.
            </p>
          </div>
          <input
            type="checkbox"
            checked={allowTeacherSelfRegister}
            onChange={(e) => setAllowTeacherSelfRegister(e.target.checked)}
            className="w-5 h-5 accent-[#0D9488]"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4EFEC] dark:border-[#182A2D]">
          <div>
            <p className="text-sm font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
              Chế độ bảo trì hệ thống
            </p>
            <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">
              Hiển thị thông báo bảo trì trên các cổng đăng ký công khai.
            </p>
          </div>
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="w-5 h-5 accent-[#0D9488]"
          />
        </div>

        <div>
          <label htmlFor="cfg-upload" className="block text-xs font-semibold mb-1.5">
            Dung lượng tải lên tối đa (MB)
          </label>
          <input
            id="cfg-upload"
            type="number"
            min={1}
            max={100}
            value={maxUploadSizeMb}
            onChange={(e) => setMaxUploadSizeMb(Number(e.target.value))}
            className="w-40 px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm font-mono-num"
          />
        </div>

        <div>
          <label htmlFor="cfg-notice" className="block text-xs font-semibold mb-1.5">
            Thông báo chung toàn nền tảng
          </label>
          <input
            id="cfg-notice"
            type="text"
            value={platformNotice}
            onChange={(e) => setPlatformNotice(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold disabled:opacity-60"
        >
          <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
        </button>
      </form>
    </DashboardLayout>
  );
}
