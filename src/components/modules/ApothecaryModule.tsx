import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  getDayKeyFromISO,
  getResolvedDayPlan,
  getSeasonForDate,
  getWeekNumberOfYear,
} from '../../engine/nutritionEngine';
import {
  createManualShoppingItem,
  loadNutritionPrefs,
  makeSlotPrefKey,
  saveNutritionPrefs,
} from '../../lib/nutritionStorage';
import type {
  AisleName,
  BatchLotKey,
  DayKey,
  MealCategory,
  NutritionPreferencesState,
  ShoppingTripKey,
} from '../../types/nutrition';
import { NutritionTodayTab } from '../nutrition/NutritionTodayTab';
import { NutritionAnnualPlanTab } from '../nutrition/NutritionAnnualPlanTab';
import { NutritionBatchTab } from '../nutrition/NutritionBatchTab';
import { NutritionShoppingTab } from '../nutrition/NutritionShoppingTab';
import { NutritionPharmacyTab } from '../nutrition/NutritionPharmacyTab';

type NutritionTabId = 'today' | 'plan' | 'batch' | 'shopping' | 'pharmacy';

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

  // Sync selected week when user changes activeDate via ActiveDateBar / Time Machine
  useEffect(() => {
    setSelectedWeek(currentWeekNum);
  }, [currentWeekNum]);

  // Persist nutrition preferences automatically in localStorage
  useEffect(() => {
    saveNutritionPrefs(prefs);
  }, [prefs]);

  const todayPlan = useMemo(
    () => getResolvedDayPlan(currentWeekNum, currentDayKey, prefs, currentSeason),
    [currentWeekNum, currentDayKey, prefs, currentSeason]
  );

  const customServingsCount = useMemo(
    () =>
      Object.values(prefs.mealServingsOverrides).filter((v) => v !== prefs.globalServings).length,
    [prefs.mealServingsOverrides, prefs.globalServings]
  );

  const setGlobalServings = useCallback((servings: 1 | 2) => {
    setPrefs((prev) => ({
      ...prev,
      globalServings: servings,
    }));
  }, []);

  const clearServingsOverrides = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      mealServingsOverrides: {},
    }));
  }, []);

  const setMealServings = useCallback(
    (weekNum: number, dayKey: DayKey, slot: MealCategory, servings: 1 | 2) => {
      const key = makeSlotPrefKey(weekNum, dayKey, slot);
      setPrefs((prev) => {
        const nextOverrides = { ...prev.mealServingsOverrides };
        if (servings === prev.globalServings) {
          delete nextOverrides[key];
        } else {
          nextOverrides[key] = servings;
        }
        return {
          ...prev,
          mealServingsOverrides: nextOverrides,
        };
      });
    },
    []
  );

  const swapMeal = useCallback(
    (weekNum: number, dayKey: DayKey, slot: MealCategory, newMealId: string) => {
      const key = makeSlotPrefKey(weekNum, dayKey, slot);
      setPrefs((prev) => ({
        ...prev,
        mealSwaps: {
          ...prev.mealSwaps,
          [key]: newMealId,
        },
      }));
    },
    []
  );

  const resetSwap = useCallback((weekNum: number, dayKey: DayKey, slot: MealCategory) => {
    const key = makeSlotPrefKey(weekNum, dayKey, slot);
    setPrefs((prev) => {
      const nextSwaps = { ...prev.mealSwaps };
      delete nextSwaps[key];
      return {
        ...prev,
        mealSwaps: nextSwaps,
      };
    });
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
    setPrefs((prev) => ({
      ...prev,
      strengthBoostCheckedByDate: {
        ...prev.strengthBoostCheckedByDate,
        [activeDate]: !prev.strengthBoostCheckedByDate[activeDate],
      },
    }));
  }, [activeDate]);

  const toggleBatchLotDone = useCallback((weekNum: number, lotKey: BatchLotKey) => {
    const key = `${weekNum}:${lotKey}`;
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

  const resetShoppingChecks = useCallback((weekNum: number, trip: ShoppingTripKey) => {
    const prefix = `${weekNum}:${trip}:`;
    setPrefs((prev) => {
      const nextChecked = { ...prev.shoppingChecked };
      for (const k of Object.keys(nextChecked)) {
        if (k.startsWith(prefix)) delete nextChecked[k];
      }
      return {
        ...prev,
        shoppingChecked: nextChecked,
        manualShoppingItems: prev.manualShoppingItems.map((m) =>
          m.trip === trip ? { ...m, checked: false } : m
        ),
      };
    });
  }, []);

  const addManualShoppingItem = useCallback(
    (name: string, trip: ShoppingTripKey, aisle: AisleName) => {
      const item = createManualShoppingItem(name, trip, aisle);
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
            <span className="text-xs font-extrabold text-[#2C241E]">Gătesc pentru:</span>
          </div>

          <div className="flex items-center gap-1.5">
            {customServingsCount > 0 && (
              <button
                type="button"
                onClick={clearServingsOverrides}
                className="rounded-lg bg-[#E4D6BC] px-2 py-1 text-[10px] font-bold text-[#6E4D1B] hover:bg-[#D8C6A5]"
                title="Aplică multiplicatorul global pe toate mesele"
              >
                Reset excepții ({customServingsCount})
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
          {prefs.globalServings === 2 ? (
            <>
              Ingredientele, <strong>Batch</strong> & <strong>Lista</strong> sunt pe <strong>2×</strong>{' '}
              (poți pune <strong>1×</strong> individual pe orice masă). <strong>Macro-urile</strong> și{' '}
              <strong>suplimentele</strong> rămân strict pt. <strong>1 pers</strong>.
            </>
          ) : (
            <>
              Implicit <strong>1×</strong> (poți trece rapid la <strong>2×</strong> individual pe
              Prânz/Cină). <strong>Macro-urile</strong> și <strong>suplimentele</strong> sunt mereu
              strict pt. <strong>1 pers</strong>.
            </>
          )}
        </p>
      </div>

      {/* 5 Crisp Navigation Tabs */}
      <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {(
          [
            { id: 'today', label: 'Azi' },
            { id: 'plan', label: 'Plan 52' },
            { id: 'batch', label: 'Batch' },
            { id: 'shopping', label: 'Listă' },
            { id: 'pharmacy', label: 'Farmacie' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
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

      {/* Tab 1: Azi (Dashboard Zilnic) */}
      {tab === 'today' && (
        <NutritionTodayTab
          activeDate={activeDate}
          isEditingPastDate={isEditingPastDate}
          dayPlan={todayPlan}
          mealsCompleted={activeLog.mealsCompleted}
          gregerItems={activeLog.gregerItems}
          waterMl={activeLog.waterMl}
          prefs={prefs}
          onToggleMealCompleted={(completionKey) => toggleMealCompleted(completionKey, activeDate)}
          onChangeMealServings={(slot, servings) =>
            setMealServings(currentWeekNum, currentDayKey, slot, servings)
          }
          onSwapMeal={(slot, newMealId) =>
            swapMeal(currentWeekNum, currentDayKey, slot, newMealId)
          }
          onResetSwap={(slot) => resetSwap(currentWeekNum, currentDayKey, slot)}
          onToggleSupplement={toggleSupplement}
          onToggleStrengthBoost={toggleStrengthBoost}
          onAddWater={(ml) => addWater(ml, activeDate)}
          onSetWaterMl={(ml) => setWaterMl(ml, activeDate)}
          onToggleGregerItem={(itemId) => toggleGregerItem(itemId, activeDate)}
        />
      )}

      {/* Tab 2: Plan Anual (52 Săptămâni) */}
      {tab === 'plan' && (
        <NutritionAnnualPlanTab
          selectedWeek={selectedWeek}
          currentWeekNum={currentWeekNum}
          currentDayKey={currentDayKey}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onChangeMealServings={setMealServings}
          onSwapMeal={swapMeal}
          onResetSwap={resetSwap}
        />
      )}

      {/* Tab 3: Gătit în Avans (Batch Cooking) */}
      {tab === 'batch' && (
        <NutritionBatchTab
          selectedWeek={selectedWeek}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onToggleBatchLotDone={toggleBatchLotDone}
        />
      )}

      {/* Tab 4: Cumpărături (2× / săptămână — Lidl & Carrefour) */}
      {tab === 'shopping' && (
        <NutritionShoppingTab
          selectedWeek={selectedWeek}
          year={activeYear}
          prefs={prefs}
          onSelectWeek={setSelectedWeek}
          onToggleShoppingItem={toggleShoppingItem}
          onResetShoppingChecks={resetShoppingChecks}
          onAddManualItem={addManualShoppingItem}
          onToggleManualItem={toggleManualShoppingItem}
          onRemoveManualItem={removeManualShoppingItem}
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
