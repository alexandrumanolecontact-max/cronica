import React, { useEffect } from 'react';
import { Calendar, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import type { ResolvedSeason } from '../types/cronica';

interface TimelapseBarProps {
  open: boolean;
  mode: 'real' | 'demo';
  onModeChange: (m: 'real' | 'demo') => void;
  startDate: string;
  endDate: string;
  dayIndex: number;
  totalDays: number;
  currentDate: string;
  season: ResolvedSeason;
  townHallLevel: number;
  townHallTitle: string;
  population: number;
  constructionsCount: number;
  playing: boolean;
  onTogglePlay: () => void;
  onChangeDayIndex: (idx: number) => void;
  onClose: () => void;
}

const SEASON_LABELS: Record<ResolvedSeason, string> = {
  spring: 'Primăvară',
  summer: 'Vară Alpină',
  autumn: 'Toamnă Arămie',
  winter: 'Iarnă Montană',
};

export const TimelapseBar: React.FC<TimelapseBarProps> = ({
  open,
  mode,
  onModeChange,
  dayIndex,
  totalDays,
  currentDate,
  season,
  townHallLevel,
  townHallTitle,
  population,
  constructionsCount,
  playing,
  onTogglePlay,
  onChangeDayIndex,
  onClose,
}) => {
  // Smooth 10-second automatic playback across the full range
  useEffect(() => {
    if (!open || !playing) return;
    const steps = Math.max(1, totalDays);
    const intervalMs = Math.max(25, Math.floor(10000 / Math.min(steps, 200)));
    const increment = steps > 200 ? Math.ceil(steps / 200) : 1;

    const timer = window.setInterval(() => {
      onChangeDayIndex(dayIndex + increment >= totalDays ? totalDays : dayIndex + increment);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [open, playing, dayIndex, totalDays, onChangeDayIndex]);

  // Auto-pause when reaching the final day
  useEffect(() => {
    if (playing && dayIndex >= totalDays) {
      onTogglePlay();
    }
  }, [playing, dayIndex, totalDays, onTogglePlay]);

  if (!open) return null;

  return (
    <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-16 z-40 flex justify-center px-3 landscape:bottom-3 landscape:pl-16">
      <div className="hud-glass pointer-events-auto w-full max-w-xl rounded-2xl border-[#E5B863]/45 px-4 py-3 text-[#F6ECE0] shadow-2xl">
        {/* Top Row: Title, Mode Switch & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E5B863]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F2CA7A]">
              <Calendar className="h-3 w-3" /> City Timelapse
            </span>
            <span className="font-display text-xs font-bold text-[#FFF5E2] tabular-nums">
              Ziua {dayIndex + 1} · {currentDate}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex rounded-lg bg-black/35 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => onModeChange('real')}
                className={`rounded-md px-2 py-1 transition ${
                  mode === 'real' ? 'bg-[#D8A754] text-[#1E1610]' : 'text-[#CBB89E] hover:text-white'
                }`}
              >
                Real
              </button>
              <button
                type="button"
                onClick={() => onModeChange('demo')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition ${
                  mode === 'demo' ? 'bg-[#D8A754] text-[#1E1610]' : 'text-[#CBB89E] hover:text-white'
                }`}
              >
                <Sparkles className="h-2.5 w-2.5" /> Proiecție 1 An
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
              aria-label="Închide Timelapse"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Snapshot Stats Strip */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#D8C8B0]">
          <span>
            <strong className="text-[#F5D692]">TH {townHallLevel}</strong> · {townHallTitle}
          </span>
          <span>Anotimp: <strong className="text-[#FFF4E0]">{SEASON_LABELS[season]}</strong></span>
          <span className="tabular-nums">
            {population} săteni · {constructionsCount} construcții
          </span>
        </div>

        {/* Play/Reset Controls + Scrubber Slider */}
        <div className="mt-2.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!playing && dayIndex >= totalDays) onChangeDayIndex(0);
              onTogglePlay();
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D8A754] text-[#1E1610] shadow transition hover:bg-[#E7BA6A] active:scale-95"
            aria-label={playing ? 'Pauză Timelapse' : 'Redă Timelapse'}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => onChangeDayIndex(0)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E7D8C2] hover:bg-white/20"
            aria-label="Înapoi la Ziua 1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={0}
            max={Math.max(1, totalDays)}
            value={dayIndex}
            onChange={(e) => onChangeDayIndex(Number(e.target.value))}
            className="h-2 flex-1 cursor-pointer accent-[#E5B863]"
            aria-label="Derulează evoluția orașului"
          />
        </div>
      </div>
    </div>
  );
};
