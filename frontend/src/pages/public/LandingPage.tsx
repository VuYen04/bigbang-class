import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Code2,
  GraduationCap,
  Layers,
  Megaphone,
  Palette,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CourseCard } from '../../components/courses/CourseCard';
import { SkeletonGrid } from '../../components/common/EmptyState';
import { PublicLayout } from '../../layouts/PublicLayout';
import { api } from '../../services/api';
import { Category, Course } from '../../types';

const HERO_IMAGE = '/src/assets/images/hero_bigbang_learning_1795957009826.jpg';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Code2: <Code2 className="w-5 h-5" />,
  Palette: <Palette className="w-5 h-5" />,
  BarChart3: <BarChart3 className="w-5 h-5" />,
  Cloud: <Cloud className="w-5 h-5" />,
  Megaphone: <Megaphone className="w-5 h-5" />,
};

const FAQS = [
  {
    q: 'Làm thế nào để ghi danh khóa học trên BIGBANG CLASS?',
    a: 'Bạn chỉ cần tạo tài khoản Học viên miễn phí, chọn khóa học mong muốn trong danh mục và nhấn Ghi danh ngay để mở Phòng học tương tác.',
  },
  {
    q: 'Giảng viên chấm bài và phản hồi cho sinh viên như thế nào?',
    a: 'Giảng viên xem bài viết hoặc tệp đính kèm trực tiếp trên bảng điều khiển, nhập điểm kèm nhận xét chi tiết và hệ thống gửi thông báo thời gian thực tới sinh viên.',
  },
  {
    q: 'Tôi có thể chuyển đổi giữa giao diện Sáng và Tối không?',
    a: 'Có. Bạn có thể bấm nút chuyển giao diện trên thanh tiêu đề hoặc trong mục Cài đặt. Tùy chọn được lưu đồng bộ cho các lần đăng nhập sau.',
  },
  {
    q: 'Làm sao để có tài khoản Giảng viên trên nền tảng?',
    a: 'Đăng ký công khai tạo tài khoản Học viên theo mặc định. Quản trị viên có thể nâng quyền người dùng hiện có hoặc cấp tài khoản Giảng viên từ trang Quản lý Người dùng.',
  },
];

