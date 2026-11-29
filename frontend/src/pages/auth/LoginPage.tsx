import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, GraduationCap, Shield, Sparkles, UserCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { UserRole } from '../../types';

const loginSchema = z.object({
  email: z.string().email('Vui lòng nhập địa chỉ email hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface DemoAccount {
  email: string;
  fullName: string;
  role: UserRole;
  roleLabel: string;
  summary: string;
}

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [demoPasswordHint, setDemoPasswordHint] = useState('');
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/auth/demo-accounts')
      .then((res) => {
        if (res.data?.enabled && Array.isArray(res.data.accounts)) {
          setDemoAccounts(res.data.accounts);
          setDemoPasswordHint(res.data.passwordHint || '');
        }
      })
      .catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const redirectAfterLogin = (role: UserRole) => {
    const from = (location.state as { from?: string } | null)?.from;
    if (from) {
      navigate(from, { replace: true });
      return;
    }
    const target = role === 'admin' ? '/admin' : role === 'teacher' ? '/teacher' : '/student';
    navigate(target, { replace: true });
  };

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const user = await login(values.email, values.password);
      showToast(`Chào mừng trở lại, ${user.fullName}!`, 'success');
      redirectAfterLogin(user.role);
    } catch (err) {
      showToast(getErrorMessage(err, 'Thông tin đăng nhập không chính xác'), 'error');
    }
  };

  const handleQuickDemoLogin = async (email: string) => {
    try {
      setDemoLoadingEmail(email);
      const user = await demoLogin(email);
      showToast(`Đã đăng nhập nhanh với vai trò ${user.fullName}!`, 'success');
      redirectAfterLogin(user.role);
    } catch (err) {
      showToast(getErrorMessage(err, 'Không thể đăng nhập nhanh tài khoản demo'), 'error');
    } finally {
      setDemoLoadingEmail(null);
    }
  };

  const handleFillForm = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    if (demoPasswordHint) {
      setValue('password', demoPasswordHint, { shouldValidate: true });
    }
  };

  const getRoleAccent = (role: UserRole) => {
    if (role === 'admin') {
      return {
        icon: <Shield className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />,
        badge: 'text-[#D97706] dark:text-[#FBBF24] bg-[#F59E0B]/15',
      };
    }
    if (role === 'teacher') {
      return {
        icon: <UserCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />,
        badge: 'text-[#0284C7] dark:text-[#38BDF8] bg-[#0284C7]/15',
      };
    }
    return {
      icon: <GraduationCap className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />,
      badge: 'text-[#0D9488] dark:text-[#2DD4BF] bg-[#0D9488]/15',
    };
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F7F6] dark:bg-[#091314] px-4 py-10">
      <div
        className={`w-full grid grid-cols-1 gap-6 items-stretch ${
          demoAccounts.length > 0 ? 'max-w-5xl lg:grid-cols-12' : 'max-w-md'
        }`}
      >
        {/* Login Form Card */}
        <div
          className={`rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-7 sm:p-9 shadow-sm flex flex-col justify-center ${
            demoAccounts.length > 0 ? 'lg:col-span-5' : ''
          }`}
        >
          <div className="mb-6">
            <BrandLogo to="/" />
            <h1 className="mt-5 font-display text-2xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
              Đăng nhập BIGBANG CLASS
            </h1>
            <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
              Truy cập khóa học, bài tập và cập nhật lớp học trực tuyến.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold mb-1.5">
                Địa chỉ Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="alex.rivera@bigbangclass.edu"
                {...register('email')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu của bạn"
                  {...register('password')}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4A6662] hover:text-[#0F2422] dark:text-[#8CB0AC] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="rounded border-[#C5DBD7] text-[#0D9488] focus:ring-[#0D9488]"
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>
              <Link
                to="/forgot-password"
                className="font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#4A6662] dark:text-[#8CB0AC]">
            Chưa có tài khoản BIGBANG CLASS?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
            >
              Tạo tài khoản Học viên
            </Link>
          </p>
        </div>

        {/* Quick Demo Accounts Panel */}
        {demoAccounts.length > 0 && (
          <div className="lg:col-span-7 rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E4EFEC] dark:border-[#182A2D]">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                    Tài khoản dùng thử nhanh (Demo)
                  </h2>
                  <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC]">
                    Chọn bất kỳ vai trò bên dưới để vào trải nghiệm ngay hoặc điền sẵn biểu mẫu đăng nhập.
                  </p>
                </div>
                {demoPasswordHint && (
                  <div className="px-3 py-1.5 rounded-xl bg-[#ECF3F1] dark:bg-[#16292B] border border-[#D6E5E2] dark:border-[#1E3437] text-[11px] font-mono-num text-[#0F2422] dark:text-[#ECF7F5]">
                    Mật khẩu chung: <span className="font-bold">{demoPasswordHint}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2.5">
                {demoAccounts.map((acc) => {
                  const accent = getRoleAccent(acc.role);
                  const isBusy = demoLoadingEmail === acc.email;
                  return (
                    <div
                      key={acc.email}
                      className="rounded-2xl border border-[#E4EFEC] dark:border-[#182A2D] bg-[#F8FBFA] dark:bg-[#142527] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#0D9488]/60 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accent.badge}`}
                        >
                          {accent.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                              {acc.fullName}
                            </span>
                            <span className="text-[#4A6662] dark:text-[#8CB0AC]">·</span>
                            <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                              {acc.roleLabel}
                            </span>
                          </div>
                          <p className="text-xs font-mono-num text-[#4A6662] dark:text-[#8CB0AC] truncate mt-0.5">
                            {acc.email}
                          </p>
                          <p className="text-[11px] text-[#4A6662] dark:text-[#8CB0AC] mt-0.5 line-clamp-1">
                            {acc.summary}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleFillForm(acc.email)}
                          className="px-3 py-1.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold text-[#0F2422] dark:text-[#ECF7F5] hover:border-[#0D9488] transition-colors"
                        >
                          Điền form
                        </button>
                        <button
                          type="button"
                          disabled={demoLoadingEmail !== null}
                          onClick={() => handleQuickDemoLogin(acc.email)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                          {isBusy ? 'Đang vào...' : 'Vào nhanh'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-4 pt-3 border-t border-[#E4EFEC] dark:border-[#182A2D] text-[11px] text-[#4A6662] dark:text-[#8CB0AC]">
              Mỗi tài khoản demo đều sử dụng dữ liệu khóa học, bài giảng, bài nộp và thông báo thực trong cơ sở dữ liệu thử nghiệm.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
