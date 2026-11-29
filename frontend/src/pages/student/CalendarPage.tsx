import { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api } from '../../services/api';
import { CalendarEvent } from '../../types';

export function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/calendar')
      .then((res) => setEvents(res.data.events || []))
      .finally(() => setLoading(false));
  }, []);

  const shiftDate = (delta: number) => {
    const next = new Date(cursor);
    if (view === 'month') next.setMonth(next.getMonth() + delta);
    else if (view === 'week') next.setDate(next.getDate() + delta * 7);
    else next.setDate(next.getDate() + delta);
    setCursor(next);
  };

  const monthDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const start = new Date(year, month, 1 - startOffset);
    return Array.from({ length: 35 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const eventsOnDay = (day: Date) =>
    events.filter((e) => {
      const ed = new Date(e.date);
      return (
        ed.getFullYear() === day.getFullYear() &&
        ed.getMonth() === day.getMonth() &&
        ed.getDate() === day.getDate()
      );
    });

  return (
    <DashboardLayout title="Lịch học tập">
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Khoảng thời gian trước"
              className="w-9 h-9 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] flex items-center justify-center hover:border-[#0D9488]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display text-base font-bold px-2 capitalize text-[#0F2422] dark:text-[#ECF7F5]">
              {cursor.toLocaleDateString('vi-VN', {
                month: 'long',
                year: 'numeric',
                ...(view === 'day' ? { day: 'numeric' } : {}),
              })}
            </h2>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              aria-label="Khoảng thời gian tiếp theo"
              className="w-9 h-9 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] flex items-center justify-center hover:border-[#0D9488]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date())}
              className="ml-2 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#D6E5E2] dark:border-[#1E3437] hover:border-[#0D9488]"
            >
              Hôm nay
            </button>
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-[#ECF3F1] dark:bg-[#16292B]">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  view === mode
                    ? 'bg-white dark:bg-[#1E3437] text-[#0D9488] dark:text-[#2DD4BF]'
                    : 'text-[#4A6662] dark:text-[#8CB0AC]'
                }`}
              >
                {mode === 'month' ? 'Tháng' : mode === 'week' ? 'Tuần' : 'Ngày'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-96 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
        ) : view === 'day' ? (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 space-y-3">
            <h3 className="font-display text-sm font-bold flex items-center gap-2 text-[#0F2422] dark:text-[#ECF7F5]">
              <CalendarIcon className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              Lịch trình ngày {cursor.toLocaleDateString('vi-VN')}
            </h3>
            {eventsOnDay(cursor).length === 0 ? (
              <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
                Không có sự kiện hay hạn nộp nào trong ngày này.
              </p>
            ) : (
              eventsOnDay(cursor).map((ev) => (
                <Link
                  key={ev.id}
                  to={ev.link.startsWith('http') ? '#' : ev.link}
                  className="block rounded-xl border border-[#E4EFEC] dark:border-[#182A2D] p-4 hover:border-[#0D9488]"
                >
                  <p className="text-sm font-semibold">{ev.title}</p>
                  <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC] mt-1">
                    {ev.courseTitle} ·{' '}
                    {new Date(ev.date).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </Link>
              ))
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-center text-xs font-semibold py-2.5 text-[#4A6662] dark:text-[#8CB0AC]">
              {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-[#E4EFEC] dark:divide-[#182A2D]">
              {(view === 'month' ? monthDays : weekDays).map((day) => {
                const dayEvents = eventsOnDay(day);
                const isToday = day.toDateString() === new Date().toDateString();
                const inMonth = day.getMonth() === cursor.getMonth();
                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[110px] p-2 space-y-1.5 ${
                      view === 'month' && !inMonth ? 'opacity-45' : ''
                    }`}
                  >
                    <span
                      className={`inline-flex w-6 h-6 items-center justify-center rounded-full text-xs font-mono-num font-semibold ${
                        isToday ? 'bg-[#0D9488] text-white' : ''
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className={`px-2 py-1 rounded-lg text-[11px] font-medium truncate ${
                          ev.type === 'assignment_due'
                            ? 'bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24]'
                            : ev.type === 'live_session'
                              ? 'bg-[#0284C7]/20 text-[#0369A1] dark:text-[#38BDF8]'
                              : 'bg-[#0D9488]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                        }`}
                        title={`${ev.title} (${ev.courseTitle})`}
                      >
                        {ev.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
