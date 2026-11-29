import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { useSocket } from '../../contexts/SocketContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { formatViDateTime } from '../../utils/i18nLabels';

export function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllRead, deleteNotification } = useSocket();

  return (
    <DashboardLayout title="Trung tâm thông báo">
      <div className="max-w-4xl space-y-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
            {unreadCount} thông báo chưa đọc
          </p>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllRead()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
            >
              <CheckCheck className="w-4 h-4" /> Đánh dấu đã đọc tất cả
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-6 h-6" />}
            title="Chưa có thông báo nào"
            description="Thông báo thời gian thực về điểm số, bài tập, thông báo lớp và thảo luận sẽ hiển thị tại đây."
          />
        ) : (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] divide-y divide-[#E4EFEC] dark:divide-[#182A2D]">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`p-4 flex items-start justify-between gap-4 ${
                  n.isRead ? '' : 'bg-[#0D9488]/5 dark:bg-[#0D9488]/10'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                    {n.title}
                  </p>
                  <p className="mt-1 text-sm text-[#4A6662] dark:text-[#8CB0AC]">{n.message}</p>
                  <p className="mt-1.5 text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                    {formatViDateTime(n.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n._id)}
                      className="px-3 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold hover:border-[#0D9488]"
                    >
                      Đánh dấu đã đọc
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(n._id)}
                    aria-label="Xóa thông báo"
                    className="p-2 text-slate-400 hover:text-[#E11D48] dark:hover:text-[#FB7185]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
