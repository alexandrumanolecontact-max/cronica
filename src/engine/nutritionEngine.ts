import mealsJson from '../data/nutrition/meals.json';
import weeksJson from '../data/nutrition/weeks.json';
import seasonsJson from '../data/nutrition/seasons.json';
import supplementsJson from '../data/nutrition/supplementsAndGreger.json';
import { getDayOfWeekRo } from './cityEngine';
import { DEFAULT_NUTRITION_PREFS, makeLotPrefKey, makeSlotPrefKey } from '../lib/nutritionStorage';
import type { DailyLog, LoggedMealNutrition } from '../types/cronica';
import type {
  AggregatedIngredient,
  AisleName,
  CycleBatchPlan,
  CycleId,
  CycleShoppingPlan,
  DayKey,
  FreshAisleName,
  GregerChecklistItem,
  MealCategory,
  MealRecord,
  NutritionPreferencesState,
  PantryAisleName,
  PrepBannerInfo,
  ResolvedDayPlan,
  ResolvedIngredient,
  ResolvedMealSlot,
  RotationWeekPlan,
  SeasonRecord,
  SpicePharmacyItem,
  SportProgramDay,
  SupplementInfo,
} from '../types/nutrition';

export const NUTRITION_MEALS: MealRecord[] = mealsJson.meals as MealRecord[];
export const MEALS_BY_ID: Record<string, MealRecord> = Object.fromEntries(
  NUTRITION_MEALS.map((m) => [m.id, m])
);

export const SPORT_PROGRAM: Record<DayKey, SportProgramDay> =
  weeksJson.programSport as Record<DayKey, SportProgramDay>;

export const STRENGTH_BOOST_INFO = weeksJson.boostZiForta as {
  activPeTip: string;
  titlu: string;
  optiuni: string[];
};

export const ROTATION_WEEKS: RotationWeekPlan[] = weeksJson.saptamani as RotationWeekPlan[];
export const SEASONS: SeasonRecord[] = seasonsJson.sezoane as SeasonRecord[];

export const SUPPLEMENTS_PROTOCOL: SupplementInfo[] =
  supplementsJson.suplimente as SupplementInfo[];
export const DAILY_GREGER_CHECKLIST: GregerChecklistItem[] =
  supplementsJson.dailyGregerChecklist as GregerChecklistItem[];
export const SPICE_PHARMACY: SpicePharmacyItem[] =
  supplementsJson.condimenteFarmacie as SpicePharmacyItem[];
export const DIGESTIVE_RULES_52W: string[] =
  supplementsJson.reguliSigurantaDigestiva as string[];

export const DAY_ORDER: DayKey[] = [
  'luni',
  'marti',
  'miercuri',
  'joi',
  'vineri',
  'sambata',
  'duminica',
];

export const CYCLE_DAYS: Record<CycleId, DayKey[]> = {
  A: ['luni', 'marti', 'miercuri'],
  B: ['joi', 'vineri', 'sambata', 'duminica'],
};

export const DAY_LABELS: Record<DayKey, string> = {
  luni: 'Luni',
  marti: 'Marți',
  miercuri: 'Miercuri',
  joi: 'Joi',
  vineri: 'Vineri',
  sambata: 'Sâmbătă',
  duminica: 'Duminică',
};

export const DAY_TINY_LABELS: Record<DayKey, string> = {
  luni: 'L',
  marti: 'Ma',
  miercuri: 'Mi',
  joi: 'J',
  vineri: 'V',
  sambata: 'S',
  duminica: 'D',
};

export const SLOT_ORDER: MealCategory[] = ['mic_dejun', 'pranz', 'gustare', 'cina'];

export const SLOT_LABELS: Record<MealCategory, string> = {
  mic_dejun: 'Mic Dejun',
  pranz: 'Prânz',
  gustare: 'Gustare',
  cina: 'Cină',
};

export const SLOT_TIMES: Record<MealCategory, string> = {
  mic_dejun: '07:30 – 08:30',
  pranz: '13:00 – 14:00',
  gustare: '16:30 – 17:30',
  cina: '19:00 – 19:45',
};

export const SLOT_COMPLETION_KEYS: Record<MealCategory, string> = {
  mic_dejun: 'nut_mic_dejun',
  pranz: 'nut_pranz',
  gustare: 'nut_gustare',
  cina: 'nut_cina',
};

export const FRESH_AISLE_ORDER: FreshAisleName[] = [
  'Carne & Pește',
  'Lactate & Ouă',
  'Legume & Fructe',
  'Brutărie',
];

export const PANTRY_AISLE_ORDER: PantryAisleName[] = [
  'Congelator',
  'Cămară & Cereale',
  'Condimente & Ceai',
  'Suplimente',
];

/** Map ISO date (YYYY-MM-DD) -> Romanian day key */
export function getDayKeyFromISO(isoDate: string): DayKey {
  const dow = getDayOfWeekRo(isoDate);
  return DAY_ORDER[dow - 1] || 'luni';
}

