import React from 'react';

export function StatCard({
  label,
  value,
  helper,
  icon,
  tone = 'purple',
}: {
  label: string;
  value: string | number;
  helper?: string;
  icon: React.ReactNode;
  tone?: 'purple' | 'blue' | 'pink' | 'yellow' | 'green';
}) {
  const iconBg =
    tone === 'blue'
      ? 'bg-[#0284C7]/15 text-[#0284C7] dark:text-[#38BDF8]'
      : tone === 'pink'
        ? 'bg-[#E11D48]/15 text-[#E11D48] dark:text-[#FB7185]'
        : tone === 'yellow'
          ? 'bg-[#F59E0B]/20 text-[#D97706] dark:text-[#FBBF24]'
          : tone === 'green'
            ? 'bg-[#10B981]/15 text-[#059669] dark:text-[#34D399]'
            : 'bg-[#0D9488]/15 text-[#0D9488] dark:text-[#2DD4BF]';

  return (
    <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-5 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#4A6662] dark:text-[#8CB0AC] truncate">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F2422] dark:text-[#ECF7F5]">
            {value}
          </p>
          {helper && (
            <p className="mt-1 text-xs text-[#4A6662] dark:text-[#8CB0AC] truncate">{helper}</p>
          )}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
