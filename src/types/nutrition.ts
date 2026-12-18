export type MealCategory = 'mic_dejun' | 'pranz' | 'gustare' | 'cina';

export type DayKey =
  | 'luni'
  | 'marti'
  | 'miercuri'
  | 'joi'
  | 'vineri'
  | 'sambata'
  | 'duminica';

export type SportDayType = 'FORTA' | 'CARDIO' | 'PAUZA';

export type ShoppingTripKey = 'Duminica' | 'Miercuri' | 'Camara';

export type BatchLotKey = 'Lot A' | 'Lot B' | 'Proaspat';

export type AisleName =
  | 'Carne & Pește'
  | 'Lactate & Ouă'
  | 'Legume & Fructe'
  | 'Cămară & Cereale'
  | 'Condimente & Ceai'
  | 'Suplimente';

export interface MealIngredient {
  nume: string;
  cantitate: number;
  unitate: string;
  raion: AisleName | string;
  esteCamara: boolean;
}

export interface MealMacros {
  kcal: number;
  proteina: number;
  grasimiSaturate: number;
}

export interface MealRecord {
  id: string;
  categorie: MealCategory;
  titlu: string;
  tipGatire: 'Rapid' | 'Batch 3-4 zile' | string;
  timpMinute: number;
  continePudraProteica: boolean;
  descriereVizuala: string;
  condimente: string[];
  macroPer1Persoana: MealMacros;
  ingredientePer1Persoana: MealIngredient[];
}

export interface SportProgramDay {
  tip: SportDayType;
  eticheta: string;
  tintaKcal: number;
  limitaSaturate: number;
  sesiuneCumparaturi: 'Duminica' | 'Miercuri';
  lotBatch: BatchLotKey;
}

export interface RotationWeekPlan {
  id: 1 | 2 | 3 | 4;
  nume: string;
  zile: Record<DayKey, Record<MealCategory, string>>;
}

export interface SeasonRecord {
  id: 'iarna' | 'primavara' | 'vara' | 'toamna';
  nume: string;
  luni: number[];
  fruct_sezon: string;
  leguma_sezon: string;
  sfatSezon: string;
}

export interface SupplementInfo {
  id: 'proteina' | 'creatina';
  nume: string;
  doza: string;
  frecventa: string;
  timingForta: string;
  timingCardioPauza: string;
  nota?: string;
}

export interface GregerChecklistItem {
  id: string;
  label: string;
  motiv: string;
}

export interface SpicePharmacyItem {
  nume: string;
  doza: string;
  beneficiu: string;
  utilizare: string;
}

export interface ManualShoppingItem {
  id: string;
  name: string;
  trip: ShoppingTripKey;
  aisle: AisleName;
  checked: boolean;
}

export interface NutritionPreferencesState {
  globalServings: 1 | 2;
  /** Key format: `${weekNum}:${dayKey}:${slot}` */
  mealServingsOverrides: Record<string, 1 | 2>;
  /** Key format: `${weekNum}:${dayKey}:${slot}` -> mealId */
  mealSwaps: Record<string, string>;
  /** Key format: YYYY-MM-DD */
  supplementsCheckedByDate: Record<string, { proteina?: boolean; creatina?: boolean }>;
  /** Key format: YYYY-MM-DD (whether user checked the optional Strength Boost card) */
  strengthBoostCheckedByDate: Record<string, boolean>;
  /** Key format: `${weekNum}:${trip}:${normalizedKey}` */
  shoppingChecked: Record<string, boolean>;
  /** Key format: `${weekNum}:${lotKey}` */
  batchLotsChecked: Record<string, boolean>;
  manualShoppingItems: ManualShoppingItem[];
}

export interface ResolvedIngredient {
  rawName: string;
  displayName: string;
  normalizedName: string;
  baseQuantity: number;
  scaledQuantity: number;
  unitate: string;
  raion: AisleName;
  esteCamara: boolean;
  lockedToSinglePerson: boolean;
}

export interface ResolvedMealSlot {
  slot: MealCategory;
  slotLabel: string;
  /** Stable Cronica dailyLog.mealsCompleted slot key */
  completionKey: string;
  meal: MealRecord;
  defaultMealId: string;
  isSwapped: boolean;
  servings: 1 | 2;
  hasCustomServings: boolean;
  batchLot: BatchLotKey | null;
  ingredients: ResolvedIngredient[];
}

export interface ResolvedDayPlan {
  weekNum: number;
  rotationWeekId: 1 | 2 | 3 | 4;
  rotationWeekName: string;
  dayKey: DayKey;
  dayLabel: string;
  sport: SportProgramDay;
  season: SeasonRecord;
  slots: ResolvedMealSlot[];
  /** Slot carrying the daily 2-scoop protein powder (if any) */
  proteinMealSlots: ResolvedMealSlot[];
  totalMacros1Pers: MealMacros;
}

export interface AggregatedIngredient {
  key: string;
  name: string;
  quantity: number;
  unit: string;
  aisle: AisleName;
  esteCamara: boolean;
  lockedToSinglePerson: boolean;
  sources: string[];
}

export interface BatchMealEntry {
  mealId: string;
  title: string;
  dayLabels: string[];
  totalPortions: number;
  timeMinutes: number;
  spices: string[];
}

export interface BatchLotSummary {
  lotKey: BatchLotKey;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  meals: BatchMealEntry[];
  meats: AggregatedIngredient[];
  sidesAndBase: AggregatedIngredient[];
  vegetables: AggregatedIngredient[];
  spices: string[];
}

export interface ShoppingTripSummary {
  trip: ShoppingTripKey;
  title: string;
  subtitle: string;
  aisles: {
    aisle: AisleName;
    items: AggregatedIngredient[];
  }[];
  totalItemsCount: number;
}