/** ISO-8601 week number mapped into 1..52 strictly using UTC noon */
export function getWeekNumberOfYear(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return 1;
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1, 12, 0, 0));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  if (weekNo <= 1) return 1;
  if (weekNo > 52) return 52;
  return weekNo;
}

export function getNextWeekNumber(weekNum: number): number {
  return (weekNum % 52) + 1;
}

/** Exact 4-week rotation formula: ((saptamanaAn - 1) % 4) + 1 */
export function getRotationWeekId(weekNum: number): 1 | 2 | 3 | 4 {
  const safe = Math.max(1, Math.min(52, Math.floor(weekNum)));
  return ((((safe - 1) % 4) + 1) as 1 | 2 | 3 | 4);
}

export function getRotationWeekPlan(weekNum: number): RotationWeekPlan {
  const id = getRotationWeekId(weekNum);
  return ROTATION_WEEKS.find((w) => w.id === id) || ROTATION_WEEKS[0];
}

export function getSeasonForMonth(month: number): SeasonRecord {
  return SEASONS.find((s) => s.luni.includes(month)) || SEASONS[0];
}

export function getSeasonForDate(isoDate: string): SeasonRecord {
  const month = parseInt(isoDate.slice(5, 7), 10) || 1;
  return getSeasonForMonth(month);
}

export function getSeasonForWeek(weekNum: number, year = 2027): SeasonRecord {
  const safeWeek = Math.max(1, Math.min(52, weekNum));
  const jan4 = new Date(Date.UTC(year, 0, 4, 12, 0, 0));
  const dow = jan4.getUTCDay() || 7;
  const week1Mon = new Date(jan4.getTime() - (dow - 1) * 86400000);
  const target = new Date(week1Mon.getTime() + (safeWeek - 1) * 7 * 86400000);
  return getSeasonForMonth(target.getUTCMonth() + 1);
}

export function getWeekDateRangeLabel(weekNum: number, year = 2027): string {
  const safeWeek = Math.max(1, Math.min(52, weekNum));
  const jan4 = new Date(Date.UTC(year, 0, 4, 12, 0, 0));
  const dow = jan4.getUTCDay() || 7;
  const week1Mon = new Date(jan4.getTime() - (dow - 1) * 86400000);
  const start = new Date(week1Mon.getTime() + (safeWeek - 1) * 7 * 86400000);
  const end = new Date(start.getTime() + 6 * 86400000);
  const months = [
    'ian', 'feb', 'mar', 'apr', 'mai', 'iun',
    'iul', 'aug', 'sep', 'oct', 'noi', 'dec',
  ];
  return `${start.getUTCDate()} ${months[start.getUTCMonth()]} – ${end.getUTCDate()} ${months[end.getUTCMonth()]}`;
}

export function resolveSeasonalName(rawName: string, season: SeasonRecord): string {
  if (rawName.includes('fruct_sezon')) {
    return `Fruct de sezon (${season.fruct_sezon})`;
  }
  if (rawName.includes('leguma_sezon')) {
    return `Legumă de sezon (${season.leguma_sezon})`;
  }
  return rawName;
}

export function normalizeIngredientNameForAggregation(
  rawName: string,
  season: SeasonRecord
): string {
  if (rawName.includes('fruct_sezon')) {
    return `Fruct de sezon (${season.fruct_sezon})`;
  }
  if (rawName.includes('leguma_sezon')) {
    return `Legumă de sezon (${season.leguma_sezon})`;
  }
  const lower = rawName.toLowerCase();
  if (lower.startsWith('albuș lichid pasteurizat')) return 'Albuș lichid pasteurizat';
  if (lower.startsWith('dovlecel')) return 'Dovlecel';
  if (lower.startsWith('fulgi de ovăz fini')) return 'Fulgi de ovăz fini';
  if (lower.startsWith('ulei de măsline extravirgin')) return 'Ulei de măsline extravirgin';
  if (lower.startsWith('broccoli')) return 'Broccoli';
  if (lower.startsWith('conopidă')) return 'Conopidă';
  if (lower.startsWith('ciuperci champignon')) return 'Ciuperci champignon';
  if (lower.startsWith('piept de pui dezosat')) return 'Piept de pui dezosat fără piele';
  if (lower.startsWith('piept de curcan')) return 'Piept de curcan';
  if (lower.startsWith('orez basmati')) return 'Orez basmati (crud)';
  if (lower.startsWith('paste integrale')) return 'Paste integrale (crude)';
  if (lower.startsWith('pâine integrală / secară')) return 'Pâine integrală / secară cu maia';
  return rawName;
}

export function formatQuantity(qty: number, unit: string): string {
  const rounded = Math.round(qty * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/0$/, '').replace('.', ',');
  if (unit === 'g' && rounded >= 1000) {
    const kg = (rounded / 1000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.\d)0$/, '$1')
      .replace('.', ',');
    return `${kg} kg (${formatted} g)`;
  }
  if (unit === 'ml' && rounded >= 1000) {
    const l = (rounded / 1000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.\d)0$/, '$1')
      .replace('.', ',');
    return `${l} L (${formatted} ml)`;
  }
  return `${formatted} ${unit}`;
}

