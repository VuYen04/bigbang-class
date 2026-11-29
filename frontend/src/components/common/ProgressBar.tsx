export function ProgressBar({
  value,
  color = 'purple',
  showLabel = true,
}: {
  value: number;
  color?: 'purple' | 'blue' | 'green' | 'amber';
  showLabel?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));
  const fill =
    color === 'green'
      ? 'bg-[#10B981]'
      : color === 'blue'
        ? 'bg-[#0284C7] dark:bg-[#38BDF8]'
        : color === 'amber'
          ? 'bg-[#F59E0B]'
          : 'bg-[#0D9488] dark:bg-[#14B8A6]';

  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex-1 h-2 rounded-full bg-[#DFECE9] dark:bg-[#1B3033] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${fill}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span className="font-mono-num text-xs font-semibold text-[#0F2422] dark:text-[#ECF7F5] w-10 text-right">
          {clamped}%
        </span>
      )}
    </div>
  );
}
