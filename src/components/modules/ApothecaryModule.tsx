import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Droplets,
  Edit3,
  HeartPulse,
  Leaf,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  DIGESTIVE_SAFETY_RULES,
  GREGER_DAILY_SAFE_ITEMS,
  MEAL_PREP_STEPS,
  WEEKLY_MEAL_PLAN,
  WEEKLY_SHOPPING_LIST,
} from '../../data/biblia2027';
import { getDayOfWeekRo } from '../../engine/cityEngine';

const SAFE_MEAL_SWAPS = [
  'Terci ovăz 60g + 250g Skyr 0% + 1 lg in măcinat + 80g afine + scorțișoară + ceai verde',
  'Omletă (1 ou + 4 albușuri) cu spanac înăbușit + 2 felii pâine integrală moale + măr fără coajă',
  '180g piept de pui la cuptor (turmeric, usturoi) + 70g orez basmati + 200g broccoli & morcov la abur + 1 lg ulei măsline',
  '180g piept de curcan la grill + 250g cartof dulce copt + dovlecel copt + 1 lg ulei măsline',
  '160g somon la cuptor cu lămâie + 60g orez/quinoa + conopidă bine fiartă',
  '180g cod/șalău la cuptor + 250g piure fin cartof + dovlecel copt + 1 lgt ulei măsline',
  'Supă cremă de linte roșie pasată fin + 170g pui la grill + 1 lg ulei măsline',
  '250g Skyr 0% + 1 banană coaptă (sau 200g brânză cottage 2% + pară moale fără coajă)',
];

