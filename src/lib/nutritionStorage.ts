import type {
  CycleId,
  DayKey,
  FreshAisleName,
  ManualShoppingItem,
  MealCategory,
  NutritionPreferencesState,
} from '../types/nutrition';

const STORAGE_KEY = 'cronica_nutrition_52w_v2';

export const DEFAULT_NUTRITION_PREFS: NutritionPreferencesState = {
  globalServings: 1,
  lotServingsOverrides: {},
  mealServingsOverrides: {},
  supplementsCheckedByDate: {},
  strengthBoostCheckedByDate: {},
  shoppingChecked: {},
  batchLotsChecked: {},
  manualShoppingItems: [],
};

export function makeLotPrefKey(weekNum: number, cycle: CycleId): string {
  return `${weekNum}:${cycle}`;
}

export function makeSlotPrefKey(weekNum: number, dayKey: DayKey, slot: MealCategory): string {
  return `${weekNum}:${dayKey}:${slot}`;
}

export function makeShoppingCheckKey(
  weekNum: number,
  cycle: CycleId,
  section: 'fresh' | 'pantry',
  itemKey: string
): string {
  return `${weekNum}:${cycle}:${section}:${itemKey}`;
}

export function loadNutritionPrefs(): NutritionPreferencesState {
  if (typeof window === 'undefined') return DEFAULT_NUTRITION_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_NUTRITION_PREFS;
    const parsed = JSON.parse(raw) as Partial<NutritionPreferencesState>;
    return {
      globalServings: parsed.globalServings === 2 ? 2 : 1,
      lotServingsOverrides: parsed.lotServingsOverrides || {},
      mealServingsOverrides: parsed.mealServingsOverrides || {},
      supplementsCheckedByDate: parsed.supplementsCheckedByDate || {},
      strengthBoostCheckedByDate: parsed.strengthBoostCheckedByDate || {},
      shoppingChecked: parsed.shoppingChecked || {},
      batchLotsChecked: parsed.batchLotsChecked || {},
      manualShoppingItems: Array.isArray(parsed.manualShoppingItems)
        ? parsed.manualShoppingItems
        : [],
    };
  } catch {
    return DEFAULT_NUTRITION_PREFS;
  }
}

export function saveNutritionPrefs(prefs: NutritionPreferencesState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createManualShoppingItem(
  name: string,
  cycle: CycleId,
  aisle: FreshAisleName
): ManualShoppingItem {
  return {
    id: `man_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    cycle,
    aisle,
    checked: false,
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted mobile webviews
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
