import React, { useMemo, useState } from 'react';
import { CalendarHeart, ChevronDown, ChevronUp, MailOpen, Sparkles, X } from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { computeOnThisDayMemories } from '../engine/chroniclerEngine';
import { CronicaPhoto } from './CronicaPhoto';

interface OnThisDayWidgetProps {
  onOpenCapsules: () => void;
  onOpenTimeMachine: () => void;
}

/**
 * Discreet Google-Photos-style "În ziua asta, acum..." flashback & Wax-Seal unlock alert
 * floating peacefully on the map without cluttering the painterly alpine valley.
 */
export const OnThisDayWidget: React.FC<OnThisDayWidgetProps> = ({
  onOpenCapsules,
  onOpenTimeMachine,
}) => {
  const { state, city, todayISO } = useCronica();
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const readyCapsules = useMemo(
    () => (state.timeCapsules || []).filter((c) => !c.openedAt && c.unlockDate <= todayISO),
    [state.timeCapsules, todayISO]
  );

  const flashbacks = useMemo(
    () => computeOnThisDayMemories(state, todayISO),
    [state, todayISO]
  );

  if (dismissed) return null;
  if (readyCapsules.length === 0 && flashbacks.length === 0) return null;

  const topFlashback = flashbacks[0];

  return (
    <div className="pointer-events-none fixed bottom-[8.2rem] left-2.5 z-30 max-w-[310px] sm:bottom-20 sm:max-w-[340px] landscape:bottom-auto landscape:left-auto landscape:right-3 landscape:top-16">
      <div className="pointer-events-auto space-y-1.5">
        {/* Priority 1: Wax-Sealed Letter Ready to Break Today! */}
        {readyCapsules.length > 0 && (
          <button
            type="button"
            onClick={onOpenCapsules}
            className="flex w-full items-center gap-2.5 rounded-2xl border-2 border-[#E5B863] bg-[#2D1A15]/95 px-3 py-2 text-left text-[#FFF4DE] shadow-[0_8px_24px_rgba(140,45,37,0.45)] transition hover:scale-[1.02]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#9B2C2C] text-[#F9E3AE] shadow-inner">
              <MailOpen className="h-4 w-4 animate-pulse" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#F2CA7A]">
                Sigiliu gata de rupt!
              </div>
              <div className="truncate text-xs font-bold">{readyCapsules[0].title}</div>
            </div>
          </button>
        )}

        {/* Priority 2: Discreet "În ziua asta, acum..." Nostalgic Card */}
        {topFlashback && (
          <div className="overflow-hidden rounded-2xl border border-[#E2C286]/50 bg-[#231B14]/92 text-[#F6ECE0] shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <CalendarHeart className="h-4 w-4 shrink-0 text-[#E5B863]" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#E5B863]">
                    În ziua asta · {topFlashback.horizonLabel}
                  </div>
                  <div className="truncate text-xs font-semibold text-[#FFF4DE]">
                    {topFlashback.memoryTitle ||
                      topFlashback.experienceTitle ||
                      topFlashback.bookTitle ||
                      `TH ${topFlashback.townHallLevelThen} · ${topFlashback.date}`}
                  </div>
                </div>
                {expanded ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#CBB89E]" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#CBB89E]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="rounded-lg p-1 text-[#A89680] hover:bg-white/10 hover:text-white"
                aria-label="Ascunde amintirea"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {expanded && (
              <div className="space-y-2 border-t border-white/10 px-3 pb-3 pt-2.5 text-xs">
                {(topFlashback.photoPath || topFlashback.legacyDataUrl) && (
                  <CronicaPhoto
                    photoPath={topFlashback.photoPath}
                    legacyDataUrl={topFlashback.legacyDataUrl}
                    alt={topFlashback.memoryTitle || topFlashback.date}
                    className="max-h-32 w-full rounded-xl object-cover"
                  />
                )}

                <div className="grid grid-cols-2 gap-1.5 text-[10px] tabular-nums">
                  <div className="rounded-xl bg-white/8 px-2 py-1.5">
                    <div className="text-[#C7B49B]">Orașul atunci → azi</div>
                    <div className="font-bold text-[#F5D692]">
                      TH {topFlashback.townHallLevelThen} → TH {city.townHallLevel}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/8 px-2 py-1.5">
                    <div className="text-[#C7B49B]">Greutate atunci</div>
                    <div className="font-bold text-[#9BE0B3]">
                      {topFlashback.weightKgThen ? `${topFlashback.weightKgThen} kg` : '—'}
                    </div>
                  </div>
                </div>

                {topFlashback.bookTitle && (
                  <div className="text-[11px] text-[#E6D9C5]">
                    📖 Citeai: <strong>{topFlashback.bookTitle}</strong>
                  </div>
                )}
                {topFlashback.experienceTitle && (
                  <div className="text-[11px] text-[#E6D9C5]">
                    🍷 În Tavernă: <strong>{topFlashback.experienceTitle}</strong>
                    {topFlashback.experienceRating ? ` (${topFlashback.experienceRating}★)` : ''}
                  </div>
                )}
                {topFlashback.memoryBody && (
                  <p className="line-clamp-2 italic text-[#D9CBB5]">„{topFlashback.memoryBody}”</p>
                )}

                <button
                  type="button"
                  onClick={onOpenTimeMachine}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#A97A38] py-1.5 text-[11px] font-bold text-white transition hover:bg-[#8F652B]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Deschide în Time Machine ({topFlashback.date})
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