export function formatShortQuantity(qty: number, unit: string): string {
  const rounded = Math.round(qty * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/0$/, '').replace('.', ',');
  return `${formatted} ${unit}`;
}

function shortMealLabel(title: string): string {
  const clean = title.split('(')[0].trim();
  if (clean.length <= 30) return clean;
  return `${clean.slice(0, 29).trim()}…`;
}

/** Per-Lot cooking servings (1 or 2 people) */
export function getEffectiveLotServings(
  weekNum: number,
  cycle: CycleId,
  prefs: NutritionPreferencesState
): 1 | 2 {
  const override = prefs.lotServingsOverrides[makeLotPrefKey(weekNum, cycle)];
  if (override === 1 || override === 2) return override;
  return prefs.globalServings;
}

/** Per-fast-meal servings (Mic Dejun / Gustare / Cină) */
export function getEffectiveFastMealServings(
  weekNum: number,
  dayKey: DayKey,
  slot: MealCategory,
  prefs: NutritionPreferencesState
): 1 | 2 {
  const override = prefs.mealServingsOverrides[makeSlotPrefKey(weekNum, dayKey, slot)];
  if (override === 1 || override === 2) return override;
  return prefs.globalServings;
}

/**
 * Default shopping cycle automatically opened on Tab "Listă" based on today's day:
 * - Sat / Sun / Mon -> Cycle A (Duminică: L–Mi)
 * - Tue / Wed / Thu / Fri -> Cycle B (Miercuri: J–D)
 */
export function getDefaultShoppingCycleForDay(dayKey: DayKey): CycleId {
  if (dayKey === 'sambata' || dayKey === 'duminica' || dayKey === 'luni') return 'A';
  return 'B';
}

/**
 * D-1 Preparation Card displayed at top of "Azi":
 * - Saturday evening (>=17:00) & all Sunday -> Pregătire Ciclul A (Luni–Miercuri) for NEXT week!
 * - Tuesday evening (>=17:00) & all Wednesday -> Pregătire Ciclul B (Joi–Duminică) for CURRENT week!
 */
export function getPrepBannerForDay(
  dayKey: DayKey,
  currentWeekNum: number,
  bucharestHour: number,
  prefs: NutritionPreferencesState
): PrepBannerInfo | null {
  const isPrepA = (dayKey === 'sambata' && bucharestHour >= 17) || dayKey === 'duminica';
  const isPrepB = (dayKey === 'marti' && bucharestHour >= 17) || dayKey === 'miercuri';

  if (!isPrepA && !isPrepB) return null;

  if (isPrepA) {
    const targetWeekNum = getNextWeekNumber(currentWeekNum);
    const plan = getRotationWeekPlan(targetWeekNum);
    const meal = MEALS_BY_ID[plan.lotA.mealId] || NUTRITION_MEALS[0];
    const servings = getEffectiveLotServings(targetWeekNum, 'A', prefs);
    const totalPortions = plan.lotA.portiiPer1Persoana * servings;
    const isCooked = Boolean(prefs.batchLotsChecked[makeLotPrefKey(targetWeekNum, 'A')]);
    const isSunday = dayKey === 'duminica';

    return {
      targetCycle: 'A',
      targetWeekNum,
      title: `Pregătire Ciclul A (Luni–Miercuri · S${targetWeekNum})`,
      subtitle: `${meal.titlu} · ${totalPortions} porții (${servings} pers.) — cumperi strict proaspăt pt. L–Mi, fără risipă.`,
      shopButtonLabel: 'Deschide Lista Proaspătă de Duminică',
      cookButtonLabel: isSunday
        ? `Vezi ce gătesc Azi — Lot A (3 zile)`
        : `Vezi ce gătesc mâine — Lot A (3 zile)`,
      lotMealTitle: meal.titlu,
      totalPortions,
      isCooked,
    };
  }

  const targetWeekNum = currentWeekNum;
  const plan = getRotationWeekPlan(targetWeekNum);
  const meal = MEALS_BY_ID[plan.lotB.mealId] || NUTRITION_MEALS[0];
  const servings = getEffectiveLotServings(targetWeekNum, 'B', prefs);
  const totalPortions = plan.lotB.portiiPer1Persoana * servings;
  const isCooked = Boolean(prefs.batchLotsChecked[makeLotPrefKey(targetWeekNum, 'B')]);
  const isWednesday = dayKey === 'miercuri';

  return {
    targetCycle: 'B',
    targetWeekNum,
    title: `Pregătire Ciclul B (Joi–Duminică · S${targetWeekNum})`,
    subtitle: `${meal.titlu} · ${totalPortions} porții (${servings} pers.) — cumperi strict proaspăt pt. J–D.`,
    shopButtonLabel: 'Deschide Lista Proaspătă de Miercuri',
    cookButtonLabel: isWednesday
      ? `Vezi ce gătesc Azi — Lot B (4 zile)`
      : `Vezi ce gătesc mâine — Lot B (4 zile)`,
    lotMealTitle: meal.titlu,
    totalPortions,
    isCooked,
  };
}

