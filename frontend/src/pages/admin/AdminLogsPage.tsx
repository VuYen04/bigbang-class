import { useEffect, useState } from 'react';
import { Activity, Flag } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { formatViDateTime, getRoleLabel } from '../../utils/i18nLabels';

interface LogRow {
  _id: string;
  action: string;
  description: string;
  targetType: string;
  createdAt: string;
  user?: { fullName: string; email: string; role: string };
}

interface ReportedDiscussion {
  _id: string;
  title: string;
  content: string;
  author?: { fullName: string };
  course?: { title: string };
  reports: { reason: string }[];
}

export function AdminLogsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'logs' | 'reports'>('logs');
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [reportedDiscussions, setReportedDiscussions] = useState<ReportedDiscussion[]>([]);

  const loadAll = () => {
    api.get('/admin/logs').then((res) => setLogs(res.data.logs || []));
    api.get('/admin/reported-content').then((res) => {
      setReportedDiscussions(res.data.discussions || []);
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resolveReport = async (type: 'discussion' | 'comment', id: string, action: 'dismiss' | 'delete') => {
    await api.patch(`/admin/reported-content/${type}/${id}/resolve`, { action });
    showToast(action === 'delete' ? 'Đã gỡ bỏ nội dung vi phạm' : 'Đã bỏ qua báo cáo', 'success');
    loadAll();
  };

  return (
    <DashboardLayout title="Nhật ký hoạt động &amp; Kiểm duyệt">
      <div className="space-y-6">
        <div className="flex gap-2 p-1 rounded-xl bg-white dark:bg-[#112022] border border-[#D6E5E2] dark:border-[#1E3437] w-fit">
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === 'logs'
                ? 'bg-[#0D9488] text-white'
                : 'text-[#4A6662] dark:text-[#8CB0AC]'
            }`}
          >
            <Activity className="w-4 h-4" /> Nhật ký hệ thống
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === 'reports'
                ? 'bg-[#0D9488] text-white'
                : 'text-[#4A6662] dark:text-[#8CB0AC]'
            }`}
          >
            <Flag className="w-4 h-4" /> Nội dung bị báo cáo ({reportedDiscussions.length})
          </button>
        </div>

        {tab === 'logs' ? (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                  <th className="py-3.5 px-5">Mã thao tác</th>
                  <th className="py-3.5 px-4">Người thực hiện</th>
                  <th className="py-3.5 px-4">Mô tả chi tiết</th>
                  <th className="py-3.5 px-5 text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                    <td className="py-3 px-5 font-mono-num text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {log.user?.fullName || 'Hệ thống'} (
                      {log.user?.role ? getRoleLabel(log.user.role) : 'hệ thống'})
                    </td>
                    <td className="py-3 px-4 text-xs">{log.description}</td>
                    <td className="py-3 px-5 text-right text-xs tabular-nums text-[#4A6662] dark:text-[#8CB0AC]">
                      {formatViDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : reportedDiscussions.length === 0 ? (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-8 text-center text-sm text-[#4A6662] dark:text-[#8CB0AC]">
            Hiện không có chủ đề thảo luận hay bình luận nào bị báo cáo cần xử lý.
          </div>
        ) : (
          <div className="space-y-3">
            {reportedDiscussions.map((d) => (
              <div
                key={d._id}
                className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]">
                    {d.reports.length} lượt báo cáo · {d.course?.title}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    {d.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#4A6662] dark:text-[#8CB0AC]">{d.content}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => resolveReport('discussion', d._id, 'dismiss')}
                    className="px-3 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold"
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveReport('discussion', d._id, 'delete')}
                    className="px-3 py-1.5 rounded-lg bg-[#E11D48] text-white text-xs font-semibold"
                  >
                    Gỡ bài viết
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
