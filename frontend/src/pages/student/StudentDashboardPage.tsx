import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Play,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../../components/common/EmptyState';
import { ProgressBar } from '../../components/common/ProgressBar';
import { StatCard } from '../../components/common/StatCard';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { Assignment, Enrollment, NotificationItem } from '../../types';
import { formatViDate, formatViDateTime } from '../../utils/i18nLabels';

interface StudentDashboardData {
  stats: {
    totalEnrolled: number;
    inProgressCount: number;
    completedCoursesCount: number;
    completedLessonsCount: number;
    totalProgress: number;
    pendingAssignments: number;
    dueSoonCount: number;
    averageScore: number;
  };
  weeklySeries: { day: string; lessons: number; minutes: number }[];
  courseBreakdown: { courseId: string; title: string; progress: number; completed: number; total: number }[];
  enrollments: Enrollment[];
  upcomingAssignments: Assignment[];
  notifications: NotificationItem[];
  activityLogs: { _id: string; description: string; createdAt: string }[];
}

export function StudentDashboardPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(() => {
    api
      .get('/progress/student-dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (!socket) return;
    const handler = () => fetchDashboard();
    socket.on('progress:updated', handler);
    socket.on('notification:new', handler);
    return () => {
      socket.off('progress:updated', handler);
      socket.off('notification:new', handler);
    };
  }, [socket, fetchDashboard]);

  const primaryCourse = data?.enrollments?.[0];

  return (
    <DashboardLayout title="Bảng điều khiển học viên">
      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Greeting Banner */}
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <UserAvatar name={user?.fullName || 'Học viên'} avatar={user?.avatar} size="lg" />
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                  Chào mừng trở lại, {user?.fullName}
                </h2>
                <p className="mt-1 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                  Bạn có {data.stats.pendingAssignments} bài tập đang chờ ({data.stats.dueSoonCount} sắp đến hạn) và đạt {data.stats.totalProgress}% tiến độ tổng thể.
                </p>
              </div>
            </div>
            <Link
              to="/courses"
              className="px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold whitespace-nowrap self-start md:self-auto transition-colors"
            >
              Khám phá khóa học
            </Link>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Khóa học đã ghi danh"
              value={data.stats.totalEnrolled}
              helper={`${data.stats.inProgressCount} đang học · ${data.stats.completedCoursesCount} hoàn thành`}
              icon={<BookOpen className="w-5 h-5" />}
              tone="purple"
            />
            <StatCard
              label="Bài học đã hoàn thành"
              value={data.stats.completedLessonsCount}
              helper={`Tiến độ trung bình ${data.stats.totalProgress}%`}
              icon={<CheckCircle2 className="w-5 h-5" />}
              tone="green"
            />
            <StatCard
              label="Bài tập cần nộp"
              value={data.stats.pendingAssignments}
              helper={`${data.stats.dueSoonCount} bài hạn trong 5 ngày`}
              icon={<FileSpreadsheet className="w-5 h-5" />}
              tone="yellow"
            />
            <StatCard
              label="Điểm trung bình"
              value={`${data.stats.averageScore}%`}
              helper="Trên các bài đã chấm điểm"
              icon={<Award className="w-5 h-5" />}
              tone="blue"
            />
          </div>

          {/* Continue Learning + Weekly Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                  Tiếp tục học
                </h3>
                {primaryCourse ? (
                  <div className="mt-4 space-y-4">
                    <div className="h-36 rounded-xl overflow-hidden bg-[#DFECE9] dark:bg-[#1B3033]">
                      {primaryCourse.course.thumbnail && (
                        <img
                          src={primaryCourse.course.thumbnail}
                          alt={primaryCourse.course.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-[#0D9488] dark:text-[#2DD4BF] font-semibold">
                        {primaryCourse.course.category?.name}
                      </p>
                      <h4 className="mt-1 font-display text-lg font-bold line-clamp-1 text-[#0F2422] dark:text-[#ECF7F5]">
                        {primaryCourse.course.title}
                      </h4>
                      <div className="mt-3">
                        <ProgressBar value={primaryCourse.progress} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <EmptyState
                      icon={<BookOpen className="w-5 h-5" />}
                      title="Chưa ghi danh khóa học nào"
                      description="Khám phá thư viện khóa học và đăng ký khóa đầu tiên của bạn."
                      action={
                        <Link
                          to="/courses"
                          className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                        >
                          Xem danh mục khóa học
                        </Link>
                      }
                    />
                  </div>
                )}
              </div>

              {primaryCourse && (
                <Link
                  to={`/student/learn/${primaryCourse.course._id}`}
                  className="mt-5 inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors"
                >
                  <Play className="w-4 h-4" /> Vào phòng học ngay
                </Link>
              )}
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    Hoạt động học tập trong tuần
                  </h3>
                  <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                    Số phút học tập hoàn thành trong 7 ngày qua
                  </p>
                </div>
                <TrendingUp className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weeklySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#C5DBD7" opacity={0.4} />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #D6E5E2',
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="minutes"
                      name="Số phút"
                      fill="#0D9488"
                      radius={[8, 8, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Upcoming Assignments + Course Completion + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                  Bài tập sắp đến hạn
                </h3>
                <Link
                  to="/student/assignments"
                  className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
                >
                  Xem tất cả
                </Link>
              </div>
              {data.upcomingAssignments.length === 0 ? (
                <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                  Hiện không có bài tập nào đang chờ nộp.
                </p>
              ) : (
                <ul className="space-y-3">
                  {data.upcomingAssignments.map((a) => (
                    <li
                      key={a._id}
                      className="rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] p-3"
                    >
                      <p className="text-sm font-semibold line-clamp-1 text-[#0F2422] dark:text-[#ECF7F5]">
                        {a.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                        <span className="truncate">{(a.course as { title?: string })?.title}</span>
                        <span className="flex items-center gap-1 tabular-nums shrink-0 text-[#D97706] dark:text-[#FBBF24]">
                          <Clock className="w-3 h-3" />
                          {formatViDate(a.dueDate)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                  Tiến độ từng khóa học
                </h3>
                <Link
                  to="/student/courses"
                  className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
                >
                  Khóa học của tôi
                </Link>
              </div>
              <div className="space-y-4">
                {data.courseBreakdown.map((item) => (
                  <div key={item.courseId}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium truncate pr-2 text-[#0F2422] dark:text-[#ECF7F5]">
                        {item.title}
                      </span>
                      <span className="text-[#4A6662] dark:text-[#8CB0AC] tabular-nums shrink-0">
                        {item.completed}/{item.total} bài
                      </span>
                    </div>
                    <ProgressBar
                      value={item.progress}
                      color={item.progress === 100 ? 'green' : 'purple'}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <h3 className="font-display text-base font-bold mb-4 text-[#0F2422] dark:text-[#ECF7F5]">
                Hoạt động gần đây
              </h3>
              {data.activityLogs.length === 0 ? (
                <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                  Hoàn thành bài học để ghi nhận nhật ký học tập.
                </p>
              ) : (
                <ul className="space-y-3 text-xs">
                  {data.activityLogs.slice(0, 6).map((log) => (
                    <li
                      key={log._id}
                      className="pb-2.5 border-b last:border-b-0 border-[#E4EFEC] dark:border-[#182A2D]"
                    >
                      <p className="text-[#0F2422] dark:text-[#ECF7F5]">{log.description}</p>
                      <p className="mt-0.5 text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                        {formatViDateTime(log.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