/**
 * Resolves the FIXED daily menu (NO Swap!) with strict Cycle A / Cycle B association.
 */
export function getResolvedDayPlan(
  weekNum: number,
  dayKey: DayKey,
  prefs: NutritionPreferencesState,
  season: SeasonRecord
): ResolvedDayPlan {
  const rotation = getRotationWeekPlan(weekNum);
  const sport = SPORT_PROGRAM[dayKey];
  const dayMeals = rotation.zile[dayKey];
  const cycle: CycleId = sport.ciclu;
  const cycleLot = cycle === 'A' ? rotation.lotA : rotation.lotB;
  const isCycleCooked = Boolean(prefs.batchLotsChecked[makeLotPrefKey(weekNum, cycle)]);

  const slots: ResolvedMealSlot[] = SLOT_ORDER.map((slot) => {
    // Lunch (`pranz`) is strictly enforced from the cycle's single Batch meal (lotA / lotB)
    const mealId = slot === 'pranz' ? cycleLot.mealId : dayMeals[slot];
    const meal = MEALS_BY_ID[mealId] || NUTRITION_MEALS[0];

    const servings: 1 | 2 =
      slot === 'pranz'
        ? getEffectiveLotServings(weekNum, cycle, prefs)
        : getEffectiveFastMealServings(weekNum, dayKey, slot, prefs);

    const ingredients: ResolvedIngredient[] = meal.ingredientePer1Persoana.map((ing) => {
      // STRICT RULE: Supplement doses (2 cupe protein powder) stay strictly 1 person!
      const lockedToSinglePerson = ing.raion === 'Suplimente';
      const multiplier = lockedToSinglePerson ? 1 : servings;
      return {
        rawName: ing.nume,
        displayName: resolveSeasonalName(ing.nume, season),
        normalizedName: normalizeIngredientNameForAggregation(ing.nume, season),
        baseQuantity: ing.cantitate,
        scaledQuantity: Math.round(ing.cantitate * multiplier * 100) / 100,
        unitate: ing.unitate,
        raion: (ing.raion as AisleName) || 'Cămară & Cereale',
        esteCamara: Boolean(ing.esteCamara),
        lockedToSinglePerson,
      };
    });

    const isLunchLot = slot === 'pranz';
    const cookedDayShort = cycle === 'A' ? 'Duminică' : 'Miercuri';
    const lotPortionLabel = isLunchLot
      ? `Din Lot ${cycle} (gătit ${cookedDayShort}) — Porția ${sport.portieLot}`
      : null;

    return {
      slot,
      slotLabel: SLOT_LABELS[slot],
      completionKey: SLOT_COMPLETION_KEYS[slot],
      meal,
      servings,
      lotCycle: isLunchLot ? cycle : null,
      lotPortionLabel,
      isLotCooked: isLunchLot && isCycleCooked,
      ingredients,
    };
  });

  const proteinMealSlots = slots.filter((s) => s.meal.continePudraProteica);

  // STRICT RULE: Dashboard macros ALWAYS remain strictly for 1 person!
  const totalMacros1Pers = slots.reduce(
    (acc, s) => ({
      kcal: acc.kcal + s.meal.macroPer1Persoana.kcal,
      proteina: acc.proteina + s.meal.macroPer1Persoana.proteina,
      carbohidrati: acc.carbohidrati + s.meal.macroPer1Persoana.carbohidrati,
      grasimiTotale:
        Math.round((acc.grasimiTotale + s.meal.macroPer1Persoana.grasimiTotale) * 10) / 10,
      grasimiSaturate:
        Math.round((acc.grasimiSaturate + s.meal.macroPer1Persoana.grasimiSaturate) * 10) / 10,
      fibre: Math.round((acc.fibre + s.meal.macroPer1Persoana.fibre) * 10) / 10,
    }),
    {
      kcal: 0,
      proteina: 0,
      carbohidrati: 0,
      grasimiTotale: 0,
      grasimiSaturate: 0,
      fibre: 0,
    }
  );

  return {
    weekNum,
    rotationWeekId: rotation.id,
    rotationWeekName: rotation.nume,
    dayKey,
    dayLabel: DAY_LABELS[dayKey],
    sport,
    season,
    slots,
    proteinMealSlots,
    totalMacros1Pers,
  };
}

