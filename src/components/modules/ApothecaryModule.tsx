import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { getIasiHour } from '../../engine/cityEngine';
import {
  getDayKeyFromISO,
  getDefaultShoppingCycleForDay,
  getPrepBannerForDay,
  getResolvedDayPlan,
  getSeasonForDate,
  getWeekNumberOfYear,
} from '../../engine/nutritionEngine';
import {
  createManualShoppingItem,
  loadNutritionPrefs,
  makeLotPrefKey,
  makeSlotPrefKey,
  saveNutritionPrefs,
} from '../../lib/nutritionStorage';
import type {
  CycleId,
  DayKey,
  FreshAisleName,
  MealCategory,
  NutritionPreferencesState,
} from '../../types/nutrition';
import { NutritionTodayTab } from '../nutrition/NutritionTodayTab';
import { NutritionBatchTab } from '../nutrition/NutritionBatchTab';
import { NutritionShoppingTab } from '../nutrition/NutritionShoppingTab';
import { NutritionAnnualPlanTab } from '../nutrition/NutritionAnnualPlanTab';
import { NutritionPharmacyTab } from '../nutrition/NutritionPharmacyTab';

type NutritionTabId = 'today' | 'batch' | 'shopping' | 'plan' | 'pharmacy';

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
    syncStrengthBoostNutrition,
    addMeasurement,
  } = useCronica();

  const [tab, setTab] = useState<NutritionTabId>('today');
  const [prefs, setPrefs] = useState<NutritionPreferencesState>(() => loadNutritionPrefs());

  const activeYear = useMemo(() => {
    const parsed = parseInt(activeDate.slice(0, 4), 10);
    return Number.isFinite(parsed) ? parsed : 2027;
  }, [activeDate]);

  const currentWeekNum = useMemo(() => getWeekNumberOfYear(activeDate), [activeDate]);
  const currentDayKey = useMemo(() => getDayKeyFromISO(activeDate), [activeDate]);
  const currentSeason = useMemo(() => getSeasonForDate(activeDate), [activeDate]);

  const [selectedWeek, setSelectedWeek] = useState<number>(currentWeekNum);
  const [shoppingCycle, setShoppingCycle] = useState<CycleId>(() =>
    getDefaultShoppingCycleForDay(currentDayKey)
  );
  const [highlightedBatchCycle, setHighlightedBatchCycle] = useState<CycleId | null>(null);

  // Sync selected week & default shopping cycle when activeDate changes (ActiveDateBar / Time Machine)
  useEffect(() => {
    setSelectedWeek(currentWeekNum);
    setShoppingCycle(getDefaultShoppingCycleForDay(currentDayKey));
  }, [currentWeekNum, currentDayKey]);

  // Persist nutrition preferences automatically in localStorage
  useEffect(() => {
    saveNutritionPrefs(prefs);
  }, [prefs]);

  const todayPlan = useMemo(
    () => getResolvedDayPlan(currentWeekNum, currentDayKey, prefs, currentSeason),
    [currentWeekNum, currentDayKey, prefs, currentSeason]
  );

  // D-1 Preparation Card (Sat evening / Sun -> Cycle A; Tue evening / Wed -> Cycle B)
  // When viewing a past date via ActiveDateBar, assume evening (18:00) on Sat/Tue so banner is inspectable.
  const prepBanner = useMemo(() => {
    const hour = isEditingPastDate ? 18 : getIasiHour();
    return getPrepBannerForDay(currentDayKey, currentWeekNum, hour, prefs);
  }, [currentDayKey, currentWeekNum, isEditingPastDate, prefs]);

  const customOverridesCount = useMemo(() => {
    const lotCount = Object.values(prefs.lotServingsOverrides).filter(
      (v) => v !== prefs.globalServings
    ).length;
    const mealCount = Object.values(prefs.mealServingsOverrides).filter(
      (v) => v !== prefs.globalServings
    ).length;
    return lotCount + mealCount;
  }, [prefs.lotServingsOverrides, prefs.mealServingsOverrides, prefs.globalServings]);

  const setGlobalServings = useCallback((servings: 1 | 2) => {
    setPrefs((prev) => ({
      ...prev,
      globalServings: servings,
    }));
  }, []);

  const clearServingsOverrides = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      lotServingsOverrides: {},
      mealServingsOverrides: {},
    }));
  }, []);

  const setLotServings = useCallback((weekNum: number, cycle: CycleId, servings: 1 | 2) => {
    const key = makeLotPrefKey(weekNum, cycle);
    setPrefs((prev) => {
      const next = { ...prev.lotServingsOverrides };
      if (servings === prev.globalServings) {
        delete next[key];
      } else {
        next[key] = servings;
      }
      return {
        ...prev,
        lotServingsOverrides: next,
      };
    });
  }, []);

  const setFastMealServings = useCallback(
    (weekNum: number, dayKey: DayKey, slot: MealCategory, servings: 1 | 2) => {
      const key = makeSlotPrefKey(weekNum, dayKey, slot);
      setPrefs((prev) => {
        const next = { ...prev.mealServingsOverrides };
        if (servings === prev.globalServings) {
          delete next[key];
        } else {
          next[key] = servings;
        }
        return {
          ...prev,
          mealServingsOverrides: next,
        };
      });
    },
    []
  );

  const handleOpenShoppingCycle = useCallback((weekNum: number, cycle: CycleId) => {
    setSelectedWeek(weekNum);
    setShoppingCycle(cycle);
    setTab('shopping');
  }, []);

  const handleOpenBatchCycle = useCallback((weekNum: number, cycle: CycleId) => {
    setSelectedWeek(weekNum);
    setHighlightedBatchCycle(cycle);
    setTab('batch');
  }, []);

  const toggleSupplement = useCallback(
    (suppId: 'proteina' | 'creatina') => {
      setPrefs((prev) => {
        const curDay = prev.supplementsCheckedByDate[activeDate] || {};
        return {
          ...prev,
          supplementsCheckedByDate: {
            ...prev.supplementsCheckedByDate,
            [activeDate]: {
              ...curDay,
              [suppId]: !curDay[suppId],
            },
          },
        };
      });
    },
    [activeDate]
  );

  const toggleStrengthBoost = useCallback(() => {
    const nextActive = !prefs.strengthBoostCheckedByDate[activeDate];
    setPrefs((prev) => ({
      ...prev,
      strengthBoostCheckedByDate: {
        ...prev.strengthBoostCheckedByDate,
        [activeDate]: nextActive,
      },
    }));
    syncStrengthBoostNutrition(nextActive, activeDate);
  }, [activeDate, prefs.strengthBoostCheckedByDate, syncStrengthBoostNutrition]);

  const toggleBatchLotDone = useCallback((weekNum: number, cycle: CycleId) => {
    const key = makeLotPrefKey(weekNum, cycle);
    setPrefs((prev) => ({
      ...prev,
      batchLotsChecked: {
        ...prev.batchLotsChecked,
        [key]: !prev.batchLotsChecked[key],
      },
    }));
  }, []);

  const toggleShoppingItem = useCallback((checkKey: string) => {
    setPrefs((prev) => ({
      ...prev,
      shoppingChecked: {
        ...prev.shoppingChecked,
        [checkKey]: !prev.shoppingChecked[checkKey],
      },
    }));
  }, []);

  const resetShoppingChecks = useCallback((weekNum: number, cycle: CycleId) => {
    const prefix = `${weekNum}:${cycle}:`;
    setPrefs((prev) => {
      const nextChecked = { ...prev.shoppingChecked };
      for (const k of Object.keys(nextChecked)) {
        if (k.startsWith(prefix)) delete nextChecked[k];
      }
      return {
        ...prev,
        shoppingChecked: nextChecked,
        manualShoppingItems: prev.manualShoppingItems.map((m) =>
          m.cycle === cycle ? { ...m, checked: false } : m
        ),
      };
    });
  }, []);

  const addManualShoppingItem = useCallback(
    (name: string, cycle: CycleId, aisle: FreshAisleName) => {
      const item = createManualShoppingItem(name, cycle, aisle);
      setPrefs((prev) => ({
        ...prev,
        manualShoppingItems: [...prev.manualShoppingItems, item],
      }));
    },
    []
  );

  const toggleManualShoppingItem = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      manualShoppingItems: prev.manualShoppingItems.map((m) =>
        m.id === id ? { ...m, checked: !m.checked } : m
      ),
    }));
  }, []);

  const removeManualShoppingItem = useCallback((id: string) => {
    setPrefs((prev) => ({
      ...prev,
      manualShoppingItems: prev.manualShoppingItems.filter((m) => m.id !== id),
    }));
  }, []);

  return (
    <div className="space-y-3">
      {/* Global 1 pers / 2 pers Cooking Multiplier Bar */}
      <div className="rounded-2xl border border-[#D4C4A6] bg-[#EFE7D6] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Users className="h-4 w-4 text-[#355E43]" />
            <span className="text-xs font-extrabold text-[#2C241E]">Gătesc implicit pt.:</span>
          </div>

          <div className="flex items-center gap-1.5">
            {customOverridesCount > 0 && (
              <button
                type="button"
                onClick={clearServingsOverrides}
                className="rounded-lg bg-[#E4D6BC] px-2 py-1 text-[10px] font-bold text-[#6E4D1B] hover:bg-[#D8C6A5]"
                title="Aplică multiplicatorul global pe toate loturile și mesele"
              >
                Reset excepții ({customOverridesCount})
              </button>
            )}
            <div className="flex rounded-xl border border-[#C8B89A] bg-white p-0.5">
              {([1, 2] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setGlobalServings(n)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                    prefs.globalServings === n
                      ? n === 2
                        ? 'bg-[#A97A38] text-white shadow-xs'
                        : 'bg-[#2C241E] text-[#F6ECE0] shadow-xs'
                      : 'text-[#5C4E42] hover:text-[#2C241E]'
                  }`}
                >
                  {n === 1 ? '1 pers' : '2 pers'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-1 text-[10.5px] leading-snug text-[#5C4E42]">
          Poți regla <strong>1 pers / 2 pers</strong> separat pe <strong>Lot A</strong>,{' '}
          <strong>Lot B</strong> și pe orice masă rapidă. <strong>Macro-urile</strong> și{' '}
          <strong>suplimentele</strong> rămân mereu strict pt. <strong>1 pers</strong>.
        </p>
      </div>

      {/* Exact 5 Navigation Tabs: Azi · Gătit · Listă · Plan 52 · Farmacie */}
      <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {(
          [
            { id: 'today', label: 'Azi' },
            { id: 'batch', label: 'Gătit' },
            { id: 'shopping', label: 'Listă' },
            { id: 'plan', label: 'Plan 52' },
            { id: 'pharmacy', label: 'Farmacie' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              if (t.id !== 'batch') setHighlightedBatchCycle(null);
            }}
            className={`rounded-lg px-1 py-2 text-[11px] font-extrabold transition ${
              tab === t.id
                ? 'bg-[#2C241E] text-[#F6ECE0] shadow-xs'
                : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Azi (Dashboard Zilnic + Card Pregătire D-1) */}
      {tab === 'today' && (
        <NutritionTodayTab
          activeDate={activeDate}
          isEditingPastDate={isEditingPastDate}
          dayPlan={todayPlan}
          prepBanner={prepBanner}
          mealsCompleted={activeLog.mealsCompleted}
          gregerItems={activeLog.gregerItems}
          waterMl={activeLog.waterMl}
          prefs={prefs}
          onOpenShoppingCycle={handleOpenShoppingCycle}
          onOpenBatchCycle={handleOpenBatchCycle}
          onToggleMealCompleted={(completionKey) => {
            const matched = todayPlan.slots.find((s) => s.completionKey === completionKey);
            toggleMealCompleted(
              completionKey,
              activeDate,
              matched
                ? {
                    mealId: matched.meal.id,
                    title: matched.meal.titlu,
                    slotLabel: matched.slotLabel,
                    kcal: matched.meal.macroPer1Persoana.kcal,
                    proteina: matched.meal.macroPer1Persoana.proteina,
                    carbohidrati: matched.meal.macroPer1Persoana.carbohidrati,
                    grasimiTotale: matched.meal.macroPer1Persoana.grasimiTotale,
                    grasimiSaturate: matched.meal.macroPer1Persoana.grasimiSaturate,
                    fibre: matched.meal.macroPer1Persoana.fibre,
                  }
                : undefined
            );
          }}
          onChangeSlotServings={(slot, lotCycle, servings) => {
            if (lotCycle) {
              setLotServings(currentWeekNum, lotCycle, servings);
            } else {
              setFastMealServings(currentWeekNum, currentDayKey, slot, servings);
            }
          }}
          onToggleSupplement={toggleSupplement}
          onToggleStrengthBoost={toggleStrengthBoost}
          onAddWater={(ml) => addWater(ml, activeDate)}
          onSetWaterMl={(ml) => setWaterMl(ml, activeDate)}
          onToggleGregerItem={(itemId) => toggleGregerItem(itemId, activeDate)}
        />
      )}

      {/* Tab 2: Gătit (Batch Cooking — Lot A Duminică 3/6 & Lot B Miercuri 4/8) */}
      {tab === 'batch' && (
        <NutritionBatchTab
          selectedWeek={selectedWeek}
          highlightedCycle={highlightedBatchCycle}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onChangeLotServings={setLotServings}
          onToggleBatchLotDone={toggleBatchLotDone}
          onOpenShoppingCycle={handleOpenShoppingCycle}
        />
      )}

      {/* Tab 3: Cumpărături (Anti-risipă 2×/săptămână: Duminică L–Mi | Miercuri J–D) */}
      {tab === 'shopping' && (
        <NutritionShoppingTab
          selectedWeek={selectedWeek}
          activeCycle={shoppingCycle}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onSelectCycle={setShoppingCycle}
          onChangeLotServings={setLotServings}
          onToggleShoppingItem={toggleShoppingItem}
          onResetShoppingChecks={resetShoppingChecks}
          onAddManualItem={addManualShoppingItem}
          onToggleManualItem={toggleManualShoppingItem}
          onRemoveManualItem={removeManualShoppingItem}
        />
      )}

      {/* Tab 4: Planul pe 1 An (52 Săptămâni — Fix) */}
      {tab === 'plan' && (
        <NutritionAnnualPlanTab
          selectedWeek={selectedWeek}
          currentWeekNum={currentWeekNum}
          currentDayKey={currentDayKey}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onChangeLotServings={setLotServings}
          onChangeFastMealServings={setFastMealServings}
          onOpenBatchCycle={handleOpenBatchCycle}
          onOpenShoppingCycle={handleOpenShoppingCycle}
        />
      )}

      {/* Tab 5: Farmacia din Bucătărie (Condimente, Reguli & Profil Lipidic LDL) */}
      {tab === 'pharmacy' && (
        <NutritionPharmacyTab
          activeDate={activeDate}
          season={currentSeason}
          measurements={state.measurements}
          onAddMeasurement={addMeasurement}
        />
      )}
    </div>
  );
};
