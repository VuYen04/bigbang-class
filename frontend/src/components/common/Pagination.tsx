import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#D6E5E2] dark:border-[#1E3437]">
      <span className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
        Trang {page} / {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Trang trước"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-medium text-[#0F2422] dark:text-[#ECF7F5] hover:bg-[#ECF3F1] dark:hover:bg-[#16292B] disabled:opacity-40 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Trước
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Trang sau"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-medium text-[#0F2422] dark:text-[#ECF7F5] hover:bg-[#ECF3F1] dark:hover:bg-[#16292B] disabled:opacity-40 transition-colors"
        >
          Sau <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