export function LandingPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/courses', { params: { limit: 6, sort: 'popular' } }),
      api.get('/categories'),
    ])
      .then(([cRes, catRes]) => {
        if (!active) return;
        setCourses(cRes.data.courses || []);
        setTotalCourses(cRes.data.pagination?.total || (cRes.data.courses || []).length);
        setCategories(catRes.data.categories || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalLearners = courses.reduce((sum, c) => sum + (c.studentCount || 0), 0);

  return (
    <PublicLayout>
      {/* Khối Hero */}
      <section className="pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#0D9488] dark:text-[#2DD4BF] tracking-tight">
              BIGBANG CLASS · Nền tảng Học tập Trực tuyến
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#0F2422] dark:text-[#ECF7F5] leading-[1.15] [text-wrap:balance]">
              Học sâu hơn, Bứt phá hơn mỗi ngày!
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#4A6662] dark:text-[#8CB0AC] max-w-xl leading-relaxed">
              Giáo trình chuẩn đại học, bài tập thực hành chuyên sâu, phản hồi tức thì từ giảng viên
              và thảo luận lớp học thời gian thực trong một không gian gọn gàng.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-sm transition-colors"
              >
                Khám phá Khóa học <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[#C5DBD7] dark:border-[#244044] bg-white dark:bg-[#112022] hover:border-[#0D9488] text-[#0F2422] dark:text-[#ECF7F5] font-semibold text-sm transition-colors"
              >
                Bắt đầu học ngay
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden shadow-sm">
              <img
                src={HERO_IMAGE}
                alt="Sinh viên học tập trực tuyến cùng BIGBANG CLASS"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Dải chỉ số nổi bật */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5">
              <p className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC]">Khóa học đang mở</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0D9488] dark:text-[#2DD4BF]">
                {totalCourses || 6}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5">
              <p className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC]">Chuyên ngành đào tạo</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0284C7] dark:text-[#38BDF8]">
                {categories.length || 5}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5">
              <p className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC]">Lượt ghi danh</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#10B981]">
                {totalLearners || 22}+
              </p>
            </div>
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5">
              <p className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC]">Tương tác lớp học</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#F97316] dark:text-[#FB923C]">
                Thời gian thực
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Khóa học nổi bật */}
      <section className="py-14 bg-white dark:bg-[#0D191B] border-y border-[#D6E5E2] dark:border-[#1E3437]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                Khóa học Nổi bật
              </h2>
              <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Lộ trình thực chiến được thiết kế bởi đội ngũ giảng viên và chuyên gia giàu kinh nghiệm.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
            >
              Xem tất cả khóa học <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <SkeletonGrid count={6} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Danh mục đào tạo */}
      <section id="categories" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Khám phá theo Chuyên ngành
            </h2>
            <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
              Chọn lĩnh vực phù hợp từ kỹ thuật phần mềm, thiết kế sản phẩm đến khoa học dữ liệu và tăng trưởng.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/courses?category=${cat._id}`}
                className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5 hover:border-[#0D9488] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#0D9488]/12 text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center">
                    {CATEGORY_ICONS[cat.icon] || <BookOpen className="w-5 h-5" />}
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC] line-clamp-2">
                    {cat.description}
                  </p>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] tabular-nums">
                  {cat.courseCount ?? 0} khóa học
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Điểm nổi bật & Quy trình học */}
      <section id="about" className="py-16 bg-white dark:bg-[#0D191B] border-y border-[#D6E5E2] dark:border-[#1E3437]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Vì sao người học chọn BIGBANG CLASS
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4A6662] dark:text-[#8CB0AC] leading-relaxed">
              Mỗi khóa học kết nối video bài giảng, tài liệu tải về, bài tập chấm điểm chi tiết và
              diễn đàn trao đổi trực tiếp trong một không gian học tập tập trung.
            </p>
            <div className="mt-6 space-y-4">
              {[
                {
                  title: 'Phòng học 3 khung chuyên biệt',
                  desc: 'Theo dõi mục lục chương học, xem bài giảng, ghi chú cá nhân và thảo luận song song.',
                  icon: <Layers className="w-5 h-5 text-[#0D9488] dark:text-[#2DD4BF]" />,
                },
                {
                  title: 'Chấm điểm & Thông báo tức thì',
                  desc: 'Nhận thông báo thời gian thực ngay khi giảng viên giao bài mới, chấm điểm hoặc phản hồi.',
                  icon: <Sparkles className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />,
                },
                {
                  title: 'Không gian riêng cho từng vai trò',
                  desc: 'Bảng điều khiển tối ưu riêng cho Học viên, Giảng viên và Quản trị viên cùng biểu đồ trực quan.',
                  icon: <Users className="w-5 h-5 text-[#F97316] dark:text-[#FB923C]" />,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#F3F7F6] dark:bg-[#112022] p-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#16292B] flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#F3F7F6] dark:bg-[#112022] p-6 sm:p-8">
            <h3 className="font-display text-xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Lộ trình học tập 3 bước
            </h3>
            <div className="mt-6 space-y-5">
              {[
                {
                  step: '01. Chọn lộ trình phù hợp',
                  detail: 'Lọc khóa học theo chuyên ngành, trình độ và đề cương từ giảng viên.',
                },
                {
                  step: '02. Học bài giảng & Ghi chú',
                  detail: 'Hoàn thành từng bài học theo nhịp độ riêng và tự động đồng bộ tiến độ.',
                },
                {
                  step: '03. Nộp bài & Nhận phản hồi',
                  detail: 'Nộp bài tập trực tuyến, nhận điểm kèm nhận xét và theo dõi điểm trung bình.',
                },
              ].map((s) => (
                <div key={s.step} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display text-sm font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                      {s.step}
                    </p>
                    <p className="mt-1 text-sm text-[#4A6662] dark:text-[#8CB0AC]">{s.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-[#D6E5E2] dark:border-[#1E3437] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC]">
                <GraduationCap className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Ghi danh học viên hoàn toàn miễn phí</span>
              </div>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors"
              >
                Tạo tài khoản
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Cảm nhận & Câu hỏi thường gặp */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Chia sẻ từ Sinh viên & Giảng viên
            </h2>
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <p className="text-sm leading-relaxed text-[#0F2422] dark:text-[#ECF7F5]">
                “Việc gom video bài giảng, ghi chú cá nhân và bài tập đã chấm trong cùng một Phòng học
                giúp mình hoàn thành cả 4 học phần sớm hơn kỳ thi cuối kỳ hai tuần.”
              </p>
              <p className="mt-4 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                Nguyễn Gia Bảo · Sinh viên Khoa học Máy tính
              </p>
            </div>
            <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6">
              <p className="text-sm leading-relaxed text-[#0F2422] dark:text-[#ECF7F5]">
                “Chấm hơn 40 bài nộp và gửi thông báo lớp học tức thì chỉ tốn một nửa thời gian so với
                việc quản lý rời rạc bằng bảng tính và email.”
              </p>
              <p className="mt-4 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                TS. Trần Thảo Vy · Giảng viên Kiến trúc Full-Stack
              </p>
            </div>
          </div>

          <div id="faq" className="lg:col-span-6">
            <h2 className="font-display text-2xl font-bold text-[#0F2422] dark:text-[#ECF7F5] mb-4">
              Câu hỏi Thường gặp
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-display text-sm font-semibold text-[#0F2422] dark:text-[#ECF7F5]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#0D9488] dark:text-[#2DD4BF]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
