import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSocket } from '../../contexts/SocketContext';
import { formatViDateTime } from '../../utils/i18nLabels';

export function NotificationDropdown() {
  const { notifications, unreadCount, markAsRead, markAllRead, deleteNotification } = useSocket();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Thông báo (${unreadCount} chưa đọc)`}
        aria-expanded={open}
        className="relative w-10 h-10 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] hover:border-[#0D9488] flex items-center justify-center text-[#0F2422] dark:text-[#ECF7F5] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#D6E5E2] dark:border-[#1E3437]">
            <h3 className="font-display text-sm font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
              Thông báo
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Đánh dấu đã đọc hết
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E4EFEC] dark:divide-[#182A2D]">
            {notifications.length === 0 ? (
              <div className="py-8 px-4 text-center text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Bạn đã xem hết thông báo.
              </div>
            ) : (
              notifications.slice(0, 6).map((item) => (
                <div
                  key={item._id}
                  className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                    item.isRead
                      ? 'bg-transparent'
                      : 'bg-[#0D9488]/6 dark:bg-[#14B8A6]/12'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (!item.isRead) markAsRead(item._id);
                      }}
                      className="text-left w-full"
                    >
                      <p className="text-xs font-semibold text-[#0F2422] dark:text-[#ECF7F5] truncate">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#4A6662] dark:text-[#8CB0AC] line-clamp-2">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-[#6B8B86] dark:text-[#6E948F] tabular-nums">
                        {formatViDateTime(item.createdAt)}
                      </p>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteNotification(item._id)}
                    aria-label="Xóa thông báo"
                    className="p-1 text-slate-400 hover:text-[#E11D48] transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#0D191B] text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
            >
              Xem tất cả thông báo
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