function classifyBatchGroup(ing: AggregatedIngredient): 'meat' | 'side' | 'veg' {
  if (ing.aisle === 'Carne & Pește') return 'meat';
  const lower = ing.name.toLowerCase();
  if (
    lower.includes('cartof') ||
    lower.includes('orez') ||
    lower.includes('paste') ||
    lower.includes('quinoa') ||
    lower.includes('linte') ||
    lower.includes('fulgi de ovăz') ||
    lower.includes('pasată') ||
    lower.includes('ulei') ||
    ing.aisle === 'Cămară & Cereale' ||
    ing.aisle === 'Condimente & Ceai'
  ) {
    return 'side';
  }
  return 'veg';
}

/**
 * Computes the EXACT 2 Batch Cooking sessions for a week:
 * - Lot A (Duminică): 1 dish × 3 portions (1 pers) or 6 portions (2 pers) for Mon–Wed
 * - Lot B (Miercuri seara): 1 dish × 4 portions (1 pers) or 8 portions (2 pers) for Thu–Sun
 */
export function computeCycleBatchPlans(
  weekNum: number,
  prefs: NutritionPreferencesState,
  season: SeasonRecord
): [CycleBatchPlan, CycleBatchPlan] {
  const rotation = getRotationWeekPlan(weekNum);

  const buildLot = (cycle: CycleId): CycleBatchPlan => {
    const spec = cycle === 'A' ? rotation.lotA : rotation.lotB;
    const meal = MEALS_BY_ID[spec.mealId] || NUTRITION_MEALS[0];
    const servings = getEffectiveLotServings(weekNum, cycle, prefs);
    const totalPortions = spec.portiiPer1Persoana * servings;
    const isCooked = Boolean(prefs.batchLotsChecked[makeLotPrefKey(weekNum, cycle)]);

    const ingredients: ResolvedIngredient[] = meal.ingredientePer1Persoana.map((ing) => ({
      rawName: ing.nume,
      displayName: resolveSeasonalName(ing.nume, season),
      normalizedName: normalizeIngredientNameForAggregation(ing.nume, season),
      baseQuantity: ing.cantitate,
      scaledQuantity: Math.round(ing.cantitate * totalPortions * 100) / 100,
      unitate: ing.unitate,
      raion: (ing.raion as AisleName) || 'Cămară & Cereale',
      esteCamara: Boolean(ing.esteCamara),
      lockedToSinglePerson: false,
    }));

    const meats: AggregatedIngredient[] = [];
    const sidesAndBase: AggregatedIngredient[] = [];
    const vegetables: AggregatedIngredient[] = [];

    for (const ing of ingredients) {
      const agg: AggregatedIngredient = {
        key: `${ing.normalizedName.toLowerCase()}::${ing.unitate.toLowerCase()}`,
        name: ing.normalizedName,
        quantity: ing.scaledQuantity,
        unit: ing.unitate,
        aisle: ing.raion,
        esteCamara: ing.esteCamara,
        lockedToSinglePerson: false,
        usedFor: [`Lot ${cycle}`],
      };
      const grp = classifyBatchGroup(agg);
      if (grp === 'meat') meats.push(agg);
      else if (grp === 'side') sidesAndBase.push(agg);
      else vegetables.push(agg);
    }

    return {
      cycle,
      weekNum,
      lotLabel: `Lot ${cycle}`,
      title:
        cycle === 'A'
          ? `Duminică: Lot A — ${totalPortions} porții (Luni–Miercuri)`
          : `Miercuri seara: Lot B — ${totalPortions} porții (Joi–Duminică)`,
      subtitle:
        cycle === 'A'
          ? `Gătești o singură dată Duminică pentru primele 3 zile (${servings === 2 ? '2 persoane × 3 zile' : '1 persoană × 3 zile'})`
          : `Gătești o singură dată Miercuri seara pentru următoarele 4 zile (${servings === 2 ? '2 persoane × 4 zile' : '1 persoană × 4 zile'})`,
      cookDayLabel: spec.ziGatire,
      daysLabel:
        cycle === 'A' ? 'Luni, Marți, Miercuri' : 'Joi, Vineri, Sâmbătă, Duminică',
      daysCount: spec.portiiPer1Persoana,
      servings,
      totalPortions,
      meal,
      isCooked,
      ingredients,
      meats,
      sidesAndBase,
      vegetables,
    };
  };

  return [buildLot('A'), buildLot('B')];
}

/**
 * STRICT Anti-Waste Shopping List for Cycle A (Duminică -> L-Mi ONLY) or Cycle B (Miercuri -> J-D ONLY).
 * Splits strictly into:
 *   1) Fresh (`esteCamara === false`) with exact "Folosit pentru: ..." usage badges
 *   2) Pantry & Freezer (`esteCamara === true`) collapsible check-at-home section
 */
