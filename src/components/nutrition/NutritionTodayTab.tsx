import React, { useMemo } from 'react';
import {
  BellRing,
  Check,
  ChefHat,
  Droplets,
  Dumbbell,
  Footprints,
  Leaf,
  Pill,
  ShoppingBasket,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  DAILY_GREGER_CHECKLIST,
  STRENGTH_BOOST_INFO,
  SUPPLEMENTS_PROTOCOL,
} from '../../engine/nutritionEngine';
import type {
  CycleId,
  MealCategory,
  NutritionPreferencesState,
  PrepBannerInfo,
  ResolvedDayPlan,
} from '../../types/nutrition';
import { MealCard } from './MealCard';

interface NutritionTodayTabProps {
  activeDate: string;
  isEditingPastDate: boolean;
  dayPlan: ResolvedDayPlan;
  prepBanner: PrepBannerInfo | null;
  mealsCompleted: string[];
  gregerItems: string[];
  waterMl: number;
  prefs: NutritionPreferencesState;
  onOpenShoppingCycle: (weekNum: number, cycle: CycleId) => void;
  onOpenBatchCycle: (weekNum: number, cycle: CycleId) => void;
  onToggleMealCompleted: (completionKey: string) => void;
  onChangeSlotServings: (slot: MealCategory, lotCycle: CycleId | null, servings: 1 | 2) => void;
  onToggleSupplement: (suppId: 'proteina' | 'creatina') => void;
  onToggleStrengthBoost: () => void;
  onAddWater: (deltaMl: number) => void;
  onSetWaterMl: (ml: number) => void;
  onToggleGregerItem: (itemId: string) => void;
}

