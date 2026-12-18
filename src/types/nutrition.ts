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

export type CycleId = 'A' | 'B';

export type FreshAisleName =
  | 'Carne & Pește'
  | 'Lactate & Ouă'
  | 'Legume & Fructe'
  | 'Brutărie';

export type PantryAisleName =
  | 'Congelator'
  | 'Cămară & Cereale'
  | 'Condimente & Ceai'
  | 'Suplimente';

export type AisleName = FreshAisleName | PantryAisleName;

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
  carbohidrati: number;
  grasimiTotale: number;
  grasimiSaturate: number;
  fibre: number;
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
  ciclu: CycleId;
  ziCumparaturi: 'Duminica' | 'Miercuri';
  portieLot: string; // e.g. "1/3", "2/3", "3/3", "1/4".."4/4"
}

export interface RotationLotSpec {
  mealId: string;
  zile: DayKey[];
  portiiPer1Persoana: number; // 3 for Lot A, 4 for Lot B
  ziGatire: string;
  ziCumparaturi: string;
}

export interface RotationWeekPlan {
  id: 1 | 2 | 3 | 4;
  nume: string;
  lotA: RotationLotSpec;
  lotB: RotationLotSpec;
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
  cycle: CycleId;
  aisle: FreshAisleName;
  checked: boolean;
}

export interface NutritionPreferencesState {
  globalServings: 1 | 2;
  /** Per-Lot cooking multiplier: `${weekNum}:${cycle}` -> 1 | 2 */
  lotServingsOverrides: Record<string, 1 | 2>;
  /** Per-fast-meal multiplier: `${weekNum}:${dayKey}:${slot}` -> 1 | 2 */
  mealServingsOverrides: Record<string, 1 | 2>;
  /** Key format: YYYY-MM-DD */
  supplementsCheckedByDate: Record<string, { proteina?: boolean; creatina?: boolean }>;
  /** Key format: YYYY-MM-DD */
  strengthBoostCheckedByDate: Record<string, boolean>;
  /** Key format: `${weekNum}:${cycle}:${section}:${itemKey}` */
  shoppingChecked: Record<string, boolean>;
  /** Key format: `${weekNum}:${cycle}` -> true when Lot A or Lot B is cooked & in fridge */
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
  completionKey: string;
  meal: MealRecord;
  servings: 1 | 2;
  /** Non-null on Lunch (`pranz`) which is strictly tied to Lot A or Lot B */
  lotCycle: CycleId | null;
  lotPortionLabel: string | null; // e.g. "Din Lot A (gătit Duminică) — Porția 1/3"
  isLotCooked: boolean;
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
  usedFor: string[];
}

export interface CycleBatchPlan {
  cycle: CycleId;
  weekNum: number;
  lotLabel: string; // "Lot A" | "Lot B"
  title: string;
  subtitle: string;
  cookDayLabel: string; // "Duminică" | "Miercuri seara"
  daysLabel: string; // "Luni, Marți, Miercuri" | "Joi, Vineri, Sâmbătă, Duminică"
  daysCount: number; // 3 | 4
  servings: 1 | 2;
  totalPortions: number; // 3/6 or 4/8
  meal: MealRecord;
  isCooked: boolean;
  ingredients: ResolvedIngredient[];
  meats: AggregatedIngredient[];
  sidesAndBase: AggregatedIngredient[];
  vegetables: AggregatedIngredient[];
}

export interface CycleShoppingPlan {
  cycle: CycleId;
  weekNum: number;
  title: string;
  subtitle: string;
  shopDayLabel: string;
  coversLabel: string;
  lotMealTitle: string;
  lotServings: 1 | 2;
  freshAisles: {
    aisle: FreshAisleName;
    items: AggregatedIngredient[];
  }[];
  pantryAisles: {
    aisle: PantryAisleName;
    items: AggregatedIngredient[];
  }[];
  freshCount: number;
  pantryCount: number;
}

export interface PrepBannerInfo {
  targetCycle: CycleId;
  targetWeekNum: number;
  title: string;
  subtitle: string;
  shopButtonLabel: string;
  cookButtonLabel: string;
  lotMealTitle: string;
  totalPortions: number;
  isCooked: boolean;
}