export function computeCycleShoppingPlan(
  weekNum: number,
  cycle: CycleId,
  prefs: NutritionPreferencesState,
  season: SeasonRecord
): CycleShoppingPlan {
  const days = CYCLE_DAYS[cycle];
  const rotation = getRotationWeekPlan(weekNum);
  const lotSpec = cycle === 'A' ? rotation.lotA : rotation.lotB;
  const lotMeal = MEALS_BY_ID[lotSpec.mealId] || NUTRITION_MEALS[0];
  const lotServings = getEffectiveLotServings(weekNum, cycle, prefs);
  const lotDaysTiny = days.map((d) => DAY_TINY_LABELS[d]).join(', ');
  const lotUsageLabel = `Lot ${cycle} — ${shortMealLabel(lotMeal.titlu)} (${lotDaysTiny})`;

  const freshMap = new Map<string, AggregatedIngredient>();
  const pantryMap = new Map<string, AggregatedIngredient>();

  for (const dayKey of days) {
    const dayPlan = getResolvedDayPlan(weekNum, dayKey, prefs, season);
    for (const slot of dayPlan.slots) {
      const usageTag =
        slot.slot === 'pranz'
          ? lotUsageLabel
          : `${shortMealLabel(slot.meal.titlu)} (${DAY_TINY_LABELS[dayKey]})`;

      for (const ing of slot.ingredients) {
        const targetMap = ing.esteCamara ? pantryMap : freshMap;
        const aggKey = `${ing.normalizedName.toLowerCase()}::${ing.unitate.toLowerCase()}`;
        const cur = targetMap.get(aggKey);
        if (cur) {
          cur.quantity = Math.round((cur.quantity + ing.scaledQuantity) * 100) / 100;
          if (!cur.usedFor.includes(usageTag)) cur.usedFor.push(usageTag);
        } else {
          targetMap.set(aggKey, {
            key: aggKey,
            name: ing.normalizedName,
            quantity: ing.scaledQuantity,
            unit: ing.unitate,
            aisle: ing.raion,
            esteCamara: ing.esteCamara,
            lockedToSinglePerson: ing.lockedToSinglePerson,
            usedFor: [usageTag],
          });
        }
      }
    }
  }

  const freshAll = Array.from(freshMap.values());
  const pantryAll = Array.from(pantryMap.values());

  const freshAisles = FRESH_AISLE_ORDER.map((aisle) => ({
    aisle,
    items: freshAll
      .filter((i) => i.aisle === aisle)
      .sort((a, b) => a.name.localeCompare(b.name, 'ro')),
  })).filter((g) => g.items.length > 0);

  const pantryAisles = PANTRY_AISLE_ORDER.map((aisle) => ({
    aisle,
    items: pantryAll
      .filter((i) => i.aisle === aisle)
      .sort((a, b) => a.name.localeCompare(b.name, 'ro')),
  })).filter((g) => g.items.length > 0);

  return {
    cycle,
    weekNum,
    title:
      cycle === 'A'
        ? 'Cumpărături Duminică (pt. Luni–Miercuri)'
        : 'Cumpărături Miercuri (pt. Joi–Duminică)',
    subtitle:
      cycle === 'A'
        ? `Strict pentru 3 zile (L–Mi) · include Lot A (${lotSpec.portiiPer1Persoana * lotServings} porții) + mesele rapide`
        : `Strict pentru 4 zile (J–D) · include Lot B (${lotSpec.portiiPer1Persoana * lotServings} porții) + mesele rapide`,
    shopDayLabel: cycle === 'A' ? 'Duminică' : 'Miercuri',
    coversLabel: cycle === 'A' ? 'Luni–Miercuri (3 zile)' : 'Joi–Duminică (4 zile)',
    lotMealTitle: lotMeal.titlu,
    lotServings,
    freshAisles,
    pantryAisles,
    freshCount: freshAll.length,
    pantryCount: pantryAll.length,
  };
}

/** 1-Tap Copy for Gemini on any daily meal card */
export function buildGeminiRecipePrompt(
  slot: ResolvedMealSlot,
  season: SeasonRecord
): string {
  const portionsText =
    slot.servings === 2 ? '2 persoane (porții duble pentru gătit)' : '1 persoană';
  const ingredientsLines = slot.ingredients
    .map((ing) => {
      const note = ing.lockedToSinglePerson && slot.servings === 2 ? ' [strict 1 pers.]' : '';
      return `- ${ing.displayName}: ${formatShortQuantity(ing.scaledQuantity, ing.unitate)}${note}`;
    })
    .join('\n');

  const modeNote = slot.lotPortionLabel
    ? `Notă: preparat Batch (${slot.lotPortionLabel}, rezistă 3–4 zile la frigider).`
    : `Notă: preparat rapid (~${slot.meal.timpMinute} min).`;

  return [
    `Dă-mi rețeta exactă, pas cu pas, clară și ușor de gătit pentru:`,
    `🍽️ ${slot.meal.titlu} (${portionsText} · Sezon: ${season.nume})`,
    ``,
    `Cum trebuie să arate: ${slot.meal.descriereVizuala}`,
    ``,
    `Ingrediente exacte (${portionsText}):`,
    ingredientsLines,
    ``,
    `Condimente: ${slot.meal.condimente.join(', ')}`,
    modeNote,
    ``,
    `Reguli obligatorii: digestie blândă (legume gătite moale, fără prăjeli, fără coji tari/nuci întregi), anti-LDL (uleiul de măsline extravirgin pus la final / gătire la cuptor, abur sau tigaie antiaderentă). Include timpi, temperaturi și sfaturi rapide.`,
  ].join('\n');
}

