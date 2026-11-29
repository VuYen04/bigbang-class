const PALETTE = [
  'bg-[#0D9488] text-white',
  'bg-[#0284C7] text-white',
  'bg-[#F97316] text-white',
  'bg-[#10B981] text-white',
  'bg-[#F59E0B] text-[#0F2422]',
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function getColorClass(name: string) {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return PALETTE[sum % PALETTE.length];
}

export function UserAvatar({
  name,
  avatar,
  size = 'md',
  isOnline,
}: {
  name: string;
  avatar?: string;
  size?: 'sm' | 'md' | 'lg';
  isOnline?: boolean;
}) {
  const dim =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-14 h-14 text-base' : 'w-10 h-10 text-sm';

  return (
    <div className="relative inline-flex shrink-0">
      {avatar ? (
        <img
          src={avatar}
          alt={name}
          referrerPolicy="no-referrer"
          className={`${dim} rounded-full object-cover border border-[#D6E5E2] dark:border-[#1E3437]`}
        />
      ) : (
        <div
          className={`${dim} rounded-full flex items-center justify-center font-semibold ${getColorClass(name)}`}
          aria-hidden="true"
        >
          {getInitials(name || 'BB')}
        </div>
      )}
      {typeof isOnline === 'boolean' && (
        <span
          title={isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#112022] ${
            isOnline ? 'bg-[#10B981]' : 'bg-slate-400'
          }`}
        />
      )}
    </div>
  );
}
