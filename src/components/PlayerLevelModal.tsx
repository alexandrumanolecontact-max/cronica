import React, { useState } from 'react';
import { Award, ChevronDown, ChevronUp, Sparkles, Star, TrendingUp, X } from 'lucide-react';
import {
  getXpStepForLevel,
  LEVEL_XP_FLOORS,
  TOTAL_XP_FOR_MAX_LEVEL,
  XP_REFERENCE_GUIDE,
  type PlayerLevelStatus,
} from '../engine/playerLevelEngine';

interface PlayerLevelModalProps {
  open: boolean;
  playerLevel: PlayerLevelStatus;
  onClose: () => void;
}

const MILESTONE_LEVELS = [2, 10, 25, 35, 50, 75, 90, 100] as const;

export const PlayerLevelModal: React.FC<PlayerLevelModalProps> = ({ open, playerLevel, onClose }) => {
  const [showXpTable, setShowXpTable] = useState(false);

  if (!open) return null;

  const yearPct = Math.min(100, Math.round((playerLevel.totalXp / Math.max(1, TOTAL_XP_FOR_MAX_LEVEL)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="parchment-surface flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border-2 border-[#C8AE82] shadow-2xl"
        role="dialog"
        aria-label="Nivelul tău și XP"
      >
        {/* Warm Dark Gold Crest Header */}
        <div className="shrink-0 bg-gradient-to-br from-[#2B2017] via-[#34261B] to-[#1F1711] px-4 py-4 text-[#F6ECE0]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-[#F2C464]/70 bg-gradient-to-br from-[#E2B55E] to-[#986824] text-[#1D150E] shadow-lg">
                <span className="text-[8px] font-extrabold uppercase tracking-wider opacity-80">LVL</span>
                <span className="font-display text-2xl font-extrabold leading-none tabular-nums">
                  {playerLevel.level}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F2CA7A]">
                  <Star className="h-3 w-3 fill-current" /> Nivel Personal (1 – 100)
                </div>
                <h2 className="font-display text-lg font-bold text-[#FFF6E6]">{playerLevel.rankTitle}</h2>
                <div className="text-xs font-semibold text-[#D9C7AE] tabular-nums">
                  {playerLevel.totalXp.toLocaleString('ro-RO')} XP total
                  {playerLevel.todayXp > 0 && (
                    <span className="ml-1.5 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-extrabold text-[#DDF3E4]">
                      +{playerLevel.todayXp} azi
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F6ECE0] hover:bg-white/20"
              aria-label="Închide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Current Level Progress Bar */}
          <div className="mt-3.5 rounded-2xl border border-[#E3BC6E]/25 bg-black/30 p-3">
            <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
              <span className="text-[#F5D692]">
                {playerLevel.isMaxLevel
                  ? 'Nivel Maxim Atins (100 / 100) ★'
                  : `Nivel ${playerLevel.level} → Nivel ${playerLevel.level + 1}`}
              </span>
              <span className="text-[#FFF5E2]">
                {playerLevel.isMaxLevel
                  ? 'MAX'
                  : `${playerLevel.xpIntoCurrentLevel.toLocaleString('ro-RO')} / ${playerLevel.xpNeededForNextLevel.toLocaleString('ro-RO')} XP`}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                style={{ width: `${Math.max(3, playerLevel.progressPercent)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#D8A754] via-[#F2CA7A] to-[#82C994] transition-all duration-500"
              />
            </div>
            {!playerLevel.isMaxLevel && (
              <div className="mt-1 flex items-center justify-between text-[10px] text-[#CBBBA4] tabular-nums">
                <span>Mai ai {playerLevel.xpRemainingToNext.toLocaleString('ro-RO')} XP până la Lv {playerLevel.level + 1}</span>
                <span>{playerLevel.progressPercent}%</span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="cronica-scroll flex-1 space-y-3 overflow-y-auto p-4">
          {/* XP Breakdown by Life Domain */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#2C241E]">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-[#355E43]" /> Sursele XP-ului tău
              </span>
              <span className="text-[10px] font-semibold text-[#6B5B4D] tabular-nums">
                Drum spre Lv 100: {yearPct}%
              </span>
            </div>
            <div className="space-y-1.5">
              {playerLevel.breakdown.map((item) => {
                const share = playerLevel.totalXp > 0 ? Math.round((item.xp / playerLevel.totalXp) * 100) : 0;
                return (
                  <div key={item.id}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#3C3026]">{item.label}</span>
                      <span className="font-bold text-[#2C241E] tabular-nums">
                        {item.xp.toLocaleString('ro-RO')} XP
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#E8DEC8]">
                      <div
                        style={{ width: `${Math.max(item.xp > 0 ? 4 : 0, share)}%`, backgroundColor: item.accent }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progressive Curve Ladder (Lv 2 → Lv 100) */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#2C241E]">
              <span className="flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#B57F2E]" /> Curba de Progresie (1 → 100)
              </span>
              <span className="text-[10px] text-[#6B5B4D] tabular-nums">~1 an @ 80–90%</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
              {MILESTONE_LEVELS.map((lv) => {
                const reached = playerLevel.level >= lv;
                const xpFloor = LEVEL_XP_FLOORS[lv];
                const stepCost = lv < 100 ? getXpStepForLevel(lv) : getXpStepForLevel(99);
                return (
                  <div
                    key={lv}
                    className={`rounded-xl border px-1.5 py-1.5 ${
                      reached
                        ? 'border-[#355E43] bg-[#355E43] text-white'
                        : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#3C3026]'
                    }`}
                  >
                    <div className="text-[10.5px] font-extrabold">Lv {lv}</div>
                    <div className="text-[9px] opacity-85">
                      {xpFloor >= 1000 ? `${(xpFloor / 1000).toFixed(1)}k` : xpFloor} XP
                    </div>
                    <div className="text-[8px] opacity-70">
                      {lv < 100 ? `+${stepCost}` : 'MAX'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Constant XP Per Task Reference */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
            <button
              type="button"
              onClick={() => setShowXpTable((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-[#2C241E]"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#B57F2E]" /> Cât XP primești per task (constant)
              </span>
              {showXpTable ? <ChevronUp className="h-4 w-4 text-[#6B5B4D]" /> : <ChevronDown className="h-4 w-4 text-[#6B5B4D]" />}
            </button>

            {showXpTable && (
              <div className="mt-2.5 space-y-1 border-t border-[#EAE0CC] pt-2">
                {XP_REFERENCE_GUIDE.map((row, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#F4EFE3] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="min-w-0 flex-1 font-medium text-[#2C241E]">{row.task}</span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        row.difficulty === 'Greu'
                          ? 'bg-[#F5DDD7] text-[#8E3529]'
                          : row.difficulty === 'Mediu'
                            ? 'bg-[#F6E8CA] text-[#7D5116]'
                            : 'bg-[#DFEDE3] text-[#285236]'
                      }`}
                    >
                      {row.difficulty}
                    </span>
                    <span className="shrink-0 font-extrabold text-[#355E43] tabular-nums">{row.xpLabel}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
