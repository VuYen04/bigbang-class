import { Link } from 'react-router-dom';

export const BIGBANG_LOGO_URL =
  '/assets/brand/bigbang-class-logo.jpg';

export function BrandLogo({
  to = '/',
  compact = false,
}: {
  to?: string;
  compact?: boolean;
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-lg"
    >
      <span className="w-9 h-9 rounded-xl overflow-hidden bg-black border border-black/10 dark:border-white/15 shrink-0 flex items-center justify-center">
        <img
          src={BIGBANG_LOGO_URL}
          alt="Logo BIGBANG CLASS"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-125"
        />
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-[#0F2422] dark:text-[#ECF7F5]">
          BIGBANG <span className="text-[#0D9488] dark:text-[#2DD4BF]">CLASS</span>
        </span>
      )}
    </Link>
  );
}
