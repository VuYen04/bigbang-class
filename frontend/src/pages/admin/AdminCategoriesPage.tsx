import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Category } from '../../types';
import { getAccountStatusLabel } from '../../utils/i18nLabels';

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Code2');
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const loadCategories = useCallback(() => {
    api
      .get('/categories', { params: { includeInactive: true } })
      .then((res) => setCategories(res.data.categories || []));
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/categories/${editing._id}`, { name, description, icon });
        showToast('Đã cập nhật danh mục', 'success');
      } else {
        await api.post('/categories', { name, description, icon });
        showToast('Đã tạo danh mục mới', 'success');
      }
      setEditing(null);
      setName('');
      setDescription('');
      loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const toggleStatus = async (cat: Category) => {
    const next = cat.status === 'active' ? 'inactive' : 'active';
    await api.patch(`/categories/${cat._id}`, { status: next });
    loadCategories();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/categories/${deleteTarget._id}`);
      showToast('Đã xóa danh mục', 'success');
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout title="Quản lý danh mục">
      <div className="max-w-5xl space-y-6">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold flex items-center gap-2 text-[#0F2422] dark:text-[#ECF7F5]">
            <Plus className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
            {editing ? `Chỉnh sửa "${editing.name}"` : 'Thêm danh mục khóa học'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên danh mục"
              required
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <select
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              aria-label="Chọn biểu tượng"
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            >
              <option value="Code2">Code2 (Lập trình)</option>
              <option value="Palette">Palette (Thiết kế)</option>
              <option value="BarChart3">BarChart3 (Dữ liệu)</option>
              <option value="Cloud">Cloud (Đám mây)</option>
              <option value="Megaphone">Megaphone (Tiếp thị)</option>
            </select>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn"
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
            >
              {editing ? 'Cập nhật danh mục' : 'Tạo danh mục'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setName('');
                  setDescription('');
                }}
                className="px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold"
              >
                Hủy
              </button>
            )}
          </div>
        </form>

        <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                <th className="py-3.5 px-5">Tên danh mục</th>
                <th className="py-3.5 px-4">Số khóa học</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
              {categories.map((cat) => (
                <tr key={cat._id} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-[#0F2422] dark:text-[#ECF7F5]">{cat.name}</p>
                    <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">{cat.description}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono-num">{cat.courseCount ?? 0}</td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleStatus(cat)}
                      className={`text-xs font-semibold ${
                        cat.status === 'active'
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-[#D97706] dark:text-[#FBBF24]'
                      }`}
                    >
                      {getAccountStatusLabel(cat.status)}
                    </button>
                  </td>
                  <td className="py-3.5 px-5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(cat);
                        setName(cat.name);
                        setDescription(cat.description);
                        setIcon(cat.icon);
                      }}
                      aria-label={`Chỉnh sửa ${cat.name}`}
                      className="p-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] hover:border-[#0D9488]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label={`Xóa ${cat.name}`}
                      className="p-1.5 text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa danh mục?"
        message={`Xóa danh mục "${deleteTarget?.name}"?`}
        confirmLabel="Xóa danh mục"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
