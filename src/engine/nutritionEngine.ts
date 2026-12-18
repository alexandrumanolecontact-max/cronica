import mealsJson from '../data/nutrition/meals.json';
import weeksJson from '../data/nutrition/weeks.json';
import seasonsJson from '../data/nutrition/seasons.json';
import supplementsJson from '../data/nutrition/supplementsAndGreger.json';
import { getDayOfWeekRo } from './cityEngine';
import { makeSlotPrefKey } from '../lib/nutritionStorage';
import type {
  AggregatedIngredient,
  AisleName,
  BatchLotKey,
  BatchLotSummary,
  BatchMealEntry,
  DayKey,
  GregerChecklistItem,
  MealCategory,
  MealRecord,
  NutritionPreferencesState,
  ResolvedDayPlan,
  ResolvedIngredient,
  ResolvedMealSlot,
  RotationWeekPlan,
  SeasonRecord,
  ShoppingTripKey,
  ShoppingTripSummary,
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

export const DAY_LABELS: Record<DayKey, string> = {
  luni: 'Luni',
  marti: 'Marți',
  miercuri: 'Miercuri',
  joi: 'Joi',
  vineri: 'Vineri',
  sambata: 'Sâmbătă',
  duminica: 'Duminică',
};

export const DAY_SHORT_LABELS: Record<DayKey, string> = {
  luni: 'Lun',
  marti: 'Mar',
  miercuri: 'Mie',
  joi: 'Joi',
  vineri: 'Vin',
  sambata: 'Sâm',
  duminica: 'Dum',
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

export const AISLE_ORDER: AisleName[] = [
  'Carne & Pește',
  'Lactate & Ouă',
  'Legume & Fructe',
  'Cămară & Cereale',
  'Condimente & Ceai',
  'Suplimente',
];

/** Map ISO date (YYYY-MM-DD) -> Romanian day key */
export function getDayKeyFromISO(isoDate: string): DayKey {
  const dow = getDayOfWeekRo(isoDate); // 1=Mon .. 7=Sun
  return DAY_ORDER[dow - 1] || 'luni';
}

/** ISO-8601 week number mapped into 1..52 strictly using UTC noon (timezone-safe!) */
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

/** Exact 4-week rotation formula requested: ((numarSaptamanaAn - 1) % 4) + 1 */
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

/** Estimate the seasonal month for any week 1..52 in the given year (default 2027) */
export function getSeasonForWeek(weekNum: number, year = 2027): SeasonRecord {
  const safeWeek = Math.max(1, Math.min(52, weekNum));
  // Jan 4 is always in ISO week 1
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
  const sStr = `${start.getUTCDate()} ${months[start.getUTCMonth()]}`;
  const eStr = `${end.getUTCDate()} ${months[end.getUTCMonth()]}`;
  return `${sStr} – ${eStr}`;
}

export function resolveSeasonalName(rawName: string, season: SeasonRecord): string {
  if (rawName.includes('fruct_sezon')) {
    return `Fruct de sezon (${season.nume}: ${season.fruct_sezon})`;
  }
  if (rawName.includes('leguma_sezon')) {
    return `Legumă de sezon (${season.nume}: ${season.leguma_sezon})`;
  }
  return rawName;
}

/**
 * Cleanly normalizes ingredient display variants so identical foods sum together
 * on Batch Cooking and Shopping Lists (e.g., "Dovlecel (ras în chiftele)" + "Dovlecel").
 */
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
  const rounded = Math.round(qty * 10) / 10;
  const formatted = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  if (unit === 'g' && rounded >= 1000) {
    const kg = (rounded / 1000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1').replace('.', ',');
    return `${kg} kg (${formatted} g)`;
  }
  if (unit === 'ml' && rounded >= 1000) {
    const l = (rounded / 1000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1').replace('.', ',');
    return `${l} L (${formatted} ml)`;
  }
  return `${formatted} ${unit}`;
}

export function formatShortQuantity(qty: number, unit: string): string {
  const rounded = Math.round(qty * 10) / 10;
  const formatted = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  return `${formatted} ${unit}`;
}

export function getEffectiveServings(
  weekNum: number,
  dayKey: DayKey,
  slot: MealCategory,
  prefs: NutritionPreferencesState
): { servings: 1 | 2; hasCustom: boolean } {
  const key = makeSlotPrefKey(weekNum, dayKey, slot);
  const override = prefs.mealServingsOverrides[key];
  if (override === 1 || override === 2) {
    return { servings: override, hasCustom: override !== prefs.globalServings };
  }
  return { servings: prefs.globalServings, hasCustom: false };
}

export function getSwapCandidates(slot: MealCategory, currentMeal: MealRecord): MealRecord[] {
  // On Saturdays pranz is C2 (cina category) and cina is P1/P3/P5 (pranz category).
  // Allow swapping within the meal's own category, plus for pranz/cina show the matching category cleanly.
  const primaryCat = currentMeal.categorie;
  const sameCat = NUTRITION_MEALS.filter((m) => m.categorie === primaryCat);
  if (slot !== primaryCat && (slot === 'pranz' || slot === 'cina')) {
    const slotCat = NUTRITION_MEALS.filter((m) => m.categorie === slot);
    return [...sameCat, ...slotCat];
  }
  return sameCat;
}

export function getResolvedDayPlan(
  weekNum: number,
  dayKey: DayKey,
  prefs: NutritionPreferencesState,
  season: SeasonRecord
): ResolvedDayPlan {
  const rotation = getRotationWeekPlan(weekNum);
  const sport = SPORT_PROGRAM[dayKey];
  const dayMeals = rotation.zile[dayKey];

  const slots: ResolvedMealSlot[] = SLOT_ORDER.map((slot) => {
    const defaultMealId = dayMeals[slot];
    const prefKey = makeSlotPrefKey(weekNum, dayKey, slot);
    const swappedId = prefs.mealSwaps[prefKey];
    const effectiveMeal =
      (swappedId && MEALS_BY_ID[swappedId]) || MEALS_BY_ID[defaultMealId] || NUTRITION_MEALS[0];
    const { servings, hasCustom } = getEffectiveServings(weekNum, dayKey, slot, prefs);

    const ingredients: ResolvedIngredient[] = effectiveMeal.ingredientePer1Persoana.map((ing) => {
      // STRICT RULE: Supplement doses (2 cupe protein powder) stay strictly 1 person!
      const lockedToSinglePerson = ing.raion === 'Suplimente';
      const multiplier = lockedToSinglePerson ? 1 : servings;
      return {
        rawName: ing.nume,
        displayName: resolveSeasonalName(ing.nume, season),
        normalizedName: normalizeIngredientNameForAggregation(ing.nume, season),
        baseQuantity: ing.cantitate,
        scaledQuantity: Math.round(ing.cantitate * multiplier * 10) / 10,
        unitate: ing.unitate,
        raion: (ing.raion as AisleName) || 'Cămară & Cereale',
        esteCamara: Boolean(ing.esteCamara),
        lockedToSinglePerson,
      };
    });

    const isBatch = effectiveMeal.tipGatire === 'Batch 3-4 zile';
    const batchLot: BatchLotKey | null = isBatch ? sport.lotBatch : null;

    return {
      slot,
      slotLabel: SLOT_LABELS[slot],
      completionKey: SLOT_COMPLETION_KEYS[slot],
      meal: effectiveMeal,
      defaultMealId,
      isSwapped: Boolean(swappedId && swappedId !== defaultMealId && MEALS_BY_ID[swappedId]),
      servings,
      hasCustomServings: hasCustom,
      batchLot,
      ingredients,
    };
  });

  const proteinMealSlots = slots.filter((s) => s.meal.continePudraProteica);

  // STRICT RULE: Dashboard macros ALWAYS remain strictly for 1 person (user's own intake)!
  const totalMacros1Pers = slots.reduce(
    (acc, s) => ({
      kcal: acc.kcal + s.meal.macroPer1Persoana.kcal,
      proteina: acc.proteina + s.meal.macroPer1Persoana.proteina,
      grasimiSaturate:
        Math.round((acc.grasimiSaturate + s.meal.macroPer1Persoana.grasimiSaturate) * 10) / 10,
    }),
    { kcal: 0, proteina: 0, grasimiSaturate: 0 }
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
    lower.includes('ouă') ||
    ing.aisle === 'Cămară & Cereale' ||
    ing.aisle === 'Condimente & Ceai' ||
    ing.aisle === 'Lactate & Ouă'
  ) {
    return 'side';
  }
  return 'veg';
}

export function computeBatchCookingPlan(
  weekNum: number,
  prefs: NutritionPreferencesState,
  season: SeasonRecord
): BatchLotSummary[] {
  const lotConfigs: {
    lotKey: BatchLotKey;
    title: string;
    subtitle: string;
    estimatedMinutes: number;
    days: DayKey[];
  }[] = [
    {
      lotKey: 'Lot A',
      title: 'Lotul A — Duminică (Luni–Miercuri)',
      subtitle: 'Gătești o singură dată la tavă / oală pentru primele 3 zile ale săptămânii',
      estimatedMinutes: 60,
      days: ['luni', 'marti', 'miercuri'],
    },
    {
      lotKey: 'Lot B',
      title: 'Lotul B — Miercuri seară (Joi–Sâmbătă)',
      subtitle: 'A doua sesiune scurtă la mijlocul săptămânii — proaspăt, fără congelare',
      estimatedMinutes: 45,
      days: ['joi', 'vineri', 'sambata'],
    },
    {
      lotKey: 'Proaspat',
      title: 'Duminică — Proaspăt în ziua respectivă',
      subtitle: 'Preparat de prânz gătit proaspăt duminica (opțional simultan cu Lotul A)',
      estimatedMinutes: 35,
      days: ['duminica'],
    },
  ];

  return lotConfigs
    .map((cfg) => {
      const mealMap = new Map<string, BatchMealEntry>();
      const ingMap = new Map<string, AggregatedIngredient>();
      const spiceSet = new Set<string>();

      for (const dayKey of cfg.days) {
        const dayPlan = getResolvedDayPlan(weekNum, dayKey, prefs, season);
        for (const slot of dayPlan.slots) {
          if (slot.meal.tipGatire !== 'Batch 3-4 zile') continue;

          // Aggregate meal occurrences
          const existingMeal = mealMap.get(slot.meal.id);
          const dayTag = `${DAY_SHORT_LABELS[dayKey]} (${slot.servings}×)`;
          if (existingMeal) {
            existingMeal.dayLabels.push(dayTag);
            existingMeal.totalPortions += slot.servings;
          } else {
            mealMap.set(slot.meal.id, {
              mealId: slot.meal.id,
              title: slot.meal.titlu,
              dayLabels: [dayTag],
              totalPortions: slot.servings,
              timeMinutes: slot.meal.timpMinute,
              spices: slot.meal.condimente,
            });
          }

          for (const sp of slot.meal.condimente) {
            spiceSet.add(sp);
          }

          // Aggregate scaled ingredients
          for (const ing of slot.ingredients) {
            const aggKey = `${ing.normalizedName.toLowerCase()}::${ing.unitate.toLowerCase()}`;
            const cur = ingMap.get(aggKey);
            if (cur) {
              cur.quantity = Math.round((cur.quantity + ing.scaledQuantity) * 10) / 10;
              if (!cur.sources.includes(slot.meal.id)) cur.sources.push(slot.meal.id);
            } else {
              ingMap.set(aggKey, {
                key: aggKey,
                name: ing.normalizedName,
                quantity: ing.scaledQuantity,
                unit: ing.unitate,
                aisle: ing.raion,
                esteCamara: ing.esteCamara,
                lockedToSinglePerson: ing.lockedToSinglePerson,
                sources: [slot.meal.id],
              });
            }
          }
        }
      }

      const allIngs = Array.from(ingMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'ro'));
      const meats: AggregatedIngredient[] = [];
      const sidesAndBase: AggregatedIngredient[] = [];
      const vegetables: AggregatedIngredient[] = [];

      for (const ing of allIngs) {
        const grp = classifyBatchGroup(ing);
        if (grp === 'meat') meats.push(ing);
        else if (grp === 'side') sidesAndBase.push(ing);
        else vegetables.push(ing);
      }

      return {
        lotKey: cfg.lotKey,
        title: cfg.title,
        subtitle: cfg.subtitle,
        estimatedMinutes: cfg.estimatedMinutes,
        meals: Array.from(mealMap.values()),
        meats,
        sidesAndBase,
        vegetables,
        spices: Array.from(spiceSet),
      };
    })
    .filter((lot) => lot.meals.length > 0);
}

export function computeShoppingLists(
  weekNum: number,
  prefs: NutritionPreferencesState,
  season: SeasonRecord
): Record<ShoppingTripKey, ShoppingTripSummary> {
  const buckets: Record<ShoppingTripKey, Map<string, AggregatedIngredient>> = {
    Duminica: new Map(),
    Miercuri: new Map(),
    Camara: new Map(),
  };

  for (const dayKey of DAY_ORDER) {
    const dayPlan = getResolvedDayPlan(weekNum, dayKey, prefs, season);
    const freshTrip: ShoppingTripKey = dayPlan.sport.sesiuneCumparaturi; // 'Duminica' or 'Miercuri'

    for (const slot of dayPlan.slots) {
      for (const ing of slot.ingredients) {
        const targetTrip: ShoppingTripKey = ing.esteCamara ? 'Camara' : freshTrip;
        const map = buckets[targetTrip];
        const aggKey = `${ing.normalizedName.toLowerCase()}::${ing.unitate.toLowerCase()}`;
        const cur = map.get(aggKey);
        if (cur) {
          cur.quantity = Math.round((cur.quantity + ing.scaledQuantity) * 10) / 10;
          if (!cur.sources.includes(DAY_SHORT_LABELS[dayKey])) {
            cur.sources.push(DAY_SHORT_LABELS[dayKey]);
          }
        } else {
          map.set(aggKey, {
            key: aggKey,
            name: ing.normalizedName,
            quantity: ing.scaledQuantity,
            unit: ing.unitate,
            aisle: ing.raion,
            esteCamara: ing.esteCamara,
            lockedToSinglePerson: ing.lockedToSinglePerson,
            sources: [DAY_SHORT_LABELS[dayKey]],
          });
        }
      }
    }
  }

  const buildSummary = (
    trip: ShoppingTripKey,
    title: string,
    subtitle: string
  ): ShoppingTripSummary => {
    const items = Array.from(buckets[trip].values());
    const aisles = AISLE_ORDER.map((aisle) => ({
      aisle,
      items: items
        .filter((i) => i.aisle === aisle)
        .sort((a, b) => a.name.localeCompare(b.name, 'ro')),
    })).filter((g) => g.items.length > 0);

    return {
      trip,
      title,
      subtitle,
      aisles,
      totalItemsCount: items.length,
    };
  };

  return {
    Duminica: buildSummary(
      'Duminica',
      'Drumul 1: Duminică (Luni–Miercuri)',
      'Ingrediente proaspete pentru primele 3 zile — Lidl & Carrefour'
    ),
    Miercuri: buildSummary(
      'Miercuri',
      'Drumul 2: Miercuri (Joi–Duminică)',
      'Ingrediente proaspete pentru a doua jumătate a săptămânii'
    ),
    Camara: buildSummary(
      'Camara',
      'Cămară & Congelator (Stoc 2–4 săptămâni)',
      'Consum estimat pe această săptămână — verifică ce ai deja acasă'
    ),
  };
}

/**
 * 1-Tap Copy for Gemini: produces a clean, complete Romanian recipe prompt
 * containing the meal title, visual description, exact 1x/2x scaled ingredients
 * with seasonal substitutions, spices, and digestive/anti-LDL cooking constraints.
 */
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

  const spicesLine = slot.meal.condimente.join(', ');
  const modeNote =
    slot.meal.tipGatire === 'Batch 3-4 zile'
      ? 'Notă: preparatul este gândit pentru Batch Cooking (rezistă 3-4 zile la frigider în caserole).'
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
    `Condimente: ${spicesLine}`,
    modeNote,
    ``,
    `Reguli obligatorii de gătire: digestie blândă (legume gătite moale, fără prăjeli, fără coji tari/nuci întregi), anti-LDL (uleiul de măsline extravirgin pus la final / gătire la cuptor, abur sau tigaie antiaderentă). Include timpi, temperaturi și sfaturi rapide ca să iasă foarte gustos.`,
  ].join('\n');
}

export function formatShoppingListAsText(
  weekNum: number,
  rotationWeekName: string,
  season: SeasonRecord,
  summary: ShoppingTripSummary,
  checkedMap: Record<string, boolean>,
  manualItems: { name: string; aisle: AisleName; checked: boolean }[],
  makeKey: (itemKey: string) => string
): string {
  const lines: string[] = [
    `🛒 ${summary.title}`,
    `Săptămâna ${weekNum}/52 · ${rotationWeekName} · Sezon: ${season.nume}`,
    '',
  ];

  for (const grp of summary.aisles) {
    lines.push(`▸ ${grp.aisle}`);
    for (const item of grp.items) {
      const done = Boolean(checkedMap[makeKey(item.key)]);
      const mark = done ? '[x]' : '[ ]';
      lines.push(`  ${mark} ${item.name} — ${formatQuantity(item.quantity, item.unit)}`);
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

  return lines.join('\n').trim();
}
