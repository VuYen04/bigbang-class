import React from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#C5DBD7] dark:border-[#244044] bg-white/75 dark:bg-[#112022]/70 py-12 px-6 text-center">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0D9488]/10 text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold text-[#0F2422] dark:text-[#ECF7F5]">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-[#4A6662] dark:text-[#8CB0AC] max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden animate-pulse"
        >
          <div className="h-44 bg-[#DFECE9] dark:bg-[#1B3033]" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-1/3 rounded bg-[#DFECE9] dark:bg-[#1B3033]" />
            <div className="h-5 w-4/5 rounded bg-[#DFECE9] dark:bg-[#1B3033]" />
            <div className="h-3 w-full rounded bg-[#DFECE9] dark:bg-[#1B3033]" />
            <div className="h-9 w-full rounded-xl bg-[#DFECE9] dark:bg-[#1B3033] mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}
