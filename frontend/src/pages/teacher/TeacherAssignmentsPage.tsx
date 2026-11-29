import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Paperclip, Plus, Trash2, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Assignment, Course, Submission } from '../../types';
import { formatViDate, formatViDateTime, getAssignmentStatusLabel } from '../../utils/i18nLabels';

export function TeacherAssignmentsPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [maxScore, setMaxScore] = useState(100);
  const [allowLate, setAllowLate] = useState(true);

  const [gradingSub, setGradingSub] = useState<Submission | null>(null);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/courses/teacher/mine'), api.get('/assignments')])
      .then(([cRes, aRes]) => {
        const cList: Course[] = cRes.data.courses || [];
        const aList: Assignment[] = aRes.data.assignments || [];
        setCourses(cList);
        setAssignments(aList);
        if (!courseId && cList.length > 0) setCourseId(cList[0]._id);

        const paramAssignId = searchParams.get('assignmentId');
        if (paramAssignId) {
          const found = aList.find((a) => a._id === paramAssignId);
          if (found) openSubmissions(found);
        }
      })
      .finally(() => setLoading(false));
  }, [courseId, searchParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openSubmissions = async (assign: Assignment) => {
    setSelectedAssignment(assign);
    const res = await api.get(`/submissions/assignment/${assign._id}`);
    setSubmissions(res.data.submissions || []);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || !title.trim() || !description.trim() || !dueDate) {
      showToast('Vui lòng nhập đầy đủ thông tin bài tập', 'error');
      return;
    }
    try {
      await api.post('/assignments', {
        courseId,
        title,
        description,
        dueDate,
        maxScore,
        allowLateSubmission: allowLate,
        status: 'Published',
      });
      setShowCreate(false);
      setTitle('');
      setDescription('');
      showToast('Đã giao bài tập và thông báo tới học viên', 'success');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleGrade = async (targetStatus: 'Graded' | 'Returned') => {
    if (!gradingSub) return;
    try {
      await api.patch(`/submissions/${gradingSub._id}/grade`, {
        score: score === '' ? undefined : Number(score),
        feedback,
        status: targetStatus,
      });
      showToast(
        targetStatus === 'Returned'
          ? 'Đã trả bài yêu cầu học viên chỉnh sửa'
          : 'Đã lưu điểm và gửi thông báo tới học viên!',
        'success',
      );
      setGradingSub(null);
      if (selectedAssignment) openSubmissions(selectedAssignment);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteAssignment = async () => {
    if (!deleteTarget) return;
    await api.delete(`/assignments/${deleteTarget._id}`);
    setDeleteTarget(null);
    if (selectedAssignment?._id === deleteTarget._id) setSelectedAssignment(null);
    showToast('Đã xóa bài tập', 'success');
    loadData();
  };

  return (
    <DashboardLayout title="Quản lý bài tập &amp; Chấm điểm">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
            Giao bài tập cho lớp và chấm điểm bài nộp kèm thông báo tức thời.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Tạo bài tập mới
          </button>
        </div>

        {showCreate && (
          <form
            onSubmit={handleCreateAssignment}
            className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Xuất bản bài tập mới
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Khóa học</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tên bài tập</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Đề bài &amp; hướng dẫn</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full p-3.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Hạn nộp</label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Thang điểm tối đa</label>
                <input
                  type="number"
                  min={1}
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold pt-5">
                <input
                  type="checkbox"
                  checked={allowLate}
                  onChange={(e) => setAllowLate(e.target.checked)}
                />
                Cho phép nộp muộn
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
              >
                Giao bài tập
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            {loading ? (
              <div className="h-48 rounded-2xl bg-white dark:bg-[#112022] animate-pulse" />
            ) : assignments.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="w-6 h-6" />}
                title="Chưa có bài tập nào"
                description="Hãy tạo bài tập mới để thu thập bài nộp của học viên."
              />
            ) : (
              assignments.map((a) => (
                <div
                  key={a._id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    selectedAssignment?._id === a._id
                      ? 'border-[#0D9488] bg-white dark:bg-[#112022]'
                      : 'border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openSubmissions(a)}
                      className="text-left flex-1"
                    >
                      <p className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                        {(a.course as { title?: string })?.title}
                      </p>
                      <h3 className="mt-1 font-display text-sm font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                        {a.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                        Hạn {formatViDate(a.dueDate)} · {a.submissionCount ?? 0} bài nộp (
                        {a.gradedCount ?? 0} đã chấm)
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(a)}
                      aria-label={`Xóa ${a.title}`}
                      className="p-1.5 text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
            {selectedAssignment ? (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    Bài nộp · {selectedAssignment.title}
                  </h2>
                  <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                    Điểm tối đa: {selectedAssignment.maxScore} điểm
                  </p>
                </div>

                {submissions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                    Chưa có học viên nào nộp bài cho bài tập này.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {submissions.map((sub) => {
                      const stu = sub.student as { fullName: string; email: string; avatar: string };
                      return (
                        <div
                          key={sub._id}
                          className="rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <UserAvatar name={stu.fullName} avatar={stu.avatar} size="sm" />
                              <div>
                                <p className="text-sm font-semibold">{stu.fullName}</p>
                                <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                                  Nộp lúc {formatViDateTime(sub.submittedAt)} ·{' '}
                                  {getAssignmentStatusLabel(sub.status)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setGradingSub(sub);
                                setScore(sub.score !== undefined ? String(sub.score) : '');
                                setFeedback(sub.feedback || '');
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                            >
                              {sub.status === 'Graded'
                                ? `${sub.score}/${selectedAssignment.maxScore} · Sửa điểm`
                                : 'Chấm điểm'}
                            </button>
                          </div>

                          {sub.content && (
                            <p className="text-xs text-[#0F2422] dark:text-[#D9ECE9] bg-[#ECF3F1] dark:bg-[#16292B] p-3 rounded-xl">
                              {sub.content}
                            </p>
                          )}

                          {sub.files && sub.files.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {sub.files.map((f, i) => (
                                <a
                                  key={i}
                                  href={f.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs hover:border-[#0D9488]"
                                >
                                  <Paperclip className="w-3 h-3" /> {f.name}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-16 text-center text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Chọn một bài tập ở danh sách bên trái để xem và chấm điểm bài nộp của học viên.
              </div>
            )}
          </div>
        </div>
      </div>

      {gradingSub && selectedAssignment && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                Chấm điểm bài nộp
              </h3>
              <button type="button" onClick={() => setGradingSub(null)} aria-label="Đóng cửa sổ chấm điểm">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Điểm số (0 – {selectedAssignment.maxScore})
              </label>
              <input
                type="number"
                min={0}
                max={selectedAssignment.maxScore}
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Nhận xét của giảng viên</label>
              <textarea
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Nhập nhận xét chi tiết và góp ý cho học viên..."
                className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleGrade('Returned')}
                className="px-4 py-2 rounded-xl border border-[#E11D48]/50 text-[#E11D48] dark:text-[#FB7185] text-xs font-semibold"
              >
                Yêu cầu sửa lại
              </button>
              <button
                type="button"
                onClick={() => handleGrade('Graded')}
                className="px-5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold"
              >
                Công bố điểm
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa bài tập?"
        message={`Xóa "${deleteTarget?.title}" cùng toàn bộ bài nộp liên quan của học viên?`}
        confirmLabel="Xóa bài tập"
        onConfirm={handleDeleteAssignment}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
