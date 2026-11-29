import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, PlayCircle, Users } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { PublicLayout } from '../../layouts/PublicLayout';
import { api, getErrorMessage } from '../../services/api';
import { Chapter, Course } from '../../types';
import { getLevelLabel } from '../../utils/i18nLabels';

export function CourseDetailPage() {
  const { slugOrId } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [curriculum, setCurriculum] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (!slugOrId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/courses/${slugOrId}`)
      .then((res) => {
        if (!active) return;
        setCourse(res.data.course);
        setCurriculum(res.data.curriculum || []);
      })
      .catch(() => {
        if (active) setCourse(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slugOrId]);

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/courses/${slugOrId}` } });
      return;
    }
    if (!course) return;
    try {
      setEnrolling(true);
      await api.post('/enrollments', { courseId: course._id });
      showToast(`Đã ghi danh khóa học "${course.title}"!`, 'success');
      navigate(`/student/learn/${course._id}`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Không thể ghi danh khóa học'), 'error');
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A6662] dark:text-[#8CB0AC] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Danh mục Khóa học
        </Link>

        {loading ? (
          <div className="h-72 rounded-3xl bg-white dark:bg-[#112022] border border-[#D6E5E2] dark:border-[#1E3437] animate-pulse" />
        ) : !course ? (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-10 text-center">
            <h2 className="font-display text-xl font-bold">Không tìm thấy khóa học</h2>
            <p className="mt-2 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
              Khóa học này có thể chưa được xuất bản hoặc đã bị gỡ bỏ.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-8">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                  <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    {course.category?.name}
                  </span>
                  <span>·</span>
                  <span>{getLevelLabel(course.level)}</span>
                  <span>·</span>
                  <span className="tabular-nums">{course.estimatedDuration}</span>
                </div>
                <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#0F2422] dark:text-[#ECF7F5] [text-wrap:balance]">
                  {course.title}
                </h1>
                <p className="mt-4 text-base text-[#4A6662] dark:text-[#8CB0AC] leading-relaxed">
                  {course.description}
                </p>
              </div>

              {course.objectives.length > 0 && (
                <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
                  <h2 className="font-display text-lg font-bold mb-4">Mục tiêu học tập</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {course.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {course.requirements.length > 0 && (
                <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
                  <h2 className="font-display text-lg font-bold mb-3">Yêu cầu đầu vào</h2>
                  <ul className="space-y-2 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                    {course.requirements.map((req, idx) => (
                      <li key={idx}>• {req}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
                <h2 className="font-display text-lg font-bold mb-4">Nội dung Giáo trình</h2>
                {curriculum.length === 0 ? (
                  <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                    Các chương học sẽ sớm được cập nhật.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {curriculum.map((ch) => (
                      <div
                        key={ch._id}
                        className="rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] overflow-hidden"
                      >
                        <div className="px-4 py-3 bg-[#ECF3F1] dark:bg-[#16292B] flex items-center justify-between">
                          <h3 className="font-display text-sm font-bold">{ch.title}</h3>
                          <span className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                            {ch.lessons.length} bài học
                          </span>
                        </div>
                        <ul className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D]">
                          {ch.lessons.map((lesson) => (
                            <li
                              key={lesson._id}
                              className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <PlayCircle className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                                <span className="truncate">{lesson.title}</span>
                              </span>
                              <span className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums shrink-0">
                                {lesson.duration} phút
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Thanh bên ghi danh */}
            <aside className="lg:col-span-4 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden sticky top-24">
              <div className="h-48 bg-[#DFECE9] dark:bg-[#1B3033]">
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen className="w-10 h-10 text-[#0D9488] dark:text-[#2DD4BF]" />
                  </div>
                )}
              </div>

              <div className="p-6 space-y-5">
                {course.isEnrolled ? (
                  <Link
                    to={`/student/learn/${course._id}`}
                    className="block w-full text-center py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-semibold text-sm transition-colors"
                  >
                    Vào Phòng học ngay
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-sm transition-colors disabled:opacity-60"
                  >
                    {enrolling ? 'Đang ghi danh...' : 'Ghi danh ngay'}
                  </button>
                )}

                <div className="space-y-3 pt-2 border-t border-[#E4EFEC] dark:border-[#182A2D] text-sm">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#4A6662] dark:text-[#8CB0AC]">
                      <Users className="w-4 h-4" /> Học viên đã ghi danh
                    </span>
                    <span className="font-mono-num font-semibold">{course.studentCount ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#4A6662] dark:text-[#8CB0AC]">
                      <BookOpen className="w-4 h-4" /> Tổng số bài học
                    </span>
                    <span className="font-mono-num font-semibold">{course.lessonCount ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#4A6662] dark:text-[#8CB0AC]">
                      <Clock className="w-4 h-4" /> Thời lượng dự kiến
                    </span>
                    <span className="font-semibold">{course.estimatedDuration}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E4EFEC] dark:border-[#182A2D]">
                  <p className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC] mb-3">
                    Giảng viên phụ trách
                  </p>
                  <div className="flex items-start gap-3">
                    <UserAvatar
                      name={course.teacher?.fullName || 'Giảng viên'}
                      avatar={course.teacher?.avatar}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{course.teacher?.fullName}</p>
                      <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC] line-clamp-3">
                        {course.teacher?.bio || 'Giảng viên cao cấp tại BIGBANG CLASS.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
