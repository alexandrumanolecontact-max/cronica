import React, { useEffect, useState } from 'react';
import { Moon, Sun, Sunrise, Sunset } from 'lucide-react';

const DAYS_SHORT_RO = ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm'];
const DAYS_FULL_RO = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
const MONTHS_SHORT_RO = [
  'Ian',
  'Feb',
  'Mar',
  'Apr',
  'Mai',
  'Iun',
  'Iul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

interface LiveClockPillProps {
  onClick?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Live local clock & Romanian calendar date pill synced every second.
 * Clicking opens Turnul cu Ceas (Sleep, Routine & Detox).
 */
export const LiveClockPill: React.FC<LiveClockPillProps> = ({
  onClick,
  compact = false,
  className = '',
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = String(now.getHours()).padStart(2, '0');
  const mins = String(now.getMinutes()).padStart(2, '0');
  const h = now.getHours();

  const dayName = compact ? DAYS_SHORT_RO[now.getDay()] : DAYS_FULL_RO[now.getDay()];
  const dateStr = `${dayName}, ${now.getDate()} ${MONTHS_SHORT_RO[now.getMonth()]} ${now.getFullYear()}`;

  const TimeIcon =
    h >= 5 && h < 8
      ? Sunrise
      : h >= 8 && h < 17
        ? Sun
        : h >= 17 && h < 20
          ? Sunset
          : Moon;

  const iconColor =
    h >= 5 && h < 8
      ? 'text-[#F4A97E]'
      : h >= 8 && h < 17
        ? 'text-[#F5CC6E]'
        : h >= 17 && h < 20
          ? 'text-[#F09A55]'
          : 'text-[#B9C8EA]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`hud-glass pointer-events-auto flex items-center gap-2 rounded-2xl px-3 py-2 text-[#FFF5E2] transition hover:bg-[#32271F] active:scale-95 ${className}`}
      title="Ora și data curentă · Apasă pentru Turnul cu Ceas"
      aria-label={`Ora ${hours}:${mins}, ${dateStr}`}
    >
      <TimeIcon className={`h-4 w-4 shrink-0 ${iconColor}`} />
      <div className="flex items-baseline gap-2 whitespace-nowrap leading-none">
        <span className="font-display text-sm font-bold tracking-wider text-[#FFF5E2] tabular-nums">
          {hours}:{mins}
        </span>
        <span className="text-[11px] font-medium text-[#D9C7AE] tabular-nums">{dateStr}</span>
      </div>
    </button>
  );
};
