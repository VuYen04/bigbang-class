import { useEffect, useState } from 'react';
import { BookOpen, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, SkeletonGrid } from '../../components/common/EmptyState';
import { ProgressBar } from '../../components/common/ProgressBar';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { Enrollment } from '../../types';
import { getAccountStatusLabel } from '../../utils/i18nLabels';

export function MyCoursesPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/enrollments/mine')
      .then((res) => setEnrollments(res.data.enrollments || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Khóa học của tôi">
      {loading ? (
        <SkeletonGrid count={4} />
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="Bạn chưa đăng ký khóa học nào"
          description="Hãy khám phá danh mục khóa học và nhấn Đăng ký học ngay để bắt đầu."
          action={
            <Link
              to="/courses"
              className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold"
            >
              Khám phá khóa học
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enr) => (
            <article
              key={enr._id}
              className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden flex flex-col"
            >
              <div className="h-40 bg-[#DFECE9] dark:bg-[#1B3033]">
                {enr.course.thumbnail && (
                  <img
                    src={enr.course.thumbnail}
                    alt={enr.course.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                  <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    {enr.course.category?.name || 'Khóa học'}
                  </span>
                  <span>·</span>
                  <span className="truncate">{enr.course.teacher?.fullName}</span>
                </div>
                <h2 className="mt-2 font-display text-base font-bold line-clamp-2 text-[#0F2422] dark:text-[#ECF7F5]">
                  {enr.course.title}
                </h2>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                    <span>
                      Đã học {enr.completedCount ?? enr.completedLessons.length}/
                      {enr.totalLessons ?? 0} bài học
                    </span>
                    <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                      {getAccountStatusLabel(enr.status)}
                    </span>
                  </div>
                  <ProgressBar
                    value={enr.progress}
                    color={enr.progress === 100 ? 'green' : 'purple'}
                  />
                </div>

                <Link
                  to={`/student/learn/${enr.course._id}`}
                  className="mt-5 inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors"
                >
                  <Play className="w-4 h-4" /> Tiếp tục học
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
