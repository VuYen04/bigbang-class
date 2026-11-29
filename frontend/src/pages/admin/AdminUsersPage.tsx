import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Plus, Search, Trash2, Unlock, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { User, UserRole } from '../../types';
import { formatViDate, getAccountStatusLabel, getRoleLabel } from '../../utils/i18nLabels';

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('teacher');
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const loadUsers = useCallback(() => {
    setLoading(true);
    api
      .get('/admin/users', {
        params: {
          search: search || undefined,
          role: roleFilter || undefined,
          status: statusFilter || undefined,
          page,
          limit: 10,
        },
      })
      .then((res) => {
        setUsers(res.data.users || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [search, roleFilter, statusFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', { fullName, email, password, role });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      showToast('Đã cấp tài khoản mới thành công', 'success');
      loadUsers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleToggleLock = async (u: User) => {
    const nextStatus = u.status === 'active' ? 'blocked' : 'active';
    try {
      await api.patch(`/admin/users/${u._id}`, { status: nextStatus });
      showToast(
        `${u.fullName} hiện đang ở trạng thái ${getAccountStatusLabel(nextStatus)}`,
        'success',
      );
      loadUsers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleRoleChange = async (u: User, nextRole: UserRole) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { role: nextRole });
      showToast(`Đã cập nhật ${u.fullName} thành ${getRoleLabel(nextRole)}`, 'success');
      loadUsers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      showToast('Đã xóa người dùng', 'success');
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Quản lý tài khoản">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#4A6662] dark:text-[#8CB0AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo họ tên hoặc email..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo vai trò"
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
            >
              <option value="">Tất cả vai trò</option>
              <option value="student">Học viên</option>
              <option value="teacher">Giảng viên</option>
              <option value="admin">Quản trị viên</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo trạng thái"
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="blocked">Đã khóa</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Cấp tài khoản mới
          </button>
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white dark:bg-[#112022] animate-pulse" />
        ) : (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto p-2">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                  <th className="py-3.5 px-4">Người dùng</th>
                  <th className="py-3.5 px-4">Vai trò</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Ngày tham gia</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={u.fullName}
                          avatar={u.avatar}
                          size="sm"
                          isOnline={u.isOnline}
                        />
                        <div>
                          <p className="font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                            {u.fullName}
                          </p>
                          <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                        aria-label={`Đổi vai trò của ${u.fullName}`}
                        className="px-2.5 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-xs font-medium"
                      >
                        <option value="student">Học viên</option>
                        <option value="teacher">Giảng viên</option>
                        <option value="admin">Quản trị viên</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          u.status === 'active'
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-[#E11D48] dark:text-[#FB7185]'
                        }
                      >
                        {getAccountStatusLabel(u.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-[#4A6662] dark:text-[#8CB0AC]">
                      {formatViDate(u.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleToggleLock(u)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold hover:border-[#0D9488]"
                      >
                        {u.status === 'active' ? (
                          <>
                            <Lock className="w-3.5 h-3.5" /> Khóa
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" /> Mở khóa
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        aria-label={`Xóa ${u.fullName}`}
                        className="p-1.5 text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10 rounded-lg align-middle"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 pb-2">
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          </div>
        )}
      </div>

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                Cấp tài khoản mới
              </h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Đóng cửa sổ">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Họ và tên"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Địa chỉ email"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu tạm thời (tối thiểu 6 ký tự)"
              required
              minLength={6}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            >
              <option value="teacher">Giảng viên</option>
              <option value="student">Học viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
              >
                Tạo tài khoản
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa người dùng?"
        message={`Xóa vĩnh viễn tài khoản "${deleteTarget?.fullName}"?`}
        confirmLabel="Xóa người dùng"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
