import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, getErrorMessage } from '../../services/api';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Họ và tên phải có ít nhất 2 ký tự'),
    email: z.string().email('Vui lòng nhập địa chỉ email hợp lệ'),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
    confirmPassword: z.string().min(6, 'Vui lòng xác nhận mật khẩu'),
    requestedRole: z.enum(['student', 'teacher']).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [allowTeacher, setAllowTeacher] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    api
      .get('/auth/public-config')
      .then((res) => setAllowTeacher(Boolean(res.data?.allowTeacherSelfRegister)))
      .catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { requestedRole: 'student' },
  });

  const onSubmit = async (values: RegisterValues) => {
    try {
      const user = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        requestedRole: values.requestedRole,
      });
      showToast('Tạo tài khoản thành công!', 'success');
      navigate(user.role === 'teacher' ? '/teacher' : '/student', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Đăng ký thất bại'), 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F7F6] dark:bg-[#091314] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-7 sm:p-9 shadow-sm">
        <div className="mb-6">
          <BrandLogo to="/" />
          <h1 className="mt-5 font-display text-2xl font-bold text-[#0F2422] dark:text-[#ECF7F5]">
            Tạo tài khoản mới
          </h1>
          <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
            Bắt đầu học tập và theo dõi tiến độ của bạn trên BIGBANG CLASS.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold mb-1.5">
              Họ và tên
            </label>
            <input
              id="reg-name"
              type="text"
              placeholder="Nguyễn Văn An"
              {...register('fullName')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold mb-1.5">
              Địa chỉ Email
            </label>
            <input
              id="reg-email"
              type="email"
              placeholder="ban@daihoc.edu.vn"
              {...register('email')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">{errors.email.message}</p>
            )}
          </div>

          {allowTeacher && (
            <div>
              <label htmlFor="reg-role" className="block text-xs font-semibold mb-1.5">
                Vai trò tài khoản
              </label>
              <select
                id="reg-role"
                {...register('requestedRole')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
              >
                <option value="student">Học viên</option>
                <option value="teacher">Giảng viên</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Tối thiểu 6 ký tự"
                {...register('password')}
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4A6662] dark:text-[#8CB0AC]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold mb-1.5">
              Xác nhận mật khẩu
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              placeholder="Nhập lại mật khẩu"
              {...register('confirmPassword')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản Học viên'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#4A6662] dark:text-[#8CB0AC]">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline">
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
