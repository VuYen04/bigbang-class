import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
      setTimeout(() => removeToast(id), 4200);
    },
    [removeToast],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm transition-all bg-white dark:bg-[#112022] ${
              t.kind === 'success'
                ? 'border-[#10B981]/45 text-[#0F2422] dark:text-[#ECF7F5]'
                : t.kind === 'error'
                  ? 'border-[#FB7185]/55 text-[#0F2422] dark:text-[#ECF7F5]'
                  : 'border-[#38BDF8]/45 text-[#0F2422] dark:text-[#ECF7F5]'
            }`}
          >
            {t.kind === 'success' && <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />}
            {t.kind === 'error' && <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />}
            {t.kind === 'info' && <Info className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              aria-label="Đóng thông báo"
              className="text-[#4A6662] hover:text-[#0F2422] dark:text-[#8CB0AC] dark:hover:text-[#ECF7F5]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
