import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardCheck, FileSpreadsheet, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/common/StatCard';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useSocket } from '../../contexts/SocketContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { formatViDateTime } from '../../utils/i18nLabels';

interface TeacherDashboardData {
  stats: {
    totalCourses: number;
    totalStudents: number;
    totalAssignments: number;
    needsGradingCount: number;
    newSubmissionsCount: number;
    overallCompletion: number;
  };
  courseChart: {
    courseId: string;
    name: string;
    students: number;
    completion: number;
    avgScore: number;
  }[];
  pendingGrading: {
    _id: string;
    submittedAt: string;
    status: string;
    student: { _id: string; fullName: string; avatar: string };
    assignment: { _id: string; title: string; maxScore: number };
  }[];
  recentActivity: { _id: string; description: string; createdAt: string }[];
}

export function TeacherDashboardPage() {
  const { socket } = useSocket();
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(() => {
    api
      .get('/progress/teacher-dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('progress:updated', refresh);
    socket.on('notification:new', refresh);
    return () => {
      socket.off('progress:updated', refresh);
      socket.off('notification:new', refresh);
    };
  }, [socket, loadData]);

  return (
    <DashboardLayout title="Bảng điều khiển giảng viên">
      {loading || !data ? (
        <div className="h-64 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Khóa học của tôi"
              value={data.stats.totalCourses}
              icon={<BookOpen className="w-5 h-5" />}
              tone="purple"
            />
            <StatCard
              label="Học viên đã ghi danh"
              value={data.stats.totalStudents}
              icon={<Users className="w-5 h-5" />}
              tone="blue"
            />
            <StatCard
              label="Bài nộp chờ chấm"
              value={data.stats.needsGradingCount}
              helper={`Tổng cộng ${data.stats.totalAssignments} bài tập`}
              icon={<ClipboardCheck className="w-5 h-5" />}
              tone="pink"
            />
            <StatCard
              label="Tỉ lệ hoàn thành TB"
              value={`${data.stats.overallCompletion}%`}
              icon={<CheckCircle2 className="w-5 h-5" />}
              tone="green"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <h2 className="font-display text-base font-bold mb-1 text-[#0F2422] dark:text-[#ECF7F5]">
                Mức độ tham gia &amp; hoàn thành khóa học
              </h2>
              <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC] mb-4">
                Số học viên ghi danh và tỉ lệ hoàn thành trung bình theo từng khóa học
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.courseChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#C5DBD7" opacity={0.4} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #D6E5E2',
                        fontSize: 12,
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="students"
                      name="Học viên"
                      fill="#0D9488"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="completion"
                      name="Hoàn thành (%)"
                      fill="#F59E0B"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    Bài nộp cần chấm
                  </h2>
                  <Link
                    to="/teacher/assignments"
                    className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
                  >
                    Mở sổ chấm điểm
                  </Link>
                </div>

                {data.pendingGrading.length === 0 ? (
                  <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                    Tất cả bài nộp đều đã được chấm điểm!
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {data.pendingGrading.map((sub) => (
                      <li
                        key={sub._id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] p-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar
                            name={sub.student?.fullName || 'Học viên'}
                            avatar={sub.student?.avatar}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate text-[#0F2422] dark:text-[#ECF7F5]">
                              {sub.student?.fullName}
                            </p>
                            <p className="text-[11px] text-[#4A6662] dark:text-[#8CB0AC] truncate">
                              {sub.assignment?.title}
                            </p>
                          </div>
                        </div>
                        <Link
                          to={`/teacher/assignments?assignmentId=${sub.assignment?._id}`}
                          className="px-3 py-1 rounded-lg bg-[#0D9488]/10 text-[#0D9488] dark:text-[#2DD4BF] text-xs font-semibold shrink-0 hover:bg-[#0D9488] hover:text-white transition-colors"
                        >
                          Chấm bài
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-[#E4EFEC] dark:border-[#182A2D] flex gap-2">
                <Link
                  to="/teacher/courses"
                  className="flex-1 text-center py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors"
                >
                  Quản lý khóa học
                </Link>
                <Link
                  to="/teacher/announcements"
                  className="flex-1 text-center py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold hover:border-[#0D9488]"
                >
                  Đăng thông báo
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
            <h2 className="font-display text-base font-bold mb-4 flex items-center gap-2 text-[#0F2422] dark:text-[#ECF7F5]">
              <FileSpreadsheet className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" /> Hoạt động lớp học gần đây
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Hoạt động ghi danh, hoàn thành bài học và chấm điểm sẽ hiển thị tại đây.
              </p>
            ) : (
              <ul className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                {data.recentActivity.map((log) => (
                  <li key={log._id} className="py-2.5 flex items-center justify-between gap-4">
                    <span>{log.description}</span>
                    <span className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums shrink-0">
                      {formatViDateTime(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
