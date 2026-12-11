import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, FileText, Paperclip, Send, X } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FileUploader, UploadedFileMeta } from '../../components/common/FileUploader';
import { useSocket } from '../../contexts/SocketContext';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Assignment, NotificationItem } from '../../types';
import {
  formatViDate,
  formatViDateTime,
  getAssignmentStatusLabel,
} from '../../utils/i18nLabels';

export function StudentAssignmentsPage() {
  const { showToast } = useToast();
  const { socket } = useSocket();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<UploadedFileMeta[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadAssignments = useCallback(() => {
    setLoading(true);
    api
      .get('/assignments')
      .then((res) => setAssignments(res.data.assignments || []))
      .catch((error) => showToast(getErrorMessage(error), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    if (!socket) return;
    const refreshOnAssignment = (notification: NotificationItem) => {
      if (notification.type === 'assignment') loadAssignments();
    };
    socket.on('notification:new', refreshOnAssignment);
    socket.on('connect', loadAssignments);
    return () => {
      socket.off('notification:new', refreshOnAssignment);
      socket.off('connect', loadAssignments);
    };
  }, [socket, loadAssignments]);

  const openModal = (item: Assignment) => {
    setSelected(item);
    setContent(item.submission?.content || '');
    setFiles(item.submission?.files || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!content.trim() && files.length === 0) {
      showToast('Vui lòng nhập nội dung bài làm hoặc đính kèm tệp', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/submissions', {
        assignmentId: selected._id,
        content,
        files,
      });
      showToast('Nộp bài tập thành công!', 'success');
      setSelected(null);
      loadAssignments();
    } catch (err) {
      showToast(getErrorMessage(err, 'Không thể nộp bài tập'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = assignments.filter((a) =>
    statusFilter === 'ALL' ? true : a.derivedStatus === statusFilter,
  );

  return (
    <DashboardLayout title="Bài tập của tôi">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white dark:bg-[#112022] border border-[#D6E5E2] dark:border-[#1E3437]">
            {['ALL', 'Not Started', 'Submitted', 'Late', 'Graded', 'Returned'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#4A6662] dark:text-[#8CB0AC] hover:text-[#0F2422] dark:hover:text-white'
                }`}
              >
                {st === 'ALL' ? 'Tất cả bài tập' : getAssignmentStatusLabel(st)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title="Không tìm thấy bài tập nào"
            description="Các bài tập được giao trong khóa học bạn đã ghi danh sẽ xuất hiện tại đây."
          />
        ) : (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                  <th className="py-3.5 px-5">Bài tập</th>
                  <th className="py-3.5 px-4">Khóa học</th>
                  <th className="py-3.5 px-4">Hạn nộp</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Điểm số</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                {filtered.map((item) => {
                  const status = item.derivedStatus || 'Not Started';
                  const statusTone =
                    status === 'Graded'
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : status === 'Late' || status === 'Returned'
                        ? 'text-[#E11D48] dark:text-[#FB7185]'
                        : status === 'Submitted'
                          ? 'text-[#0284C7] dark:text-[#38BDF8]'
                          : 'text-[#4A6662] dark:text-[#8CB0AC]';

                  return (
                    <tr
                      key={item._id}
                      className="hover:bg-[#ECF3F1]/70 dark:hover:bg-[#16292B] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                        {item.title}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                        {(item.course as { title?: string })?.title}
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums">
                        {formatViDate(item.dueDate)}
                      </td>
                      <td className={`py-3.5 px-4 text-xs font-semibold ${statusTone}`}>
                        {getAssignmentStatusLabel(status)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-xs font-semibold">
                        {item.submission?.score !== undefined
                          ? `${item.submission.score}/${item.maxScore}`
                          : `— / ${item.maxScore}`}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(item)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0D9488]/10 hover:bg-[#0D9488] text-[#0D9488] dark:text-[#2DD4BF] hover:text-white text-xs font-semibold transition-colors"
                        >
                          {item.submission?.status === 'Graded'
                            ? 'Xem điểm'
                            : item.submission
                              ? 'Cập nhật bài nộp'
                              : 'Nộp bài'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submission Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4EFEC] dark:border-[#182A2D]">
              <div>
                <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                  {(selected.course as { title?: string })?.title}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                  {selected.title}
                </h2>
                <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC] flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24]" />
                  Hạn nộp: {formatViDateTime(selected.dueDate)} · Tối đa {selected.maxScore} điểm
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Đóng cửa sổ bài tập"
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#ECF3F1] dark:hover:bg-[#16292B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 text-sm text-[#0F2422] dark:text-[#D9ECE9] whitespace-pre-line">
              {selected.description}
            </div>

            {selected.submission?.status === 'Graded' || selected.submission?.feedback ? (
              <div className="mt-5 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 p-4 space-y-1.5">
                <p className="flex items-center gap-2 text-sm font-bold text-[#059669] dark:text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4" />
                  Nhận xét từ giảng viên{' '}
                  {selected.submission.score !== undefined &&
                    `(${selected.submission.score}/${selected.maxScore})`}
                </p>
                <p className="text-sm">{selected.submission.feedback || 'Đã chấm điểm.'}</p>
              </div>
            ) : null}

            {selected.submission?.status !== 'Graded' && (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="sub-content" className="block text-xs font-semibold mb-1.5">
                    Nội dung bài làm / Ghi chú nộp bài
                  </label>
                  <textarea
                    id="sub-content"
                    rows={5}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Nhập tóm tắt lời giải, liên kết GitHub hoặc ghi chú nộp bài..."
                    className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
                  />
                </div>

                <div className="space-y-2">
                  <FileUploader
                    label="Đính kèm tệp bài làm"
                    onUploaded={(f) => setFiles((prev) => [...prev, f])}
                  />
                  {files.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {files.map((f, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#ECF3F1] dark:bg-[#16292B] text-xs"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Paperclip className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                            <a
                              href={f.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline truncate"
                            >
                              {f.name}
                            </a>
                          </span>
                          <button
                            type="button"
                            onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-[#E11D48] dark:text-[#FB7185] font-semibold ml-2"
                          >
                            Xóa
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-sm font-medium"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Đang gửi...' : 'Nộp bài tập'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
