import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Course } from '../../types';
import { getLevelLabel } from '../../utils/i18nLabels';
import { UserAvatar } from '../common/UserAvatar';

export function CourseCard({ course }: { course: Course }) {
  const teacherName = course.teacher?.fullName || 'Giảng viên BIGBANG';
  const categoryName = course.category?.name || 'Tổng hợp';

  return (
    <article className="group rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      <Link to={`/courses/${course.slug}`} className="block relative h-44 bg-[#DFECE9] dark:bg-[#1B3033] overflow-hidden">
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0D9488]/20 via-[#0284C7]/15 to-[#F59E0B]/20 p-4 text-center">
            <BookOpen className="w-8 h-8 text-[#0D9488] dark:text-[#2DD4BF] mb-2" />
            <span className="text-xs font-medium text-[#0F2422] dark:text-[#ECF7F5] line-clamp-1">
              {categoryName}
            </span>
          </div>
        )}
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-xs text-[#4A6662] dark:text-[#8CB0AC] truncate">
          <span className="font-medium text-[#0D9488] dark:text-[#2DD4BF]">{categoryName}</span>
          <span aria-hidden="true">·</span>
          <span>{getLevelLabel(course.level)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{course.lessonCount ?? 0} bài học</span>
        </div>

        <Link
          to={`/courses/${course.slug}`}
          className="mt-2 font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors line-clamp-2"
        >
          {course.title}
        </Link>

        <p className="mt-2 text-sm text-[#4A6662] dark:text-[#8CB0AC] line-clamp-2 flex-1">
          {course.description}
        </p>

        <div className="mt-4 pt-4 border-t border-[#E4EFEC] dark:border-[#182A2D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <UserAvatar name={teacherName} avatar={course.teacher?.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0F2422] dark:text-[#ECF7F5] truncate">
                {teacherName}
              </p>
              <p className="text-[11px] text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                {course.studentCount ?? 0} học viên
              </p>
            </div>
          </div>

          <Link
            to={course.isEnrolled ? `/student/learn/${course._id}` : `/courses/${course.slug}`}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              course.isEnrolled
                ? 'bg-[#10B981]/15 text-[#059669] dark:text-[#34D399] hover:bg-[#10B981]/25'
                : 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
            }`}
          >
            {course.isEnrolled ? 'Học tiếp' : 'Xem chi tiết'}
          </Link>
        </div>
      </div>
    </article>
  );
}
