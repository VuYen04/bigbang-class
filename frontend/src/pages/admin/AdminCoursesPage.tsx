import { useCallback, useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Course } from '../../types';
import { getCourseStatusLabel } from '../../utils/i18nLabels';

export function AdminCoursesPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const loadCourses = useCallback(() => {
    api
      .get('/admin/courses', {
        params: { search: search || undefined, status: statusFilter || undefined },
      })
      .then((res) => setCourses(res.data.courses || []));
  }, [search, statusFilter]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleModerate = async (id: string, status: 'Draft' | 'Published' | 'Archived') => {
    try {
      await api.patch(`/admin/courses/${id}/moderate`, { status });
      showToast(`Đã chuyển trạng thái khóa học sang ${getCourseStatusLabel(status)}`, 'success');
      loadCourses();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/courses/${deleteTarget._id}`);
    showToast('Đã xóa khóa học', 'success');
    setDeleteTarget(null);
    loadCourses();
  };

  return (
    <DashboardLayout title="Kiểm duyệt khóa học">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#4A6662] dark:text-[#8CB0AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên khóa học..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc khóa học theo trạng thái"
            className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Published">Đã xuất bản</option>
            <option value="Draft">Bản nháp</option>
            <option value="Archived">Đã lưu trữ</option>
          </select>
        </div>

        <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                <th className="py-3.5 px-5">Khóa học</th>
                <th className="py-3.5 px-4">Giảng viên</th>
                <th className="py-3.5 px-4">Danh mục</th>
                <th className="py-3.5 px-4 text-right">Học viên</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
              {courses.map((c) => (
                <tr key={c._id} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                  <td className="py-3.5 px-5 font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                    {c.title}
                  </td>
                  <td className="py-3.5 px-4 text-xs">{c.teacher?.fullName}</td>
                  <td className="py-3.5 px-4 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                    {c.category?.name}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num">{c.studentCount ?? 0}</td>
                  <td className="py-3.5 px-4">
                    <select
                      value={c.status}
                      onChange={(e) =>
                        handleModerate(
                          c._id,
                          e.target.value as 'Draft' | 'Published' | 'Archived',
                        )
                      }
                      aria-label={`Đặt trạng thái cho ${c.title}`}
                      className="px-2.5 py-1 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-xs font-semibold"
                    >
                      <option value="Published">Đã xuất bản</option>
                      <option value="Draft">Bản nháp</option>
                      <option value="Archived">Đã lưu trữ</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Xóa ${c.title}`}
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
        title="Xóa khóa học?"
        message={`Xóa vĩnh viễn khóa học "${deleteTarget?.title}"?`}
        confirmLabel="Xóa khóa học"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
