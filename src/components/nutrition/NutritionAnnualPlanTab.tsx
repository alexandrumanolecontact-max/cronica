import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  Refrigerator,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react';
import {
  DAY_ORDER,
  buildGeminiRecipePrompt,
  computeCycleBatchPlans,
  getResolvedDayPlan,
  getRotationWeekId,
  getRotationWeekPlan,
  getSeasonForWeek,
  getWeekDateRangeLabel,
} from '../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../lib/nutritionStorage';
import type {
  CycleId,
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
  onChangeLotServings: (weekNum: number, cycle: CycleId, servings: 1 | 2) => void;
  onChangeFastMealServings: (
    weekNum: number,
    dayKey: DayKey,
    slot: MealCategory,
    servings: 1 | 2
  ) => void;
  onOpenBatchCycle: (weekNum: number, cycle: CycleId) => void;
  onOpenShoppingCycle: (weekNum: number, cycle: CycleId) => void;
}

export const NutritionAnnualPlanTab: React.FC<NutritionAnnualPlanTabProps> = ({
  selectedWeek,
  currentWeekNum,
  currentDayKey,
  year,
  prefs,
  onSelectWeek,
  onChangeLotServings,
  onChangeFastMealServings,
  onOpenBatchCycle,
  onOpenShoppingCycle,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const season = useMemo(() => getSeasonForWeek(selectedWeek, year), [selectedWeek, year]);
  const rotationPlan = useMemo(() => getRotationWeekPlan(selectedWeek), [selectedWeek]);
  const dateRange = useMemo(() => getWeekDateRangeLabel(selectedWeek, year), [selectedWeek, year]);
  const [lotA, lotB] = useMemo(
    () => computeCycleBatchPlans(selectedWeek, prefs, season),
    [selectedWeek, prefs, season]
  );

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
              {rotationPlan.nume} · Sezon:{' '}
              <strong className="text-[#355E43]">{season.nume}</strong> ({dateRange})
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

      {/* Week's Exact 2 Batch Lots Overview (Lot A & Lot B) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[lotA, lotB].map((lot) => (
          <div
            key={lot.cycle}
            className={`rounded-2xl border p-3 ${
              lot.isCooked
                ? 'border-[#355E43]/55 bg-[#E5EFE2]'
                : 'border-[#C69A52]/60 bg-[#FBF6EA]'
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#A97A38] px-2 py-0.5 text-[10px] font-extrabold text-white">
                <Flame className="h-3 w-3" /> {lot.lotLabel} · {lot.daysCount} zile
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeLotServings(selectedWeek, lot.cycle, lot.servings === 1 ? 2 : 1)
                }
                className={`rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold ${
                  lot.servings === 2
                    ? 'bg-[#A97A38] text-white'
                    : 'bg-[#EFE7D6] text-[#4E4136]'
                }`}
              >
                {lot.servings} pers ({lot.totalPortions} porții)
              </button>
            </div>
            <div className="mt-1.5 text-xs font-extrabold leading-snug text-[#2C241E]">
              {lot.meal.titlu}
            </div>
            <div className="mt-0.5 text-[10.5px] text-[#5C4E42]">
              Gătit {lot.cookDayLabel} · Prânz {lot.daysLabel}
            </div>
            {lot.isCooked && (
              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#254A31]">
                <Refrigerator className="h-3 w-3" /> Gătit & gata în frigider ✓
              </div>
            )}
            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenShoppingCycle(selectedWeek, lot.cycle)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#355E43]/40 bg-white px-2 py-1 text-[10.5px] font-bold text-[#264E34]"
              >
                <ShoppingBasket className="h-3 w-3" /> Listă
              </button>
              <button
                type="button"
                onClick={() => onOpenBatchCycle(selectedWeek, lot.cycle)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#C69A52]/60 bg-white px-2 py-1 text-[10.5px] font-bold text-[#6E4D1B]"
              >
                <ChefHat className="h-3 w-3" /> Gătit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 7 Fixed Days (Luni -> Duminică, Zero Swap) */}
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
                <div className="flex flex-wrap items-center gap-1.5">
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
                  <span className="rounded-full bg-[#EFE7D6] px-2 py-0.5 text-[9.5px] font-bold text-[#6E4D1B]">
                    Ciclul {dp.sport.ciclu} · {dp.sport.portieLot}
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
                  const isCopied = copiedKey === rowKey;

                  return (
                    <div
                      key={slot.slot}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#E6DAC4] bg-white/85 p-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold text-[#355E43]">
                          <span className="uppercase">{slot.slotLabel}</span>
                          {slot.lotPortionLabel && (
                            <span className="rounded bg-[#F7E8C9] px-1.5 py-0.2 text-[#6E4D1B]">
                              {slot.lotPortionLabel}
                            </span>
                          )}
                          {slot.isLotCooked && (
                            <span className="rounded bg-[#355E43] px-1.5 py-0.2 text-white">
                              În frigider ✓
                            </span>
                          )}
                          {slot.meal.continePudraProteica && (
                            <span className="rounded bg-[#E0EEF4] px-1.5 py-0.2 text-[#1F4B61]">
                              ⚡ Prot.
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs font-bold leading-snug text-[#2C241E]">
                          {slot.meal.titlu}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const next = slot.servings === 1 ? 2 : 1;
                            if (slot.lotCycle) {
                              onChangeLotServings(selectedWeek, slot.lotCycle, next);
                            } else {
                              onChangeFastMealServings(selectedWeek, dp.dayKey, slot.slot, next);
                            }
                          }}
                          className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold tabular-nums transition ${
                            slot.servings === 2
                              ? 'bg-[#A97A38] text-white'
                              : 'bg-[#EFE7D6] text-[#4E4136]'
                          }`}
                          title={
                            slot.lotCycle
                              ? `Comută 1× / 2× pe întreg Lot ${slot.lotCycle}`
                              : 'Comută 1× / 2× porții de gătit'
                          }
                        >
                          {slot.servings}×
                        </button>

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
                      </div>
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
