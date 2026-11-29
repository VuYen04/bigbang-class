import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Megaphone, Plus, Trash2 } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Course } from '../../types';
import { formatViDateTime } from '../../utils/i18nLabels';

interface AnnouncementDoc {
  _id: string;
  title: string;
  content: string;
  meetingUrl?: string;
  scheduledAt?: string;
  createdAt: string;
}

export function TeacherAnnouncementsPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [announcements, setAnnouncements] = useState<AnnouncementDoc[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');

  useEffect(() => {
    api.get('/courses/teacher/mine').then((res) => {
      const list: Course[] = res.data.courses || [];
      setCourses(list);
      if (list.length > 0) setCourseId(list[0]._id);
    });
  }, []);

  const loadAnnouncements = useCallback(() => {
    if (!courseId) return;
    api
      .get(`/courses/${courseId}/announcements`)
      .then((res) => setAnnouncements(res.data.announcements || []));
  }, [courseId]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || !title.trim() || !content.trim()) {
      showToast('Vui lòng nhập tiêu đề và nội dung thông báo', 'error');
      return;
    }
    try {
      await api.post(`/courses/${courseId}/announcements`, {
        title,
        content,
        meetingUrl,
        scheduledAt: scheduledAt || undefined,
      });
      setTitle('');
      setContent('');
      setMeetingUrl('');
      setScheduledAt('');
      showToast('Đã gửi thông báo đến toàn bộ học viên trong lớp!', 'success');
      loadAnnouncements();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/courses/announcements/${id}`);
    showToast('Đã xóa thông báo', 'success');
    loadAnnouncements();
  };

  return (
    <DashboardLayout title="Thông báo lớp học &amp; Lịch trực tuyến">
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            aria-label="Chọn khóa học"
            className="px-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm min-w-[260px]"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold flex items-center gap-2 text-[#0F2422] dark:text-[#ECF7F5]">
            <Plus className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" /> Gửi thông báo đến lớp
          </h2>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề thông báo hoặc buổi học trực tuyến"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
          />
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Nội dung thông báo gửi học viên..."
            required
            className="w-full p-3.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="Liên kết Google Meet / Zoom (tùy chọn)"
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              aria-label="Thời gian buổi học (tùy chọn)"
              className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold"
          >
            Phát thông báo
          </button>
        </form>

        {announcements.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="w-6 h-6" />}
            title="Chưa có thông báo nào"
            description="Hãy gửi thông báo hoặc đặt lịch buổi học trực tuyến cho lớp học này."
          />
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a._id}
                className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    {a.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">{a.content}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                    <span>Đăng lúc {formatViDateTime(a.createdAt)}</span>
                    {a.meetingUrl && (
                      <a
                        href={a.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                      >
                        Tham gia buổi học <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(a._id)}
                  aria-label="Xóa thông báo"
                  className="p-2 text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10 rounded-xl shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
