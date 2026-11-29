import { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, GraduationCap, Users } from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';

interface ReportData {
  range: string;
  newUsersCount: number;
  newEnrollmentsCount: number;
  submissionsCount: number;
  onTimeRate: number;
  popularCourses: {
    courseId: string;
    title: string;
    teacherName: string;
    enrollments: number;
    avgCompletion: number;
  }[];
}

export function AdminReportsPage() {
  const [range, setRange] = useState<'day' | 'month' | 'year'>('month');
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    api.get('/reports', { params: { range } }).then((res) => setData(res.data));
  }, [range]);

  return (
    <DashboardLayout title="Báo cáo &amp; Thống kê">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
            Theo dõi tốc độ tăng trưởng, tỉ lệ hoàn thành khóa học và nộp bài đúng hạn.
          </p>
          <div className="flex gap-1 p-1 rounded-xl bg-white dark:bg-[#112022] border border-[#D6E5E2] dark:border-[#1E3437]">
            {(['day', 'month', 'year'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  range === r
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#4A6662] dark:text-[#8CB0AC]'
                }`}
              >
                {r === 'day' ? '24 giờ qua' : r === 'month' ? '30 ngày qua' : '1 năm qua'}
              </button>
            ))}
          </div>
        </div>

        {data && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Người dùng đăng ký mới"
                value={data.newUsersCount}
                icon={<Users className="w-5 h-5" />}
                tone="purple"
              />
              <StatCard
                label="Lượt ghi danh mới"
                value={data.newEnrollmentsCount}
                icon={<GraduationCap className="w-5 h-5" />}
                tone="blue"
              />
              <StatCard
                label="Tổng bài nộp"
                value={data.submissionsCount}
                icon={<BarChart3 className="w-5 h-5" />}
                tone="yellow"
              />
              <StatCard
                label="Tỉ lệ nộp đúng hạn"
                value={`${data.onTimeRate}%`}
                icon={<CheckCircle2 className="w-5 h-5" />}
                tone="green"
              />
            </div>

            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto">
              <div className="p-5 border-b border-[#D6E5E2] dark:border-[#1E3437]">
                <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                  Top khóa học theo lượt ghi danh &amp; hoàn thành
                </h2>
              </div>
              <table className="w-full text-left border-collapse min-w-[620px]">
                <thead>
                  <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                    <th className="py-3 px-5">Khóa học</th>
                    <th className="py-3 px-4">Giảng viên</th>
                    <th className="py-3 px-4 text-right">Lượt ghi danh</th>
                    <th className="py-3 px-5 text-right">Hoàn thành TB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                  {data.popularCourses.map((c) => (
                    <tr key={c.courseId} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                      <td className="py-3 px-5 font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                        {c.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                        {c.teacherName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">{c.enrollments}</td>
                      <td className="py-3 px-5 text-right font-mono-num font-semibold text-[#059669] dark:text-[#34D399]">
                        {c.avgCompletion}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
