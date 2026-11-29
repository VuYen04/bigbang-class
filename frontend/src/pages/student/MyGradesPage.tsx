import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { StatCard } from '../../components/common/StatCard';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { Submission } from '../../types';
import { formatViDate, getAssignmentStatusLabel } from '../../utils/i18nLabels';

interface GradeSummary {
  submissions: Submission[];
  overallAverage: number;
  courseAverages: {
    courseId: string;
    courseTitle: string;
    average: number;
    gradedCount: number;
  }[];
}

export function MyGradesPage() {
  const [data, setData] = useState<GradeSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/submissions/my-grades')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Bảng điểm cá nhân">
      {loading || !data ? (
        <div className="h-64 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard
              label="Điểm trung bình tích lũy"
              value={`${data.overallAverage}%`}
              helper="Tính trên toàn bộ bài tập đã chấm"
              icon={<Award className="w-5 h-5" />}
              tone="purple"
            />
            {data.courseAverages.slice(0, 2).map((ca) => (
              <StatCard
                key={ca.courseId}
                label={ca.courseTitle}
                value={`${ca.average}%`}
                helper={`${ca.gradedCount} bài đã chấm điểm`}
                icon={<Award className="w-5 h-5" />}
                tone="green"
              />
            ))}
          </div>

          {data.submissions.length === 0 ? (
            <EmptyState
              icon={<Award className="w-6 h-6" />}
              title="Chưa có bài tập nào được chấm điểm"
              description="Hãy nộp bài tập trong các khóa học đã ghi danh để theo dõi điểm và nhận xét từ giảng viên."
            />
          ) : (
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                    <th className="py-3.5 px-5">Bài tập</th>
                    <th className="py-3.5 px-4">Khóa học</th>
                    <th className="py-3.5 px-4">Trạng thái</th>
                    <th className="py-3.5 px-4 text-right">Điểm</th>
                    <th className="py-3.5 px-4">Ngày chấm</th>
                    <th className="py-3.5 px-5">Nhận xét giảng viên</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                  {data.submissions.map((sub) => {
                    const assign = sub.assignment as {
                      title: string;
                      maxScore: number;
                      course?: { title: string };
                    };
                    return (
                      <tr key={sub._id} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                        <td className="py-3.5 px-5 font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                          {assign.title}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                          {assign.course?.title}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                          {getAssignmentStatusLabel(sub.status)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-bold">
                          {sub.score !== undefined
                            ? `${sub.score}/${assign.maxScore}`
                            : `— / ${assign.maxScore}`}
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums text-[#4A6662] dark:text-[#8CB0AC]">
                          {sub.gradedAt ? formatViDate(sub.gradedAt) : 'Chờ chấm'}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#4A6662] dark:text-[#8CB0AC] max-w-xs">
                          {sub.feedback || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