/** 1-Tap Copy for Gemini on an entire Batch Cooking Lot (3/6 or 4/8 portions) */
export function buildBatchLotGeminiPrompt(
  lot: CycleBatchPlan,
  season: SeasonRecord
): string {
  const ingredientsLines = lot.ingredients
    .map((i) => `- ${i.displayName}: ${formatQuantity(i.scaledQuantity, i.unitate)}`)
    .join('\n');

  return [
    `Dă-mi rețeta completă pas cu pas pentru sesiunea mea de Batch Cooking (${lot.lotLabel} · ${lot.cookDayLabel}):`,
    `🍲 ${lot.meal.titlu} — TOTAL ${lot.totalPortions} porții (${lot.daysLabel}, ${lot.servings} pers.) · Sezon: ${season.nume}`,
    ``,
    `Cum trebuie să arate: ${lot.meal.descriereVizuala}`,
    ``,
    `Ingrediente totale de pus în oală/tavă (${lot.totalPortions} porții):`,
    ingredientsLines,
    ``,
    `Condimente: ${lot.meal.condimente.join(', ')}`,
    ``,
    `Reguli obligatorii: digestie blândă (legume gătite moale, fără prăjeli), anti-LDL (uleiul de măsline extravirgin pus la final), plus sfaturi cum să porționez și să păstrez cele ${lot.totalPortions} caserole ca să rămână fragede ${lot.daysCount} zile la frigider.`,
  ].join('\n');
}

export function formatCycleShoppingAsText(
  plan: CycleShoppingPlan,
  rotationWeekName: string,
  season: SeasonRecord,
  checkedMap: Record<string, boolean>,
  manualItems: { name: string; aisle: FreshAisleName; checked: boolean }[],
  makeKey: (section: 'fresh' | 'pantry', itemKey: string) => string,
  includePantry = true
): string {
  const lines: string[] = [
    `🛒 ${plan.title}`,
    `Săptămâna ${plan.weekNum}/52 · ${rotationWeekName} · Sezon: ${season.nume}`,
    `Lot ${plan.cycle} (${plan.lotServings} pers.): ${plan.lotMealTitle}`,
    '',
    '=== DE CUMPĂRAT ACUM — PROASPĂT ===',
  ];

  for (const grp of plan.freshAisles) {
    lines.push(`▸ ${grp.aisle}`);
    for (const item of grp.items) {
      const done = Boolean(checkedMap[makeKey('fresh', item.key)]);
      lines.push(
        `  ${done ? '[x]' : '[ ]'} ${item.name} — ${formatQuantity(item.quantity, item.unit)} (${item.usedFor.join(', ')})`
      );
    }
    lines.push('');
  }

  if (manualItems.length > 0) {
    lines.push('▸ Adăugate manual');
    for (const m of manualItems) {
      lines.push(`  ${m.checked ? '[x]' : '[ ]'} ${m.name} (${m.aisle})`);
    }
    lines.push('');
  }

  if (includePantry && plan.pantryAisles.length > 0) {
    lines.push('=== VERIFICĂ ACASĂ (CĂMARĂ & CONGELATOR) ===');
    for (const grp of plan.pantryAisles) {
      lines.push(`▸ ${grp.aisle}`);
      for (const item of grp.items) {
        const done = Boolean(checkedMap[makeKey('pantry', item.key)]);
        lines.push(
          `  ${done ? '[x]' : '[ ]'} ${item.name} — ${formatQuantity(item.quantity, item.unit)}`
        );
      }
    }
  }

  return lines.join('\n').trim();
}

/** Nutritional snapshot for the optional Strength Day Boost (+160 kcal clean carbs) */
export const STRENGTH_BOOST_NUTRITION: LoggedMealNutrition = {
  mealId: 'BOOST_FORTA',
  title: 'Boost Carbohidrați Zi de Forță',
  slotLabel: 'Boost Forță',
  kcal: 160,
  proteina: 3,
  carbohidrati: 30,
  grasimiTotale: 3.5,
  grasimiSaturate: 0.6,
  fibre: 3.0,
};

/**
 * Resolves exact 1-person nutritional values for any meal completion key
 * ('nut_mic_dejun', 'nut_pranz', 'nut_gustare', 'nut_cina', 'nut_boost', or direct mealId)
 * on a given ISO date.
 */