export const ApothecaryModule: React.FC = () => {
  const {
    state,
    activeDate,
    activeLog,
    isEditingPastDate,
    addWater,
    setWaterMl,
    toggleGregerItem,
    toggleMealCompleted,
    toggleShoppingItem,
    resetShoppingList,
    toggleMealPrepItem,
    addMeasurement,
    updateProfile,
  } = useCronica();

  const [tab, setTab] = useState<'menu' | 'greger' | 'shopping' | 'ldl'>('menu');
  const activeDow = getDayOfWeekRo(activeDate);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(activeDow);
  const [swappingMealId, setSwappingMealId] = useState<string | null>(null);
  const [customMealDraft, setCustomMealDraft] = useState('');

  // Keep Menu day-of-week tab synced whenever user jumps between Today and a past date!
  useEffect(() => {
    setSelectedDayIdx(activeDow);
  }, [activeDow, activeDate]);

  const mealOverrides = state.profile.customMealOverrides || {};

  // Smart Hydration Pacer (concise 1-line hint; 2.0 L ideal target + bonus above!)
  const hydrationPaceHint = useMemo(() => {
    const remainingMl = Math.max(0, 2000 - activeLog.waterMl);
    if (remainingMl === 0) {
      const bonusMl = activeLog.waterMl - 2000;
      return bonusMl > 0
        ? `Țintă atinsă · +${(bonusMl / 1000).toFixed(2)} L bonus ✓`
        : 'Țintă 2 L atinsă ✓';
    }
    if (isEditingPastDate) return `Completare ${activeDate}`;
    const now = new Date();
    const minutesLeftUntil20 = Math.max(30, (20 - now.getHours()) * 60 - now.getMinutes());
    const glasses = Math.ceil(remainingMl / 250);
    const everyMin = Math.max(15, Math.min(90, Math.round(minutesLeftUntil20 / glasses)));
    return `~1 pahar la ${everyMin} min`;
  }, [activeLog.waterMl, isEditingPastDate, activeDate]);

  // Which meal index (0..3) is up next right now based on current hour!
  const currentMealSlotIdx = useMemo(() => {
    const h = new Date().getHours();
    if (h < 11) return 0; // Mic dejun
    if (h < 15) return 1; // Prânz
    if (h < 18) return 2; // Gustare
    return 3; // Cină
  }, []);

  const saveMealOverride = (mealId: string, text: string) => {
    const next = { ...mealOverrides };
    if (text.trim()) next[mealId] = text.trim();
    else delete next[mealId];
    updateProfile({ customMealOverrides: next });
    setSwappingMealId(null);
    setCustomMealDraft('');
  };

  // Lipid lab quick logger
  const [ldlVal, setLdlVal] = useState('');
  const [totalCholVal, setTotalCholVal] = useState('');
  const [hdlVal, setHdlVal] = useState('');
  const [trigVal, setTrigVal] = useState('');
  const [labNote, setLabNote] = useState('');

  const dayPlan = useMemo(
    () => WEEKLY_MEAL_PLAN.find((d) => d.dayIndex === selectedDayIdx) || WEEKLY_MEAL_PLAN[0],
    [selectedDayIdx]
  );

  const waterPct = Math.min(100, Math.round((activeLog.waterMl / 2000) * 100));
  const waterBonusMl = Math.max(0, activeLog.waterMl - 2000);
  const lipidHistory = useMemo(
    () => state.measurements.filter((m) => m.ldlCholesterol || m.totalCholesterol),
    [state.measurements]
  );

  const handleSaveLipids = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ldlVal && !totalCholVal) return;
    addMeasurement({
      date: activeDate,
      ldlCholesterol: ldlVal ? Number(ldlVal) : undefined,
      totalCholesterol: totalCholVal ? Number(totalCholVal) : undefined,
      hdlCholesterol: hdlVal ? Number(hdlVal) : undefined,
      triglycerides: trigVal ? Number(trigVal) : undefined,
      notes: labNote || 'Profil lipidic înregistrat în Grădina Apotecarului',
    });
    setLdlVal('');
    setTotalCholVal('');
    setHdlVal('');
    setTrigVal('');
    setLabNote('');
  };

  return (
    <div className="space-y-3">
      {/* Compact Hydration Bar */}
      <div className="rounded-2xl border border-[#C6D5DB] bg-gradient-to-br from-[#EDF5F7] to-[#E3EFEA] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-[#3A6F8F]" />
            <span className="text-xs font-extrabold text-[#1F3A47] tabular-nums">
              {(activeLog.waterMl / 1000).toFixed(2)} / 2.0 L
            </span>
            <span className="text-[10.5px] font-medium text-[#456370]">· {hydrationPaceHint}</span>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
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
              onClick={() => addWater(ml, activeDate)}
              className="flex-1 rounded-xl bg-[#2E627C] py-1.5 text-[11px] font-bold text-white transition hover:bg-[#234E63] active:scale-95"
            >
              +{ml} ml
            </button>
          ))}
          {activeLog.waterMl < 2000 && (
            <button
              type="button"
              onClick={() => setWaterMl(2000, activeDate)}
              className="flex-1 rounded-xl border border-[#3A6F8F]/45 bg-[#DDF0F6] py-1.5 text-[11px] font-extrabold text-[#1F4E66] transition hover:bg-[#CDE6EF] active:scale-95"
              title="Setează rapid ținta ideală de 2 L"
            >
              Set 2 L
            </button>
          )}
          <button
            type="button"
            onClick={() => addWater(-250, activeDate)}
            className="rounded-xl border border-[#B8CDD6] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#456370]"
          >
            -250
          </button>
        </div>
      </div>

      {/* Crisp 1-Word Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {[
          { id: 'menu', label: 'Meniu' },
          { id: 'greger', label: 'Greger' },
          { id: 'shopping', label: 'Listă' },
          { id: 'ldl', label: 'LDL' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-2 py-2 text-[11px] font-bold transition ${
              tab === t.id ? 'bg-[#2C241E] text-[#F6ECE0]' : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'menu' && (
        <div className="space-y-3">
          {/* 7-Day Selector */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {WEEKLY_MEAL_PLAN.map((d) => (
              <button
                key={d.dayIndex}
                type="button"
                onClick={() => setSelectedDayIdx(d.dayIndex)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  selectedDayIdx === d.dayIndex
                    ? 'border-[#355E43] bg-[#355E43] text-[#F6F1E5]'
                    : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136]'
                }`}
              >
                {d.dayName.slice(0, 3)}
                {d.dayIndex === activeDow ? ' •' : ''}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-display text-sm font-bold text-[#2C241E]">
                {dayPlan.dayName} · {dayPlan.workoutLabel}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#355E43] tabular-nums">
                <span>{dayPlan.kcalTarget}</span>
                <span>· {dayPlan.proteinTarget}</span>
                <span>· {dayPlan.satFatTarget}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {dayPlan.meals.map((meal, mealIdx) => {
              const isActiveDayView = selectedDayIdx === activeDow;
              const checked = isActiveDayView && activeLog.mealsCompleted.includes(meal.id);
              const isNextNow = !isEditingPastDate && isActiveDayView && !checked && mealIdx === currentMealSlotIdx;
              const displayDesc = mealOverrides[meal.id] || meal.description;
              const isCustomized = Boolean(mealOverrides[meal.id]);
              const isSwapping = swappingMealId === meal.id;

              return (
                <div
                  key={meal.id}
                  className={`rounded-xl border p-3 transition ${
                    checked
                      ? 'border-[#355E43]/50 bg-[#E3ECDF]'
                      : isNextNow
                        ? 'border-[#B57F2E] bg-[#FBF4E3] ring-1 ring-[#D8A754]/50'
                        : 'border-[#D8CAB0] bg-[#FAF6EC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => isActiveDayView && toggleMealCompleted(meal.id, activeDate)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {isActiveDayView && (
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </div>
                      )}
                      <span className="truncate text-xs font-bold text-[#2C241E]">
                        <Utensils className="mr-1 inline h-3.5 w-3.5 text-[#355E43]" />
                        {meal.label}
                      </span>
                      {isNextNow && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#A97A38] px-2 py-0.5 text-[9px] font-bold text-white">
                          <Sparkles className="h-2.5 w-2.5" /> ACUM
                        </span>
                      )}
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#6B5B4D] tabular-nums">{meal.time}</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (isSwapping) {
                            setSwappingMealId(null);
                          } else {
                            setSwappingMealId(meal.id);
                            setCustomMealDraft(displayDesc);
                          }
                        }}
                        className="rounded-lg bg-[#E6DAC4] px-2 py-0.5 text-[10px] font-bold text-[#4E4136] hover:bg-[#D8C8AA]"
                        title="Schimbă sau editează această masă"
                      >
                        <Edit3 className="inline h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#4C4035]">
                    {displayDesc}
                    {isCustomized && (
                      <span className="ml-1.5 rounded bg-[#E6DAC4] px-1.5 py-0.5 text-[9px] font-bold text-[#6E4D1B]">
                        personalizat
                      </span>
                    )}
                  </p>

                  {/* Inline Digestive-Safe Meal Swapper */}
                  {isSwapping && (
                    <div className="mt-2.5 space-y-2 rounded-xl border border-[#C8AE82] bg-white p-2.5 text-xs">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#5C4E42]">
                        <span>Înlocuiește cu o alternativă sigură LDL/Digestiv</span>
                        {isCustomized && (
                          <button
                            type="button"
                            onClick={() => saveMealOverride(meal.id, '')}
                            className="text-[#8E3F1C] underline"
                          >
                            Reset Biblia
                          </button>
                        )}
                      </div>
                      <div className="max-h-32 space-y-1 overflow-y-auto">
                        {SAFE_MEAL_SWAPS.map((opt, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => saveMealOverride(meal.id, opt)}
                            className="w-full rounded-lg bg-[#FAF6EC] px-2.5 py-1.5 text-left text-[11px] text-[#3C3026] hover:bg-[#E8F0E6]"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={customMealDraft}
                          onChange={(e) => setCustomMealDraft(e.target.value)}
                          placeholder="Sau scrie masa ta personalizată..."
                          className="flex-1 rounded-lg border border-[#D4C4A6] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => saveMealOverride(meal.id, customMealDraft)}
                          className="rounded-lg bg-[#355E43] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Salvează
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'greger' && (
        <div className="space-y-3.5">
          {/* Daily Greger Safe Checklist */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#355E43]">
                <Leaf className="mr-1 inline h-3.5 w-3.5" /> Elemente Greger Sigure{' '}
                {isEditingPastDate ? `(${activeDate})` : 'Azi'} ({activeLog.gregerItems.length}/
                {GREGER_DAILY_SAFE_ITEMS.length})
              </h4>
            </div>
            {GREGER_DAILY_SAFE_ITEMS.map((item) => {
              const checked = activeLog.gregerItems.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleGregerItem(item.id, activeDate)}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    checked ? 'border-[#355E43] bg-[#E3ECDF]' : 'border-[#D8CAB0] bg-[#FAF6EC]'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#2C241E]">{item.label}</div>
                    <div className="text-[11px] text-[#5C4E42]">{item.note}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Digestive Mechanical Safety Alert (Invagination / Subocclusion history) */}
          <div className="rounded-2xl border border-[#C67B4E]/55 bg-[#FBF0E6] p-3.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#8E3F1C]">
              <AlertTriangle className="h-4 w-4" /> Protecție Digestivă (Istoric Ocluzii/Subocluzie)
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5A3724]">
              {DIGESTIVE_SAFETY_RULES.avoidMechanical.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <div className="mt-2.5 border-t border-[#E6C7B3] pt-2 text-[11px] font-semibold text-[#355E43]">
              Reguli de aur: {DIGESTIVE_SAFETY_RULES.safeHabits.join(' · ')}
            </div>
          </div>

          {/* 30-Day Forbidden LDL Triggers */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
            <h4 className="text-xs font-bold text-[#7A3528]">Interzis 30 Zile (Scădere LDL sub 15–18 g gr. sat./zi)</h4>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#524438]">
              {DIGESTIVE_SAFETY_RULES.forbidden30Days.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'shopping' && (
        <div className="space-y-4">
          {/* Meal Prep 2 Short Sessions */}
          <div className="rounded-2xl border border-[#C69A52]/50 bg-[#F7EDD8] p-3.5">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#6E4D1B]">
              Sistemul de Meal Prep (2 sesiuni scurte / săptămână)
            </h4>
            <div className="mt-2 space-y-1.5">
              {MEAL_PREP_STEPS.map((step) => {
                const done = Boolean(state.profile.mealPrepChecked[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleMealPrepItem(step.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs ${
                      done ? 'border-[#355E43]/40 bg-[#E3ECDF]' : 'border-[#DECAA6] bg-[#FFFBF2]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        done ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                      }`}
                    >
                      {done && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#8A6228]">{step.session}</div>
                      <div className={done ? 'text-[#264631] line-through' : 'text-[#2C241E]'}>{step.label}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weekly Grocery Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase text-[#2C241E]">
                <ShoppingBasket className="h-4 w-4 text-[#355E43]" /> Lista de Cumpărături (1 Săptămână)
              </h4>
              <button
                type="button"
                onClick={resetShoppingList}
                className="inline-flex items-center gap-1 rounded-lg bg-[#E6DAC4] px-2.5 py-1 text-[11px] font-semibold text-[#4E4136] hover:bg-[#D8C9AD]"
              >
                <RotateCcw className="h-3 w-3" /> Resetează
              </button>
            </div>
            {WEEKLY_SHOPPING_LIST.map((grp) => (
              <div key={grp.category} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
                <div className="mb-2 text-xs font-bold text-[#355E43]">{grp.category}</div>
                <div className="space-y-1.5">
                  {grp.items.map((item) => {
                    const done = Boolean(state.profile.shoppingChecked[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleShoppingItem(item.id)}
                        className="flex w-full items-center gap-2.5 rounded-lg py-1 text-left text-xs"
                      >
                        <div
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            done ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                          }`}
                        >
                          {done && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>
                        <span className={done ? 'text-[#7B8B7E] line-through' : 'text-[#2C241E]'}>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'ldl' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5 text-xs leading-relaxed text-[#4C4035]">
            <HeartPulse className="mr-1.5 inline h-4 w-4 text-[#A6543A]" />
            Notează aici rezultatele analizelor de sânge (colesterolul recent + retestarea de la <strong>3 luni</strong>{' '}
            și <strong>6 luni</strong> — scăderea tipică așteptată la LDL este de <strong>15–25%</strong>).
          </div>

          <form onSubmit={handleSaveLipids} className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">LDL Colesterol (mg/dL)</span>
                <input
                  type="number"
                  step="0.1"
                  value={ldlVal}
                  onChange={(e) => setLdlVal(e.target.value)}
                  placeholder="ex. 155"
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Colesterol Total</span>
                <input
                  type="number"
                  step="0.1"
                  value={totalCholVal}
                  onChange={(e) => setTotalCholVal(e.target.value)}
                  placeholder="ex. 235"
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">HDL (bun)</span>
                <input
                  type="number"
                  step="0.1"
                  value={hdlVal}
                  onChange={(e) => setHdlVal(e.target.value)}
                  placeholder="ex. 52"
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Trigliceride</span>
                <input
                  type="number"
                  step="0.1"
                  value={trigVal}
                  onChange={(e) => setTrigVal(e.target.value)}
                  placeholder="ex. 120"
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                />
              </label>
            </div>
            <input
              type="text"
              value={labNote}
              onChange={(e) => setLabNote(e.target.value)}
              placeholder="Notiță (ex. Analize inițiale / Retestare 3 luni Iași)..."
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#355E43] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#2A4C36]"
            >
              Salvează Profil Lipidic
            </button>
          </form>

          {lipidHistory.length > 0 && (
            <div className="space-y-2">
              {lipidHistory.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#2C241E]">
                    <span>Analize — {m.date}</span>
                    {m.ldlCholesterol && (
                      <span className="rounded-full bg-[#EFE7D6] px-2.5 py-0.5 text-[#8E3F1C] tabular-nums">
                        LDL: {m.ldlCholesterol} mg/dL
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-[#5C4E42] tabular-nums">
                    {m.totalCholesterol && <span>Total: {m.totalCholesterol}</span>}
                    {m.hdlCholesterol && <span>HDL: {m.hdlCholesterol}</span>}
                    {m.triglycerides && <span>Trigliceride: {m.triglycerides}</span>}
                  </div>
                  {m.notes && <p className="mt-1 italic text-[#6B5B4D]">{m.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
