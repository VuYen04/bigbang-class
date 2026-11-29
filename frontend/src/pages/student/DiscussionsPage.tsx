import React, { useCallback, useEffect, useState } from 'react';
import { Flag, Heart, MessageSquare, Plus, Send, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { CommentItem, Course, Discussion } from '../../types';
import { formatViDateTime, getRoleLabel } from '../../utils/i18nLabels';

export function DiscussionsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || '');
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [activeDiscussion, setActiveDiscussion] = useState<Discussion | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  useEffect(() => {
    const endpoint = user?.role === 'teacher' ? '/courses/teacher/mine' : '/enrollments/mine';
    api.get(endpoint).then((res) => {
      const list: Course[] =
        user?.role === 'teacher'
          ? res.data.courses || []
          : (res.data.enrollments || []).map((e: { course: Course }) => e.course);
      setCourses(list);
      if (!selectedCourseId && list.length > 0) {
        setSelectedCourseId(list[0]._id);
      }
    });
  }, [user?.role, selectedCourseId]);

  const loadDiscussions = useCallback(() => {
    if (!selectedCourseId) return;
    api
      .get('/discussions', { params: { courseId: selectedCourseId } })
      .then((res) => setDiscussions(res.data.discussions || []))
      .catch(() => setDiscussions([]));
  }, [selectedCourseId]);

  useEffect(() => {
    loadDiscussions();
  }, [loadDiscussions]);

  useEffect(() => {
    if (!socket || !selectedCourseId) return;
    socket.emit('course:join', selectedCourseId);

    const onCreated = (disc: Discussion) => {
      setDiscussions((prev) => {
        if (prev.some((d) => d._id === disc._id)) return prev;
        return [disc, ...prev];
      });
    };

    const onCommentCreated = (payload: { discussionId: string; comment: CommentItem }) => {
      setDiscussions((prev) =>
        prev.map((d) =>
          d._id === payload.discussionId ? { ...d, commentCount: d.commentCount + 1 } : d,
        ),
      );
      if (activeDiscussion?._id === payload.discussionId) {
        setComments((prev) => {
          if (prev.some((c) => c._id === payload.comment._id)) return prev;
          return [...prev, payload.comment];
        });
      }
    };

    socket.on('discussion:created', onCreated);
    socket.on('comment:created', onCommentCreated);
    return () => {
      socket.emit('course:leave', selectedCourseId);
      socket.off('discussion:created', onCreated);
      socket.off('comment:created', onCommentCreated);
    };
  }, [socket, selectedCourseId, activeDiscussion?._id]);

  const openThread = async (disc: Discussion) => {
    setActiveDiscussion(disc);
    const res = await api.get(`/discussions/${disc._id}/comments`);
    setComments(res.data.comments || []);
  };

  const handleCreateDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !title.trim() || !content.trim()) {
      showToast('Vui lòng nhập cả tiêu đề và nội dung thảo luận', 'error');
      return;
    }
    try {
      const res = await api.post('/discussions', {
        courseId: selectedCourseId,
        title,
        content,
      });
      setDiscussions((prev) => {
        if (prev.some((d) => d._id === res.data.discussion._id)) return prev;
        return [res.data.discussion, ...prev];
      });
      setTitle('');
      setContent('');
      setShowNewForm(false);
      showToast('Đã đăng chủ đề thảo luận', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDiscussion || !replyText.trim()) return;
    try {
      const res = await api.post('/comments', {
        discussionId: activeDiscussion._id,
        content: replyText,
        parentCommentId: replyParentId,
      });
      setComments((prev) => {
        if (prev.some((c) => c._id === res.data.comment._id)) return prev;
        return [...prev, res.data.comment];
      });
      setReplyText('');
      setReplyParentId(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleLikeDiscussion = async (id: string) => {
    const res = await api.post(`/discussions/${id}/like`);
    setDiscussions((prev) =>
      prev.map((d) => (d._id === id ? { ...d, likes: res.data.likes } : d)),
    );
  };

  const handleReportDiscussion = async (id: string) => {
    await api.post(`/discussions/${id}/report`, { reason: 'Thành viên lớp báo cáo nội dung' });
    showToast('Đã gửi báo cáo tới quản trị viên để xem xét', 'info');
  };

  const handleDeleteDiscussion = async (id: string) => {
    await api.delete(`/discussions/${id}`);
    setDiscussions((prev) => prev.filter((d) => d._id !== id));
    if (activeDiscussion?._id === id) setActiveDiscussion(null);
    showToast('Đã xóa chủ đề thảo luận', 'success');
  };

  return (
    <DashboardLayout title="Thảo luận lớp học">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <select
            value={selectedCourseId}
            onChange={(e) => {
              setSelectedCourseId(e.target.value);
              setActiveDiscussion(null);
            }}
            aria-label="Chọn khóa học để thảo luận"
            className="px-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm font-medium min-w-[260px]"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" /> Tạo chủ đề mới
          </button>
        </div>

        {showNewForm && (
          <form
            onSubmit={handleCreateDiscussion}
            className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Bắt đầu chủ đề thảo luận
            </h2>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề chủ đề..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Đặt câu hỏi hoặc chia sẻ kinh nghiệm cùng các bạn trong lớp..."
              className="w-full p-3.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
              >
                Đăng chủ đề
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            {discussions.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="w-6 h-6" />}
                title="Chưa có cuộc thảo luận nào"
                description="Hãy mở đầu chủ đề trao đổi đầu tiên trong khóa học này."
              />
            ) : (
              discussions.map((d) => (
                <div
                  key={d._id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    activeDiscussion?._id === d._id
                      ? 'border-[#0D9488] bg-white dark:bg-[#112022]'
                      : 'border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openThread(d)}
                    className="w-full text-left"
                  >
                    <h3 className="font-display text-sm font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                      {d.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC] line-clamp-2">
                      {d.content}
                    </p>
                  </button>
                  <div className="mt-3 pt-3 border-t border-[#E4EFEC] dark:border-[#182A2D] flex items-center justify-between text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                    <span>{d.author?.fullName}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleLikeDiscussion(d._id)}
                        className="inline-flex items-center gap-1 hover:text-[#E11D48] dark:hover:text-[#FB7185]"
                      >
                        <Heart className="w-3.5 h-3.5" /> {d.likes.length}
                      </button>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <MessageSquare className="w-3.5 h-3.5" /> {d.commentCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReportDiscussion(d._id)}
                        aria-label="Báo cáo chủ đề"
                        className="hover:text-[#E11D48] dark:hover:text-[#FB7185]"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                      {(user?._id === d.author?._id || user?.role !== 'student') && (
                        <button
                          type="button"
                          onClick={() => handleDeleteDiscussion(d._id)}
                          aria-label="Xóa chủ đề"
                          className="hover:text-[#E11D48] dark:hover:text-[#FB7185]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
            {activeDiscussion ? (
              <div className="space-y-5">
                <div className="pb-4 border-b border-[#E4EFEC] dark:border-[#182A2D]">
                  <div className="flex items-center gap-3 mb-3">
                    <UserAvatar
                      name={activeDiscussion.author?.fullName || 'Thành viên'}
                      avatar={activeDiscussion.author?.avatar}
                      size="sm"
                    />
                    <div>
                      <p className="text-xs font-semibold">{activeDiscussion.author?.fullName}</p>
                      <p className="text-[11px] text-[#4A6662] dark:text-[#8CB0AC]">
                        {getRoleLabel(activeDiscussion.author?.role)} ·{' '}
                        {formatViDateTime(activeDiscussion.createdAt)}
                      </p>
                    </div>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    {activeDiscussion.title}
                  </h2>
                  <p className="mt-2 text-sm whitespace-pre-line">{activeDiscussion.content}</p>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {comments.map((c) => (
                    <div
                      key={c._id}
                      className={`rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] p-3.5 ${
                        c.parentComment ? 'ml-6 bg-[#ECF3F1] dark:bg-[#16292B]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold">
                          {c.author?.fullName}{' '}
                          <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                            ({getRoleLabel(c.author?.role)})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyParentId(c._id)}
                          className="text-[#0D9488] dark:text-[#2DD4BF] font-semibold hover:underline"
                        >
                          Trả lời
                        </button>
                      </div>
                      <p className="text-sm">{c.content}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handlePostComment} className="space-y-2 pt-2">
                  {replyParentId && (
                    <div className="flex items-center justify-between text-xs text-[#0D9488] dark:text-[#2DD4BF]">
                      <span>Đang phản hồi bình luận đã chọn</span>
                      <button type="button" onClick={() => setReplyParentId(null)}>
                        Hủy phản hồi
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Nhập bình luận của bạn..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                    >
                      <Send className="w-4 h-4" /> Gửi
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="py-16 text-center text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Chọn một chủ đề ở danh sách bên trái để xem và trao đổi theo thời gian thực.
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
