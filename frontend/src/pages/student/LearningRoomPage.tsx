import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Megaphone,
  MessageSquare,
  Save,
  Video,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ProgressBar } from '../../components/common/ProgressBar';
import { useSocket } from '../../contexts/SocketContext';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Chapter, Course, Lesson } from '../../types';

interface AnnouncementItem {
  _id: string;
  title: string;
  content: string;
  meetingUrl?: string;
  createdAt: string;
  teacher?: { fullName: string };
}

export function LearningRoomPage() {
  const { courseId } = useParams();
  const { socket } = useSocket();
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [curriculum, setCurriculum] = useState<Chapter[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [progress, setProgress] = useState(0);
  const [activeLessonId, setActiveLessonId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [rightTab, setRightTab] = useState<'info' | 'notes' | 'announcements'>('info');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    api
      .get(`/progress/course/${courseId}`)
      .then((res) => {
        setCourse(res.data.course);
        const chaps: Chapter[] = res.data.curriculum || [];
        setCurriculum(chaps);
        setAnnouncements(res.data.announcements || []);
        setProgress(res.data.enrollment?.progress ?? 0);

        const allLessons = chaps.flatMap((c) => c.lessons || []);
        const firstIncomplete = allLessons.find((l) => !l.isCompleted) || allLessons[0];
        if (firstIncomplete) {
          setActiveLessonId(firstIncomplete._id);
          setNotes(firstIncomplete.notes || '');
        }
      })
      .catch((err) => {
        showToast(getErrorMessage(err, 'Không thể tải phòng học'), 'error');
      })
      .finally(() => setLoading(false));
  }, [courseId, showToast]);

  useEffect(() => {
    if (!socket || !courseId) return;
    socket.emit('course:join', courseId);
    return () => {
      socket.emit('course:leave', courseId);
    };
  }, [socket, courseId]);

  const flatLessons = useMemo(
    () => curriculum.flatMap((c) => c.lessons || []),
    [curriculum],
  );
  const activeIdx = flatLessons.findIndex((l) => l._id === activeLessonId);
  const activeLesson: Lesson | undefined = flatLessons[activeIdx];

  const selectLesson = (lesson: Lesson) => {
    setActiveLessonId(lesson._id);
    setNotes(lesson.notes || '');
  };

  const handleToggleComplete = async () => {
    if (!activeLesson) return;
    const nextState = !activeLesson.isCompleted;
    try {
      const res = await api.post(`/progress/lessons/${activeLesson._id}/complete`, {
        completed: nextState,
      });
      setProgress(res.data.progress);
      setCurriculum((prev) =>
        prev.map((ch) => ({
          ...ch,
          lessons: ch.lessons.map((l) =>
            l._id === activeLesson._id ? { ...l, isCompleted: nextState } : l,
          ),
        })),
      );
      showToast(
        nextState ? 'Đã đánh dấu hoàn thành bài học!' : 'Đã hủy đánh dấu hoàn thành bài học',
        'success',
      );
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSaveNotes = async () => {
    if (!activeLesson) return;
    try {
      setSavingNotes(true);
      await api.patch(`/progress/lessons/${activeLesson._id}/notes`, { notes });
      setCurriculum((prev) =>
        prev.map((ch) => ({
          ...ch,
          lessons: ch.lessons.map((l) =>
            l._id === activeLesson._id ? { ...l, notes } : l,
          ),
        })),
      );
      showToast('Đã lưu ghi chú cá nhân', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <DashboardLayout title={course?.title || 'Phòng học trực tuyến'}>
      {loading ? (
        <div className="h-96 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
      ) : !course ? (
        <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-8 text-center">
          <p className="font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
            Không thể truy cập khóa học này.
          </p>
          <Link to="/courses" className="mt-3 inline-block text-sm text-[#0D9488] dark:text-[#2DD4BF] underline">
            Quay lại danh mục khóa học
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Sidebar: Curriculum */}
          <aside className="xl:col-span-3 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-4 space-y-4">
            <div>
              <Link
                to="/student/courses"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Tất cả khóa học của tôi
              </Link>
              <h2 className="mt-2 font-display text-sm font-bold line-clamp-2 text-[#0F2422] dark:text-[#ECF7F5]">
                {course.title}
              </h2>
              <div className="mt-3">
                <ProgressBar value={progress} color={progress === 100 ? 'green' : 'purple'} />
              </div>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {curriculum.map((ch) => (
                <div key={ch._id} className="space-y-1">
                  <p className="px-2 py-1 text-xs font-bold text-[#4A6662] dark:text-[#8CB0AC]">
                    {ch.title}
                  </p>
                  {ch.lessons.map((lesson) => {
                    const isActive = lesson._id === activeLessonId;
                    return (
                      <button
                        key={lesson._id}
                        type="button"
                        onClick={() => selectLesson(lesson)}
                        className={`w-full flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                          isActive
                            ? 'bg-[#0D9488] text-white'
                            : 'hover:bg-[#ECF3F1] dark:hover:bg-[#16292B] text-[#0F2422] dark:text-[#ECF7F5]'
                        }`}
                      >
                        {lesson.isCompleted ? (
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isActive ? 'text-white' : 'text-[#10B981]'
                            }`}
                          />
                        ) : (
                          <Circle className="w-4 h-4 shrink-0 mt-0.5 opacity-60" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium line-clamp-2">{lesson.title}</p>
                          <p
                            className={`mt-0.5 text-[11px] tabular-nums ${
                              isActive ? 'text-white/80' : 'text-[#4A6662] dark:text-[#8CB0AC]'
                            }`}
                          >
                            {lesson.duration} phút
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </aside>

          {/* Center Stage: Video, Content, Materials & Navigation */}
          <section className="xl:col-span-6 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden">
            {activeLesson ? (
              <>
                {activeLesson.videoUrl ? (
                  <div className="bg-[#091314]">
                    <div className="aspect-video relative">
                      {/\.(mp4|webm|ogg)(\?|$)/i.test(activeLesson.videoUrl) ? (
                        <video
                          src={activeLesson.videoUrl}
                          controls
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <iframe
                          src={activeLesson.videoUrl}
                          title={activeLesson.title}
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          className="w-full h-full border-0"
                          allowFullScreen
                        />
                      )}
                    </div>
                    <div className="px-4 py-2.5 bg-[#0D191B] text-white/90 flex items-center justify-between gap-3 text-xs border-t border-white/10">
                      <span className="flex items-center gap-2 font-medium truncate">
                        <Video className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        <span className="truncate">Video bài giảng · {activeLesson.duration} phút</span>
                      </span>
                      <a
                        href={activeLesson.videoUrl.replace('/embed/', '/watch?v=')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline shrink-0"
                      >
                        Mở ngoài trình duyệt <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="h-44 bg-gradient-to-br from-[#0D9488]/15 to-[#0284C7]/15 flex flex-col items-center justify-center gap-2">
                    <Video className="w-10 h-10 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC]">
                      Bài học lý thuyết &amp; thực hành · {activeLesson.duration} phút
                    </span>
                  </div>
                )}

                <div className="p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                      {activeLesson.title}
                    </h2>
                    {activeLesson.description && (
                      <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                        {activeLesson.description}
                      </p>
                    )}
                  </div>

                  <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-line text-sm leading-relaxed text-[#0F2422] dark:text-[#D9ECE9]">
                    {activeLesson.content || 'Xem kỹ video bài giảng và các tài liệu đính kèm bên dưới.'}
                  </div>

                  {activeLesson.materials && activeLesson.materials.length > 0 && (
                    <div className="pt-4 border-t border-[#E4EFEC] dark:border-[#182A2D]">
                      <h3 className="font-display text-sm font-bold mb-3 text-[#0F2422] dark:text-[#ECF7F5]">
                        Tài liệu bài học
                      </h3>
                      <div className="space-y-2">
                        {activeLesson.materials.map((m, idx) => (
                          <a
                            key={m._id || idx}
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] hover:border-[#0D9488] text-sm transition-colors"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <FileText className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                              <span className="truncate font-medium">{m.name}</span>
                            </span>
                            <ExternalLink className="w-4 h-4 text-[#4A6662] dark:text-[#8CB0AC] shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Bottom Toolbar */}
                  <div className="pt-5 border-t border-[#E4EFEC] dark:border-[#182A2D] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={activeIdx <= 0}
                      onClick={() => selectLesson(flatLessons[activeIdx - 1])}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-sm font-medium disabled:opacity-40 hover:border-[#0D9488] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" /> Bài trước
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleComplete}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        activeLesson.isCompleted
                          ? 'bg-[#10B981] text-white hover:bg-[#059669]'
                          : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {activeLesson.isCompleted ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                    </button>

                    <button
                      type="button"
                      disabled={activeIdx >= flatLessons.length - 1}
                      onClick={() => selectLesson(flatLessons[activeIdx + 1])}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-sm font-medium disabled:opacity-40 hover:border-[#0D9488] transition-colors"
                    >
                      Bài tiếp theo <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Khóa học này chưa có bài học nào được xuất bản.
              </div>
            )}
          </section>

          {/* Right Sidebar: Lesson Info, Personal Notes, Discussion & Announcements */}
          <aside className="xl:col-span-3 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-4 space-y-4">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#ECF3F1] dark:bg-[#16292B]">
              {(['info', 'notes', 'announcements'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRightTab(tab)}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    rightTab === tab
                      ? 'bg-white dark:bg-[#1E3437] text-[#0D9488] dark:text-[#2DD4BF] shadow-xs'
                      : 'text-[#4A6662] dark:text-[#8CB0AC]'
                  }`}
                >
                  {tab === 'info' ? 'Thông tin' : tab === 'notes' ? 'Ghi chú' : 'Thông báo'}
                </button>
              ))}
            </div>

            {rightTab === 'info' && (
              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                    Giảng viên phụ trách
                  </p>
                  <p className="mt-1 font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                    {course.teacher?.fullName}
                  </p>
                </div>
                {course.meetingUrl && (
                  <a
                    href={course.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#0284C7]/15 text-[#0284C7] dark:text-[#38BDF8] text-xs font-semibold hover:bg-[#0284C7]/25 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" /> Tham gia lớp học trực tuyến
                  </a>
                )}
                <Link
                  to={`/student/discussions?courseId=${course._id}`}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] hover:border-[#0D9488] text-xs font-semibold transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" /> Mở thảo luận lớp học
                </Link>
              </div>
            )}

            {rightTab === 'notes' && (
              <div className="space-y-3">
                <label htmlFor="lesson-notes" className="block text-xs font-semibold">
                  Ghi chú cá nhân cho bài học
                </label>
                <textarea
                  id="lesson-notes"
                  rows={8}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ghi lại ý chính hoặc câu hỏi của bạn cho bài học này..."
                  className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
                />
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={savingNotes}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" /> {savingNotes ? 'Đang lưu...' : 'Lưu ghi chú'}
                </button>
              </div>
            )}

            {rightTab === 'announcements' && (
              <div className="space-y-3">
                {announcements.length === 0 ? (
                  <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                    Chưa có thông báo nào từ giảng viên.
                  </p>
                ) : (
                  announcements.map((ann) => (
                    <div
                      key={ann._id}
                      className="rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] p-3 space-y-1.5"
                    >
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                        <Megaphone className="w-3.5 h-3.5" /> {ann.title}
                      </p>
                      <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">{ann.content}</p>
                      {ann.meetingUrl && (
                        <a
                          href={ann.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                        >
                          Liên kết buổi học <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </DashboardLayout>
  );
}
