import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Xóa',
  danger = true,
  onConfirm,
  onCancel,
  loading = false,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              danger
                ? 'bg-[#E11D48]/15 text-[#E11D48] dark:text-[#FB7185]'
                : 'bg-[#0D9488]/15 text-[#0D9488] dark:text-[#2DD4BF]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3
              id="confirm-dialog-title"
              className="font-display text-base font-semibold text-[#0F2422] dark:text-[#ECF7F5]"
            >
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC]">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-[#D6E5E2] dark:border-[#1E3437] text-[#0F2422] dark:text-[#ECF7F5] hover:bg-[#ECF3F1] dark:hover:bg-[#16292B] transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-60 ${
              danger
                ? 'bg-[#E11D48] hover:bg-[#BE123C]'
                : 'bg-[#0D9488] hover:bg-[#0F766E]'
            }`}
          >
            {loading ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
