import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useToast } from '../../contexts/ToastContext';
import { api, getErrorMessage } from '../../services/api';

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      showToast('Vui lòng nhập địa chỉ email', 'error');
      return;
    }
    try {
      setSubmitting(true);
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      showToast('Đã gửi yêu cầu khôi phục mật khẩu', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F7F6] dark:bg-[#091314] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-8 shadow-sm">
        <BrandLogo to="/" />
        <h1 className="mt-5 font-display text-2xl font-bold">Đặt lại mật khẩu</h1>
        <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">
          Nhập email gắn với tài khoản của bạn để nhận liên kết đặt lại mật khẩu.
        </p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 p-4 text-sm">
            Nếu tồn tại tài khoản khớp với <strong>{email}</strong>, hướng dẫn đặt lại mật khẩu đã
            được gửi.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-semibold mb-1.5">
                Địa chỉ Email
              </label>
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@daihoc.edu.vn"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {submitting ? 'Đang gửi...' : 'Gửi hướng dẫn đặt lại'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-[#4A6662] dark:text-[#8CB0AC]">
          <Link to="/login" className="font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline">
            Quay lại Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
