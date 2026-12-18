import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  DAY_ORDER,
  buildGeminiRecipePrompt,
  getResolvedDayPlan,
  getRotationWeekId,
  getRotationWeekPlan,
  getSeasonForWeek,
  getSwapCandidates,
  getWeekDateRangeLabel,
} from '../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../lib/nutritionStorage';
import type {
  DayKey,
  MealCategory,
  NutritionPreferencesState,
} from '../../types/nutrition';

interface NutritionAnnualPlanTabProps {
  selectedWeek: number;
  currentWeekNum: number;
  currentDayKey: DayKey;
  year: number;
  prefs: NutritionPreferencesState;
  onSelectWeek: (weekNum: number) => void;
  onChangeMealServings: (
    weekNum: number,
    dayKey: DayKey,
    slot: MealCategory,
    servings: 1 | 2
  ) => void;
  onSwapMeal: (weekNum: number, dayKey: DayKey, slot: MealCategory, newMealId: string) => void;
  onResetSwap: (weekNum: number, dayKey: DayKey, slot: MealCategory) => void;
}

export const NutritionAnnualPlanTab: React.FC<NutritionAnnualPlanTabProps> = ({
  selectedWeek,
  currentWeekNum,
  currentDayKey,
  year,
  prefs,
  onSelectWeek,
  onChangeMealServings,
  onSwapMeal,
  onResetSwap,
}) => {
  const [swappingKey, setSwappingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const season = useMemo(() => getSeasonForWeek(selectedWeek, year), [selectedWeek, year]);
  const rotationPlan = useMemo(() => getRotationWeekPlan(selectedWeek), [selectedWeek]);
  const dateRange = useMemo(() => getWeekDateRangeLabel(selectedWeek, year), [selectedWeek, year]);

  const weekDayPlans = useMemo(
    () => DAY_ORDER.map((dk) => getResolvedDayPlan(selectedWeek, dk, prefs, season)),
    [selectedWeek, prefs, season]
  );

  return (
    <div className="space-y-3">
      {/* Week Selector S1..S52 */}
      <div className="rounded-2xl border border-[#D4C4A6] bg-[#EFE7D6] p-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={selectedWeek <= 1}
            onClick={() => onSelectWeek(Math.max(1, selectedWeek - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C8B89A] bg-white text-[#2C241E] disabled:opacity-40"
            aria-label="Săptămâna anterioară"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="flex items-center justify-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#355E43]" />
              <select
                value={selectedWeek}
                onChange={(e) => onSelectWeek(Number(e.target.value))}
                className="w-full max-w-[235px] truncate rounded-lg border border-[#C8B89A] bg-white px-2 py-1 text-xs font-extrabold text-[#2C241E]"
                aria-label="Alege săptămâna din an"
              >
                {Array.from({ length: 52 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    Săptămâna {w}/52 · Ciclul S{getRotationWeekId(w)} ({getWeekDateRangeLabel(w, year)})
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#5C4E42]">
              {rotationPlan.nume} · Sezon: <strong className="text-[#355E43]">{season.nume}</strong>{' '}
              ({dateRange})
            </div>
          </div>

          <button
            type="button"
            disabled={selectedWeek >= 52}
            onClick={() => onSelectWeek(Math.min(52, selectedWeek + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C8B89A] bg-white text-[#2C241E] disabled:opacity-40"
            aria-label="Săptămâna următoare"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFD2BA] pt-2 text-[10.5px] text-[#524438]">
          <span>
            <Sparkles className="mr-1 inline h-3 w-3 text-[#A97A38]" />
            {season.sfatSezon}
          </span>
          {selectedWeek !== currentWeekNum && (
            <button
              type="button"
              onClick={() => onSelectWeek(currentWeekNum)}
              className="shrink-0 rounded-lg bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-white"
            >
              Săpt. curentă (S{currentWeekNum})
            </button>
          )}
        </div>
      </div>

      {/* Note about automatic Batch & Shopping updates */}
      <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2 text-[11px] text-[#5C4E42]">
        Orice <strong>Swap</strong> sau schimbare <strong>1× / 2×</strong> făcută aici se salvează
        automat și recalculează instant tab-urile <strong>Batch</strong> și <strong>Listă</strong>.
      </div>

      {/* 7 Days Luni -> Duminică */}
      <div className="space-y-2.5">
        {weekDayPlans.map((dp) => {
          const isTodayRow = selectedWeek === currentWeekNum && dp.dayKey === currentDayKey;
          const isForta = dp.sport.tip === 'FORTA';

          return (
            <div
              key={dp.dayKey}
              className={`rounded-2xl border p-3 ${
                isTodayRow
                  ? 'border-[#355E43] bg-[#EDF5EA] ring-1 ring-[#355E43]/30'
                  : 'border-[#D8CAB0] bg-[#FAF6EC]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-sm font-extrabold text-[#2C241E]">
                    {dp.dayLabel}
                  </span>
                  {isTodayRow && (
                    <span className="rounded-full bg-[#355E43] px-2 py-0.5 text-[9.5px] font-bold text-white">
                      AZI
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                      isForta
                        ? 'bg-[#F5E3CE] text-[#8E4B20]'
                        : 'bg-[#DFEEF3] text-[#25526B]'
                    }`}
                  >
                    {dp.sport.tip}
                  </span>
                </div>
                <span className="text-[10.5px] font-bold text-[#5C4E42] tabular-nums">
                  {dp.totalMacros1Pers.kcal} kcal · {dp.totalMacros1Pers.proteina}g P ·{' '}
                  {dp.totalMacros1Pers.grasimiSaturate}g sat
                </span>
              </div>

              <div className="space-y-1.5">
                {dp.slots.map((slot) => {
                  const rowKey = `${selectedWeek}:${dp.dayKey}:${slot.slot}`;
                  const isSwapping = swappingKey === rowKey;
                  const isCopied = copiedKey === rowKey;
                  const candidates = getSwapCandidates(slot.slot, slot.meal);

                  return (
                    <div
                      key={slot.slot}
                      className="rounded-xl border border-[#E6DAC4] bg-white/85 p-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold text-[#355E43]">
                            <span className="uppercase">{slot.slotLabel}</span>
                            {slot.batchLot && (
                              <span className="rounded bg-[#F7E8C9] px-1.5 py-0.2 text-[#6E4D1B]">
                                {slot.batchLot}
                              </span>
                            )}
                            {slot.meal.continePudraProteica && (
                              <span className="rounded bg-[#E0EEF4] px-1.5 py-0.2 text-[#1F4B61]">
                                ⚡ Prot.
                              </span>
                            )}
                            {slot.isSwapped && (
                              <span className="rounded bg-[#EFE7D6] px-1.5 py-0.2 text-[#6E4D1B]">
                                swap
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs font-bold leading-snug text-[#2C241E]">
                            {slot.meal.titlu}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {/* [1×/2×] quick toggle */}
                          <button
                            type="button"
                            onClick={() =>
                              onChangeMealServings(
                                selectedWeek,
                                dp.dayKey,
                                slot.slot,
                                slot.servings === 1 ? 2 : 1
                              )
                            }
                            className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold tabular-nums transition ${
                              slot.servings === 2
                                ? 'bg-[#A97A38] text-white'
                                : 'bg-[#EFE7D6] text-[#4E4136]'
                            }`}
                            title="Comută 1× / 2× porții de gătit"
                          >
                            {slot.servings}×
                          </button>

                          {/* Copy for Gemini */}
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyTextToClipboard(
                                buildGeminiRecipePrompt(slot, season)
                              );
                              if (ok) {
                                setCopiedKey(rowKey);
                                window.setTimeout(() => setCopiedKey(null), 1800);
                              }
                            }}
                            className={`rounded-lg border p-1.5 transition ${
                              isCopied
                                ? 'border-[#355E43] bg-[#355E43] text-white'
                                : 'border-[#DECFA8] bg-[#FAF6EC] text-[#5C4E42] hover:bg-[#EFE7D6]'
                            }`}
                            title="Copiază pt. Gemini"
                            aria-label="Copiază pt. Gemini"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {/* Swap */}
                          <button
                            type="button"
                            onClick={() => setSwappingKey(isSwapping ? null : rowKey)}
                            className={`rounded-lg border p-1.5 transition ${
                              isSwapping
                                ? 'border-[#2C241E] bg-[#2C241E] text-white'
                                : 'border-[#DECFA8] bg-[#FAF6EC] text-[#5C4E42] hover:bg-[#EFE7D6]'
                            }`}
                            title="Schimbă preparatul"
                            aria-label="Schimbă preparatul"
                          >
                            <ArrowLeftRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {isSwapping && (
                        <div className="mt-2 space-y-1 border-t border-[#EBE0CB] pt-2">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#6B5B4D]">
                            <span>Înlocuiește {slot.slotLabel}</span>
                            {slot.isSwapped && (
                              <button
                                type="button"
                                onClick={() => {
                                  onResetSwap(selectedWeek, dp.dayKey, slot.slot);
                                  setSwappingKey(null);
                                }}
                                className="inline-flex items-center gap-0.5 text-[#8E3F1C] underline"
                              >
                                <RotateCcw className="h-2.5 w-2.5" /> Reset
                              </button>
                            )}
                          </div>
                          {candidates.map((cand) => (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => {
                                onSwapMeal(selectedWeek, dp.dayKey, slot.slot, cand.id);
                                setSwappingKey(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] transition ${
                                cand.id === slot.meal.id
                                  ? 'bg-[#E5EFE2] font-bold text-[#254A31]'
                                  : 'bg-[#FAF6EC] text-[#3B3128] hover:bg-[#F4E9D2]'
                              }`}
                            >
                              <span className="truncate pr-2">{cand.titlu}</span>
                              <span className="shrink-0 text-[10px] text-[#6B5B4D] tabular-nums">
                                {cand.macroPer1Persoana.kcal} kcal
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