export function resolveMealNutritionForKey(
  mealKey: string,
  isoDate: string
): LoggedMealNutrition | null {
  if (mealKey === 'nut_boost') return { ...STRENGTH_BOOST_NUTRITION };

  const direct = MEALS_BY_ID[mealKey];
  if (direct) {
    return {
      mealId: direct.id,
      title: direct.titlu,
      slotLabel: SLOT_LABELS[direct.categorie],
      kcal: direct.macroPer1Persoana.kcal,
      proteina: direct.macroPer1Persoana.proteina,
      carbohidrati: direct.macroPer1Persoana.carbohidrati,
      grasimiTotale: direct.macroPer1Persoana.grasimiTotale,
      grasimiSaturate: direct.macroPer1Persoana.grasimiSaturate,
      fibre: direct.macroPer1Persoana.fibre,
    };
  }

  const slotMap: Record<string, MealCategory> = {
    nut_mic_dejun: 'mic_dejun',
    nut_pranz: 'pranz',
    nut_gustare: 'gustare',
    nut_cina: 'cina',
  };
  const slot = slotMap[mealKey];
  if (!slot) return null;

  const weekNum = getWeekNumberOfYear(isoDate);
  const dayKey = getDayKeyFromISO(isoDate);
  const season = getSeasonForDate(isoDate);
  const dayPlan = getResolvedDayPlan(weekNum, dayKey, DEFAULT_NUTRITION_PREFS, season);
  const resolved = dayPlan.slots.find((s) => s.slot === slot);
  if (!resolved) return null;

  return {
    mealId: resolved.meal.id,
    title: resolved.meal.titlu,
    slotLabel: resolved.slotLabel,
    kcal: resolved.meal.macroPer1Persoana.kcal,
    proteina: resolved.meal.macroPer1Persoana.proteina,
    carbohidrati: resolved.meal.macroPer1Persoana.carbohidrati,
    grasimiTotale: resolved.meal.macroPer1Persoana.grasimiTotale,
    grasimiSaturate: resolved.meal.macroPer1Persoana.grasimiSaturate,
    fibre: resolved.meal.macroPer1Persoana.fibre,
  };
}

export interface DailyNutritionResolvedTotals {
  kcal: number;
  proteina: number;
  carbohidrati: number;
  grasimiTotale: number;
  grasimiSaturate: number;
  fibre: number;
  meals: LoggedMealNutrition[];
  hasData: boolean;
}

/**
 * Computes exact daily nutritional totals & per-meal breakdown for any DailyLog
 * (prefers saved `mealsNutritionLog`, seamlessly backfills from fixed plan if meals were
 * ticked before v2.1, or falls back to manual `caloriesEst`/`proteinGrams` if logged directly).
 */
export function resolveDailyNutritionSummary(
  log: DailyLog | undefined,
  isoDate: string
): DailyNutritionResolvedTotals {
  if (!log) {
    return {
      kcal: 0,
      proteina: 0,
      carbohidrati: 0,
      grasimiTotale: 0,
      grasimiSaturate: 0,
      fibre: 0,
      meals: [],
      hasData: false,
    };
  }

  const orderedKeys = ['nut_mic_dejun', 'nut_pranz', 'nut_gustare', 'nut_cina', 'nut_boost'];
  const map: Record<string, LoggedMealNutrition> = { ...(log.mealsNutritionLog || {}) };

  // Seamless backfill for meals checked before this update
  for (const k of log.mealsCompleted || []) {
    if (!map[k]) {
      const inferred = resolveMealNutritionForKey(k, isoDate);
      if (inferred) map[k] = inferred;
    }
  }

  const keysPresent = [
    ...orderedKeys.filter((k) => Boolean(map[k])),
    ...Object.keys(map).filter((k) => !orderedKeys.includes(k)),
  ];
  const meals = keysPresent.map((k) => map[k]);

  if (meals.length > 0) {
    const kcal = Math.round(meals.reduce((s, m) => s + m.kcal, 0));
    const proteina = Math.round(meals.reduce((s, m) => s + m.proteina, 0));
    const carbohidrati = Math.round(meals.reduce((s, m) => s + m.carbohidrati, 0));
    const grasimiTotale = Math.round(meals.reduce((s, m) => s + m.grasimiTotale, 0) * 10) / 10;
    const grasimiSaturate = Math.round(meals.reduce((s, m) => s + m.grasimiSaturate, 0) * 10) / 10;
    const fibre = Math.round(meals.reduce((s, m) => s + m.fibre, 0) * 10) / 10;
    return {
      kcal,
      proteina,
      carbohidrati,
      grasimiTotale,
      grasimiSaturate,
      fibre,
      meals,
      hasData: kcal > 0 || proteina > 0,
    };
  }

  const hasManual =
    (typeof log.caloriesEst === 'number' && log.caloriesEst > 0) ||
    (typeof log.proteinGrams === 'number' && log.proteinGrams > 0);

  return {
    kcal: log.caloriesEst || 0,
    proteina: log.proteinGrams || 0,
    carbohidrati: log.carbsGrams || 0,
    grasimiTotale: log.fatGrams || 0,
    grasimiSaturate: log.saturatedFatGrams || 0,
    fibre: log.fiberGrams || 0,
    meals: [],
    hasData: hasManual,
  };
}
