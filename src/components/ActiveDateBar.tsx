import React, { useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, History, RotateCcw } from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { addDaysISO } from '../engine/cityEngine';

const SHORT_DAYS_RO = ['Du', 'Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ'];
const SHORT_MONTHS_RO = [
  'Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun',
  'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatCompactDateRo(iso: string, todayISO: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  const dow = SHORT_DAYS_RO[dt.getUTCDay()];
  const mon = SHORT_MONTHS_RO[(m || 1) - 1] || '';
  const yesterdayISO = addDaysISO(todayISO, -1);

  if (iso === todayISO) return `Astăzi · ${dow}, ${d} ${mon}`;
  if (iso === yesterdayISO) return `Ieri · ${dow}, ${d} ${mon}`;
  const yearSuffix = y !== Number(todayISO.slice(0, 4)) ? ` ${y}` : '';
  return `${dow}, ${d} ${mon}${yearSuffix}`;
}

export const ActiveDateBar: React.FC = () => {
  const { todayISO, activeDate, isEditingPastDate, setActiveDate, resetToToday } = useCronica();
  const dateInputRef = useRef<HTMLInputElement>(null);

  const yesterdayISO = addDaysISO(todayISO, -1);
  const label = formatCompactDateRo(activeDate, todayISO);

  const openNativePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback to focus/click on mobile Safari/WebView
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div
      className={`shrink-0 border-b px-3 py-1.5 transition-colors ${
        isEditingPastDate
          ? 'border-[#D49A3A] bg-[#F8E5BA] text-[#432B0B]'
          : 'border-[#DFD2BA] bg-[#EFE7D6] text-[#3B3026]'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        {/* Left: ← Prev | Clickable Date Picker | Next → */}
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveDate(addDaysISO(activeDate, -1))}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition active:scale-95 ${
              isEditingPastDate
                ? 'border-[#D49A3A]/70 bg-[#FFF7E2] text-[#4A300C] hover:bg-[#F3D89A]'
                : 'border-[#D4C4A6] bg-[#FAF6EC] text-[#3E3228] hover:bg-[#E7DBC5]'
            }`}
            aria-label="Ziua anterioară"
            title="Ziua anterioară"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="relative flex min-w-0 items-center">
            <button
              type="button"
              onClick={openNativePicker}
              className={`flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-left text-[11.5px] font-extrabold transition tabular-nums ${
                isEditingPastDate
                  ? 'bg-[#FFF5DC] text-[#5C3A0B] ring-1 ring-[#D49A3A]/70 hover:bg-[#FFEFCA]'
                  : 'text-[#2C241E] hover:bg-[#E5D8BF]'
              }`}
              title="Apasă ca să alegi orice zi din trecut"
              aria-label={`Ziua selectată: ${label}`}
            >
              {isEditingPastDate ? (
                <History className="h-3.5 w-3.5 shrink-0 text-[#B46E13]" />
              ) : (
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#8A6228]" />
              )}
              <span className="truncate">{label}</span>
            </button>
            <input
              ref={dateInputRef}
              type="date"
              value={activeDate}
              max={todayISO}
              onChange={(e) => {
                if (e.target.value) setActiveDate(e.target.value);
              }}
              aria-label="Alege data din calendar"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              tabIndex={-1}
            />
          </div>

          <button
            type="button"
            onClick={() => setActiveDate(addDaysISO(activeDate, 1))}
            disabled={activeDate >= todayISO}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition active:scale-95 disabled:opacity-35 ${
              isEditingPastDate
                ? 'border-[#D49A3A]/70 bg-[#FFF7E2] text-[#4A300C] hover:bg-[#F3D89A]'
                : 'border-[#D4C4A6] bg-[#FAF6EC] text-[#3E3228] hover:bg-[#E7DBC5]'
            }`}
            aria-label="Ziua următoare"
            title="Ziua următoare"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Quick 1-tap "Ieri" (when on Today) OR unmistakable "Înapoi la Azi" (when editing past) */}
        {isEditingPastDate ? (
          <button
            type="button"
            onClick={resetToToday}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2C241E] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#F6D38A] shadow-sm transition hover:bg-[#3B3027] active:scale-95"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Înapoi la Azi</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveDate(yesterdayISO)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#CFC0A3] bg-[#FAF6EC] px-2.5 py-1 text-[10.5px] font-bold text-[#5C4A36] transition hover:bg-[#E6DAC4] active:scale-95"
            title="Intră rapid pe ziua de ieri ca să completezi ce ai uitat"
          >
            <History className="h-3 w-3 text-[#9B6E2A]" />
            <span>Ieri</span>
          </button>
        )}
      </div>

      {isEditingPastDate && (
        <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-[#7A4E10]">
          <span>Mod editare zi trecută — modificările se salvează pe {activeDate}.</span>
        </div>
      )}
    </div>
  );
};