export const NutritionTodayTab: React.FC<NutritionTodayTabProps> = ({
  activeDate,
  isEditingPastDate,
  dayPlan,
  prepBanner,
  mealsCompleted,
  gregerItems,
  waterMl,
  prefs,
  onOpenShoppingCycle,
  onOpenBatchCycle,
  onToggleMealCompleted,
  onChangeSlotServings,
  onToggleSupplement,
  onToggleStrengthBoost,
  onAddWater,
  onSetWaterMl,
  onToggleGregerItem,
}) => {
  const isForta = dayPlan.sport.tip === 'FORTA';
  const boostChecked = Boolean(prefs.strengthBoostCheckedByDate[activeDate]);
  const suppState = prefs.supplementsCheckedByDate[activeDate] || {};

  // Strictly 1-person consumed macros (all 6 values!) computed from checked meals (+ optional Forta boost)
  const eatenMacros = useMemo(() => {
    const base = dayPlan.slots.reduce(
      (acc, slot) => {
        if (!mealsCompleted.includes(slot.completionKey)) return acc;
        return {
          kcal: acc.kcal + slot.meal.macroPer1Persoana.kcal,
          proteina: acc.proteina + slot.meal.macroPer1Persoana.proteina,
          carbohidrati: acc.carbohidrati + slot.meal.macroPer1Persoana.carbohidrati,
          grasimiTotale:
            Math.round((acc.grasimiTotale + slot.meal.macroPer1Persoana.grasimiTotale) * 10) / 10,
          grasimiSaturate:
            Math.round((acc.grasimiSaturate + slot.meal.macroPer1Persoana.grasimiSaturate) * 10) /
            10,
          fibre: Math.round((acc.fibre + slot.meal.macroPer1Persoana.fibre) * 10) / 10,
        };
      },
      {
        kcal: 0,
        proteina: 0,
        carbohidrati: 0,
        grasimiTotale: 0,
        grasimiSaturate: 0,
        fibre: 0,
      }
    );
    if (isForta && boostChecked) {
      base.kcal += 160;
      base.proteina += 3;
      base.carbohidrati += 30;
      base.grasimiTotale = Math.round((base.grasimiTotale + 3.5) * 10) / 10;
      base.grasimiSaturate = Math.round((base.grasimiSaturate + 0.6) * 10) / 10;
      base.fibre = Math.round((base.fibre + 3.0) * 10) / 10;
    }
    return base;
  }, [dayPlan.slots, mealsCompleted, isForta, boostChecked]);

  const eatenCount = dayPlan.slots.filter((s) => mealsCompleted.includes(s.completionKey)).length;

  const currentMealSlotIdx = useMemo(() => {
    const h = new Date().getHours();
    if (h < 11) return 0;
    if (h < 15) return 1;
    if (h < 18) return 2;
    return 3;
  }, []);

  // Targets (strictly 1 person)
  const kcalTarget = dayPlan.sport.tintaKcal;
  const kcalRangeLabel = isForta ? '2.050–2.150' : '1.850–1.950';
  const proteinTarget = 152;
  const satLimit = dayPlan.sport.limitaSaturate;

  const kcalPct = Math.min(100, Math.round((eatenMacros.kcal / kcalTarget) * 100));
  const proteinPct = Math.min(100, Math.round((eatenMacros.proteina / proteinTarget) * 100));
  const satPct = Math.min(100, Math.round((eatenMacros.grasimiSaturate / satLimit) * 100));
  const satOver = eatenMacros.grasimiSaturate > satLimit;

  // Hydration: 2.0 L ideal target + emerald bonus badge
  const waterPct = Math.min(100, Math.round((waterMl / 2000) * 100));
  const waterBonusMl = Math.max(0, waterMl - 2000);
  const hydrationHint = useMemo(() => {
    const rem = Math.max(0, 2000 - waterMl);
    if (rem === 0) {
      return waterBonusMl > 0
        ? `Țintă atinsă · +${(waterBonusMl / 1000).toFixed(2)} L bonus ✓`
        : 'Țintă 2 L atinsă ✓';
    }
    if (isEditingPastDate) return `Completare ${activeDate}`;
    const now = new Date();
    const minLeft = Math.max(30, (20 - now.getHours()) * 60 - now.getMinutes());
    const glasses = Math.ceil(rem / 250);
    const everyMin = Math.max(15, Math.min(90, Math.round(minLeft / glasses)));
    return `~1 pahar la ${everyMin} min`;
  }, [waterMl, waterBonusMl, isEditingPastDate, activeDate]);

  const proteinSupp = SUPPLEMENTS_PROTOCOL.find((s) => s.id === 'proteina')!;
  const creatineSupp = SUPPLEMENTS_PROTOCOL.find((s) => s.id === 'creatina')!;

  const proteinLocationNote = useMemo(() => {
    if (dayPlan.proteinMealSlots.length === 1) {
      const s = dayPlan.proteinMealSlots[0];
      return `Deja inclusă azi în: ${s.slotLabel} (${s.meal.titlu}) — nu o dubla separat.`;
    }
    return proteinSupp.timingForta;
  }, [dayPlan.proteinMealSlots, proteinSupp.timingForta]);

  const gregerDoneCount = DAILY_GREGER_CHECKLIST.filter((item) =>
    item.id === 'apa' ? waterMl >= 2000 || gregerItems.includes('apa') : gregerItems.includes(item.id)
  ).length;

  return (
    <div className="space-y-3.5">
      {/* D-1 PREPARATION BANNER (Saturday evening & Sunday -> Cycle A; Tuesday evening & Wednesday -> Cycle B) */}
      {prepBanner && (
        <div className="rounded-2xl border-2 border-[#355E43] bg-gradient-to-br from-[#274632] to-[#355E43] p-3.5 text-[#F6F1E5] shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <BellRing className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F1C96E]" />
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#C6E4CE]">
                  Reminder cu 1 zi înainte · Zero Risipă
                </div>
                <h3 className="mt-0.5 font-display text-[14px] font-extrabold text-white">
                  {prepBanner.title}
                </h3>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[#E2EFE5]">
                  {prepBanner.subtitle}
                </p>
              </div>
            </div>
            {prepBanner.isCooked && (
              <span className="shrink-0 rounded-full bg-[#4F9A69] px-2 py-0.5 text-[10px] font-bold text-white">
                Lot gătit ✓
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onOpenShoppingCycle(prepBanner.targetWeekNum, prepBanner.targetCycle)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F3E7CC] px-3 py-2 text-[11.5px] font-extrabold text-[#2C241E] transition hover:bg-white active:scale-[0.98]"
            >
              <ShoppingBasket className="h-3.5 w-3.5 text-[#355E43]" />
              {prepBanner.shopButtonLabel}
            </button>
            <button
              type="button"
              onClick={() => onOpenBatchCycle(prepBanner.targetWeekNum, prepBanner.targetCycle)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#72A784] bg-[#213B2A]/60 px-3 py-2 text-[11.5px] font-extrabold text-white transition hover:bg-[#1A3022] active:scale-[0.98]"
            >
              <ChefHat className="h-3.5 w-3.5 text-[#F1C96E]" />
              {prepBanner.cookButtonLabel}
            </button>
          </div>
        </div>
      )}

      {/* Header Summary Card: Date, Week X/52, Cycle, Season, Sport Day Type & 1-Person Macros */}
      <div className="rounded-2xl border border-[#D4C4A6] bg-gradient-to-br from-[#F7F1E2] to-[#ECE2CD] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold text-[#6B5B4D]">
              Săptămâna <strong className="text-[#2C241E]">{dayPlan.weekNum}/52</strong> • Ciclul{' '}
              <strong className="text-[#355E43]">S{dayPlan.rotationWeekId}</strong> • Sezon:{' '}
              <strong className="text-[#2C241E]">{dayPlan.season.nume}</strong>
            </div>
            <h3 className="mt-0.5 font-display text-[15px] font-extrabold text-[#2C241E]">
              {dayPlan.dayLabel}, {activeDate}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold ${
              isForta ? 'bg-[#8E4B20] text-[#FFF8EE]' : 'bg-[#2E627C] text-[#F1F8FB]'
            }`}
          >
            {isForta ? <Dumbbell className="h-3.5 w-3.5" /> : <Footprints className="h-3.5 w-3.5" />}
            {isForta ? 'ZI DE FORȚĂ' : dayPlan.sport.tip === 'CARDIO' ? 'ZI CARDIO' : 'ZI PAUZĂ'}
          </span>
        </div>

        <div className="mt-1.5 text-[11.5px] font-medium text-[#524438]">
          {dayPlan.sport.eticheta} ·{' '}
          <span className="font-bold text-[#355E43]">
            Țintă 1 pers.: {kcalRangeLabel} kcal · 145–160g P · max {satLimit}g sat.
          </span>
        </div>

        {/* 1-Person Live Macro Progress Bars (STRICTLY 1 PERSON!) */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#DDD0B6] bg-[#FAF6EC]/90 p-2.5">
          <div>
            <div className="flex items-baseline justify-between text-[10.5px] font-bold">
              <span className="text-[#5C4E42]">Calorii</span>
              <span className="text-[#2C241E] tabular-nums">
                {eatenMacros.kcal}/{kcalTarget}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E6DAC4]">
              <div
                style={{ width: `${kcalPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#C68B34] to-[#9E6B20] transition-all duration-300"
              />
            </div>
            <div className="mt-1 text-[9.5px] text-[#756555] tabular-nums">
              Plan: {dayPlan.totalMacros1Pers.kcal} kcal
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-[10.5px] font-bold">
              <span className="text-[#5C4E42]">Proteină</span>
              <span className="text-[#264E34] tabular-nums">
                {eatenMacros.proteina}/{proteinTarget}g
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#D8E5D9]">
              <div
                style={{ width: `${proteinPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#3B7D54] to-[#285A3B] transition-all duration-300"
              />
            </div>
            <div className="mt-1 text-[9.5px] text-[#5B7061] tabular-nums">
              Plan: {dayPlan.totalMacros1Pers.proteina}g P
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-[10.5px] font-bold">
              <span className="text-[#5C4E42]">Gr. sat.</span>
              <span
                className={`tabular-nums ${satOver ? 'text-[#B23A22]' : 'text-[#7D4B28]'}`}
              >
                {eatenMacros.grasimiSaturate}/{satLimit}g
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#EDDCD1]">
              <div
                style={{ width: `${satPct}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  satOver ? 'bg-[#B23A22]' : 'bg-gradient-to-r from-[#C97C4B] to-[#9E522B]'
                }`}
              />
            </div>
            <div className="mt-1 text-[9.5px] text-[#7D5E4C] tabular-nums">
              Plan: {dayPlan.totalMacros1Pers.grasimiSaturate}g
            </div>
          </div>
        </div>

        {/* Secondary 1-Person Macros Strip: Carbs · Total Fat · Fiber (auto-saved for Statistics!) */}
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold tabular-nums">
          <div className="rounded-lg bg-[#FAF6EC]/80 px-2 py-1 text-[#5C4E42]">
            Carbs:{' '}
            <strong className="text-[#2C241E]">
              {eatenMacros.carbohidrati}/{dayPlan.totalMacros1Pers.carbohidrati}g
            </strong>
          </div>
          <div className="rounded-lg bg-[#FAF6EC]/80 px-2 py-1 text-[#5C4E42]">
            Grăsimi:{' '}
            <strong className="text-[#2C241E]">
              {eatenMacros.grasimiTotale}/{dayPlan.totalMacros1Pers.grasimiTotale}g
            </strong>
          </div>
          <div className="rounded-lg bg-[#FAF6EC]/80 px-2 py-1 text-[#2E543B]">
            Fibre:{' '}
            <strong className="text-[#244A31]">
              {eatenMacros.fibre}/{dayPlan.totalMacros1Pers.fibre}g
            </strong>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[10.5px] font-semibold text-[#5C4E42]">
          <span>
            Mese bifate: <strong className="text-[#2C241E]">{eatenCount}/4</strong>
            {eatenCount >= 3 && (
              <span className="ml-1.5 text-[#2E6340]">✓ Meniu bifat în Citadelă</span>
            )}
          </span>
          <span className="text-[10px] text-[#756555]">Macro = strict 1 pers.</span>
        </div>
      </div>

      {/* Optional Strength Day Boost Card (ONLY on FORTA days) */}
      {isForta && (
        <div
          className={`rounded-2xl border p-3 transition ${
            boostChecked
              ? 'border-[#355E43]/55 bg-[#E5EFE2]'
              : 'border-[#D4A762]/70 bg-[#FDF5E3]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#A96B1B]" />
              <div>
                <div className="text-xs font-extrabold text-[#5E3A0E]">
                  {STRENGTH_BOOST_INFO.titlu}
                </div>
                <ul className="mt-1 space-y-0.5 text-[11px] text-[#5C472B]">
                  {STRENGTH_BOOST_INFO.optiuni.map((opt, idx) => (
                    <li key={idx}>• {opt}</li>
                  ))}
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleStrengthBoost}
              className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold transition ${
                boostChecked
                  ? 'border-[#355E43] bg-[#355E43] text-white'
                  : 'border-[#C69A52] bg-white text-[#6E4D1B] hover:bg-[#F7E8C9]'
              }`}
            >
              {boostChecked ? 'Luat ✓' : '+160 kcal'}
            </button>
          </div>
        </div>
      )}

      {/* Supplements Card (Daily 7/7 — ALWAYS strictly 1 person) */}
      <div className="rounded-2xl border border-[#C6D5DB] bg-gradient-to-br from-[#F1F7F9] to-[#E6F0EC] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1F4B61]">
            <Pill className="h-3.5 w-3.5" /> Suplimente Zilnice (7/7 · strict 1 pers.)
          </h4>
          <span className="rounded-full bg-[#2E627C]/15 px-2 py-0.5 text-[10px] font-bold text-[#1F4B61]">
            {(suppState.proteina ? 1 : 0) + (suppState.creatina ? 1 : 0)}/2 azi
          </span>
        </div>

        <div className="mt-2.5 space-y-2">
          <button
            type="button"
            onClick={() => onToggleSupplement('proteina')}
            className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
              suppState.proteina
                ? 'border-[#355E43]/55 bg-[#E3F0E4]'
                : 'border-[#C9DAE0] bg-white/85 hover:bg-white'
            }`}
          >
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                suppState.proteina
                  ? 'border-[#355E43] bg-[#355E43] text-white'
                  : 'border-[#9FB6BF] bg-white'
              }`}
            >
              {suppState.proteina && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#1F3A47]">{proteinSupp.nume}</span>
                <span className="text-[10px] font-bold text-[#2E627C]">22g proteină</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#395561]">
                {proteinLocationNote}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onToggleSupplement('creatina')}
            className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
              suppState.creatina
                ? 'border-[#355E43]/55 bg-[#E3F0E4]'
                : 'border-[#C9DAE0] bg-white/85 hover:bg-white'
            }`}
          >
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                suppState.creatina
                  ? 'border-[#355E43] bg-[#355E43] text-white'
                  : 'border-[#9FB6BF] bg-white'
              }`}
            >
              {suppState.creatina && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-[#1F3A47]">{creatineSupp.nume}</span>
                <span className="text-[10px] font-bold text-[#2E627C]">~2,4 g zilnic</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#395561]">
                <strong className="text-[#1F4B61]">
                  {isForta ? 'Zi de Forță:' : 'Zi Cardio/Pauză:'}
                </strong>{' '}
                {isForta ? creatineSupp.timingForta : creatineSupp.timingCardioPauza}
              </p>
              {creatineSupp.nota && (
                <p className="mt-1 text-[10px] italic text-[#5A727D]">{creatineSupp.nota}</p>
              )}
            </div>
          </button>
        </div>
      </div>

      {/* The 4 FIXED Daily Meals (Zero Decisions!) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#2C241E]">
            Meniul Fix de Azi · Ciclul {dayPlan.sport.ciclu}
          </h4>
          <span className="text-[10.5px] font-semibold text-[#6B5B4D]">
            Zero decizii — bifezi când mănânci
          </span>
        </div>

        {dayPlan.slots.map((slot, idx) => {
          const isChecked = mealsCompleted.includes(slot.completionKey);
          const isNextNow = !isEditingPastDate && !isChecked && idx === currentMealSlotIdx;
          return (
            <MealCard
              key={slot.slot}
              slot={slot}
              season={dayPlan.season}
              checked={isChecked}
              isNextNow={isNextNow}
              onToggleEaten={() => onToggleMealCompleted(slot.completionKey)}
              onChangeServings={(n) => onChangeSlotServings(slot.slot, slot.lotCycle, n)}
            />
          );
        })}
      </div>

      {/* Hydration (2.0 L ideal target + emerald bonus badge) */}
      <div className="rounded-2xl border border-[#C6D5DB] bg-gradient-to-br from-[#EDF5F7] to-[#E3EFEA] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Droplets className="h-4 w-4 shrink-0 text-[#3A6F8F]" />
            <span className="shrink-0 whitespace-nowrap text-xs font-extrabold text-[#1F3A47] tabular-nums">
              {(waterMl / 1000).toFixed(2)} / 2.0 L
            </span>
            <span className="truncate text-[10.5px] font-medium text-[#456370]">
              · {hydrationHint}
            </span>
          </div>
          <span
            className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
              waterBonusMl > 0
                ? 'bg-[#355E43] text-[#EEF7F0]'
                : waterPct >= 100
                  ? 'bg-[#355E43]/20 text-[#264E34]'
                  : 'bg-[#3A6F8F]/15 text-[#25526B]'
            }`}
          >
            {waterBonusMl > 0 ? `+${(waterBonusMl / 1000).toFixed(2)}L bonus` : `${waterPct}%`}
          </span>
        </div>

        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#CCE0E6]">
          <div
            style={{ width: `${waterPct}%` }}
            className={`h-full rounded-full transition-all duration-300 ${
              waterPct >= 100
                ? 'bg-gradient-to-r from-[#3A8F66] to-[#2B6E4C]'
                : 'bg-gradient-to-r from-[#4A89AA] to-[#2F6A87]'
            }`}
          />
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          {[250, 500].map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => onAddWater(ml)}
              className="flex-1 rounded-xl bg-[#2E627C] py-1.5 text-[11px] font-bold text-white transition hover:bg-[#234E63] active:scale-95"
            >
              +{ml} ml
            </button>
          ))}
          {waterMl < 2000 && (
            <button
              type="button"
              onClick={() => onSetWaterMl(2000)}
              className="flex-1 rounded-xl border border-[#3A6F8F]/45 bg-[#DDF0F6] py-1.5 text-[11px] font-extrabold text-[#1F4E66] transition hover:bg-[#CDE6EF] active:scale-95"
              title="Setează rapid ținta ideală de 2 L"
            >
              Set 2 L
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddWater(-250)}
            className="rounded-xl border border-[#B8CDD6] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#456370]"
          >
            -250
          </button>
        </div>
      </div>

      {/* Mini-Checklist Longevitate Greger */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#355E43]">
            <Leaf className="h-3.5 w-3.5" /> Checklist Longevitate Greger ({gregerDoneCount}/
            {DAILY_GREGER_CHECKLIST.length})
          </h4>
          {gregerDoneCount === DAILY_GREGER_CHECKLIST.length && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-white">
              <Sparkles className="h-2.5 w-2.5" /> Complet!
            </span>
          )}
        </div>

        <div className="mt-2 space-y-1.5">
          {DAILY_GREGER_CHECKLIST.map((item) => {
            const isWaterItem = item.id === 'apa';
            const checked = isWaterItem
              ? waterMl >= 2000 || gregerItems.includes('apa')
              : gregerItems.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (isWaterItem && waterMl < 2000) {
                    onSetWaterMl(2000);
                  } else {
                    onToggleGregerItem(item.id);
                  }
                }}
                className={`flex w-full items-start gap-2.5 rounded-xl border p-2 text-left transition ${
                  checked
                    ? 'border-[#355E43]/45 bg-[#E5EFE2]'
                    : 'border-[#E6DAC4] bg-white/80 hover:bg-white'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                    checked
                      ? 'border-[#355E43] bg-[#355E43] text-white'
                      : 'border-[#B6A58A] bg-white'
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-bold text-[#2C241E]">
                    {item.label}
                    {isWaterItem && waterBonusMl > 0 && (
                      <span className="ml-1.5 inline-block whitespace-nowrap rounded-full bg-[#355E43] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                        +{(waterBonusMl / 1000).toFixed(2)}L bonus
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] leading-snug text-[#6B5B4D]">{item.motiv}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
