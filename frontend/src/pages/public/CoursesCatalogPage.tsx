import { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, SkeletonGrid } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { CourseCard } from '../../components/courses/CourseCard';
import { useAuth } from '../../contexts/AuthContext';
import { PublicLayout } from '../../layouts/PublicLayout';
import { api } from '../../services/api';
import { Category, Course } from '../../types';

export function CoursesCatalogPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [level, setLevel] = useState('');
  const [enrollmentStatus, setEnrollmentStatus] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular'>('newest');
  const [page, setPage] = useState(1);

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories || []));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/courses', {
        params: {
          page,
          limit: 9,
          search: debouncedSearch || undefined,
          category: category || undefined,
          level: level || undefined,
          enrollmentStatus: enrollmentStatus || undefined,
          sort,
        },
      })
      .then((res) => {
        if (!active) return;
        setCourses(res.data.courses || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotal(res.data.pagination?.total || 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, debouncedSearch, category, level, enrollmentStatus, sort]);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setLevel('');
    setEnrollmentStatus('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Danh mục Khóa học
            </h1>
            <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
              {total} khóa học đang mở thuộc {categories.length} chuyên ngành đào tạo
            </p>
          </div>
        </div>

        {/* Thanh tìm kiếm & bộ lọc */}
        <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#4A6662] dark:text-[#8CB0AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm khóa học theo tên hoặc chủ đề..."
              aria-label="Tìm kiếm khóa học"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo danh mục"
            className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo trình độ"
            className="px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
          >
            <option value="">Tất cả trình độ</option>
            <option value="Beginner">Cơ bản</option>
            <option value="Intermediate">Trung cấp</option>
            <option value="Advanced">Nâng cao</option>
          </select>

          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'popular')}
              aria-label="Sắp xếp khóa học"
              className="flex-1 px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
            >
              <option value="newest">Mới nhất</option>
              <option value="popular">Phổ biến nhất</option>
            </select>

            {user && (
              <select
                value={enrollmentStatus}
                onChange={(e) => {
                  setEnrollmentStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Lọc theo trạng thái ghi danh"
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="enrolled">Đã ghi danh</option>
                <option value="not-enrolled">Chưa ghi danh</option>
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <SkeletonGrid count={6} />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="Không tìm thấy khóa học phù hợp"
            description="Hãy thử xóa từ khóa tìm kiếm hoặc chọn danh mục khác."
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold"
              >
                Đặt lại bộ lọc
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
            <div className="mt-8">
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
