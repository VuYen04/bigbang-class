import { useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ProgressBar } from '../../components/common/ProgressBar';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useSocket } from '../../contexts/SocketContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { Course } from '../../types';
import { formatViDate } from '../../utils/i18nLabels';

interface RosterStudent {
  _id: string;
  progress: number;
  status: string;
  enrolledAt: string;
  submissionCount: number;
  avgGrade: number;
  student: {
    _id: string;
    fullName: string;
    email: string;
    avatar: string;
    lastActiveAt: string;
  };
}

export function TeacherStudentsPage() {
  const { onlineUserIds } = useSocket();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState(searchParams.get('courseId') || '');
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses/teacher/mine').then((res) => {
      const list: Course[] = res.data.courses || [];
      setCourses(list);
      if (!courseId && list.length > 0) setCourseId(list[0]._id);
    });
  }, [courseId]);

  useEffect(() => {
    if (!courseId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get(`/courses/${courseId}/students`)
      .then((res) => setStudents(res.data.students || []))
      .finally(() => setLoading(false));
  }, [courseId]);

  const filtered = students.filter((s) =>
    `${s.student.fullName} ${s.student.email}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <DashboardLayout title="Danh sách học viên">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            aria-label="Lọc theo khóa học"
            className="px-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm min-w-[260px]"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#4A6662] dark:text-[#8CB0AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm tên hoặc email học viên..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white dark:bg-[#112022] animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="Chưa có học viên nào ghi danh"
            description="Học viên đăng ký khóa học này sẽ hiển thị tại đây kèm tiến độ trực tiếp."
          />
        ) : (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#4A6662] dark:text-[#8CB0AC]">
                  <th className="py-3.5 px-5">Học viên</th>
                  <th className="py-3.5 px-4">Tiến độ</th>
                  <th className="py-3.5 px-4 text-right">Bài đã nộp</th>
                  <th className="py-3.5 px-4 text-right">Điểm TB</th>
                  <th className="py-3.5 px-5 text-right">Ngày ghi danh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D] text-sm">
                {filtered.map((row) => (
                  <tr key={row._id} className="hover:bg-[#ECF3F1]/60 dark:hover:bg-[#16292B]">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={row.student.fullName}
                          avatar={row.student.avatar}
                          size="sm"
                          isOnline={onlineUserIds.includes(row.student._id)}
                        />
                        <div>
                          <p className="font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
                            {row.student.fullName}
                          </p>
                          <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                            {row.student.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 w-52">
                      <ProgressBar
                        value={row.progress}
                        color={row.progress === 100 ? 'green' : 'purple'}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">
                      {row.submissionCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold">
                      {row.avgGrade}%
                    </td>
                    <td className="py-3.5 px-5 text-right text-xs tabular-nums text-[#4A6662] dark:text-[#8CB0AC]">
                      {formatViDate(row.enrolledAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
