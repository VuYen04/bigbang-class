import { useEffect, useState } from 'react';
import { BookOpen, FileSpreadsheet, GraduationCap, Shield, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/common/StatCard';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalAdmins: number;
    totalTeachers: number;
    totalStudents: number;
    totalCourses: number;
    publishedCourses: number;
    totalEnrollments: number;
    totalAssignments: number;
    totalSubmissions: number;
    onlineCount: number;
  };
  coursesByCategory: { name: string; courses: number }[];
  userGrowth: { month: string; users: number; enrollments: number }[];
  roleDistribution: { name: string; value: number }[];
}

const PIE_COLORS = ['#0D9488', '#0284C7', '#F59E0B'];

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Tổng quan quản trị">
      {loading || !data ? (
        <div className="h-64 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Tổng số người dùng"
              value={data.stats.totalUsers}
              helper={`${data.stats.totalTeachers} giảng viên · ${data.stats.totalStudents} học viên`}
              icon={<Users className="w-5 h-5" />}
              tone="purple"
            />
            <StatCard
              label="Khóa học"
              value={data.stats.totalCourses}
              helper={`${data.stats.publishedCourses} khóa đã xuất bản`}
              icon={<BookOpen className="w-5 h-5" />}
              tone="blue"
            />
            <StatCard
              label="Lượt ghi danh"
              value={data.stats.totalEnrollments}
              helper={`${data.stats.onlineCount} người đang trực tuyến`}
              icon={<GraduationCap className="w-5 h-5" />}
              tone="green"
            />
            <StatCard
              label="Bài tập &amp; Bài nộp"
              value={`${data.stats.totalAssignments} / ${data.stats.totalSubmissions}`}
              helper={`${data.stats.totalAdmins} tài khoản quản trị`}
              icon={<FileSpreadsheet className="w-5 h-5" />}
              tone="yellow"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <h2 className="font-display text-base font-bold mb-1 text-[#0F2422] dark:text-[#ECF7F5]">
                Tăng trưởng người dùng &amp; ghi danh
              </h2>
              <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC] mb-4">
                Số lượt đăng ký tài khoản và ghi danh khóa học theo tháng
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.userGrowth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#C5DBD7" opacity={0.4} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #D6E5E2',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="enrollments"
                      name="Lượt ghi danh"
                      stroke="#0D9488"
                      fill="#0D9488"
                      fillOpacity={0.2}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="users"
                      name="Người dùng mới"
                      stroke="#0284C7"
                      fill="#0284C7"
                      fillOpacity={0.2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <h2 className="font-display text-base font-bold mb-1 flex items-center gap-2 text-[#0F2422] dark:text-[#ECF7F5]">
                <Shield className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" /> Phân bổ theo vai trò
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.roleDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={4}
                      isAnimationActive={false}
                    >
                      {data.roleDistribution.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 text-xs">
                {data.roleDistribution.map((r, i) => (
                  <span key={r.name} className="font-medium tabular-nums">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-xs mr-1.5"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    {r.name}: {r.value}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
            <h2 className="font-display text-base font-bold mb-4 text-[#0F2422] dark:text-[#ECF7F5]">
              Khóa học theo danh mục
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.coursesByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#C5DBD7" opacity={0.4} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="courses"
                    name="Số khóa học"
                    fill="#10B981"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
