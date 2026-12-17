import type { CronicaState, DailyLog } from '../types/cronica';
import { DAILY_HABITS } from '../data/biblia2027';
import { addDaysISO, getDayOfWeekRo } from './cityEngine';

export interface PersonalInsight {
  id: string;
  category: 'somn' | 'energie' | 'productivitate' | 'sport' | 'hidratare' | 'ritm';
  title: string;
  headline: string;
  metricALabel: string;
  metricAValue: string;
  metricBLabel: string;
  metricBValue: string;
  deltaBadge: string;
  sampleSize: number;
  confidence: 'început' | 'relevant' | 'solid';
}

export interface WeekdayStat {
  dayIndex: number; // 1=Luni .. 7=Duminică
  dayShort: string;
  dayFull: string;
  sampleDays: number;
  avgHabitsPct: number;
  avgDeepWorkMin: number;
  avgWaterL: number;
  avgEnergy: number;
}

export interface InsightsReport {
  daysAnalyzed: number;
  maturity: 'collecting' | 'early' | 'solid';
  insights: PersonalInsight[];
  weekdayProfile: WeekdayStat[];
  topHeadline: string;
}

const WEEKDAYS = [
  { idx: 1, short: 'Lun', full: 'Luni' },
  { idx: 2, short: 'Mar', full: 'Marți' },
  { idx: 3, short: 'Mie', full: 'Miercuri' },
  { idx: 4, short: 'Joi', full: 'Joi' },
  { idx: 5, short: 'Vin', full: 'Vineri' },
  { idx: 6, short: 'Sâm', full: 'Sâmbătă' },
  { idx: 7, short: 'Dum', full: 'Duminică' },
];

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function confidenceFromN(n: number): 'început' | 'relevant' | 'solid' {
  if (n >= 30) return 'solid';
  if (n >= 12) return 'relevant';
  return 'început';
}

/**
 * Pure statistical correlation engine analyzing dailyLogs, workouts, deepWorkSessions,
 * and readingSessions to uncover real personal truths.
 */
export function computeInsights(state: CronicaState): InsightsReport {
  const logs = Object.values(state.dailyLogs).sort((a, b) => a.date.localeCompare(b.date));
  const daysAnalyzed = logs.length;
  const maturity: InsightsReport['maturity'] =
    daysAnalyzed >= 30 ? 'solid' : daysAnalyzed >= 10 ? 'early' : 'collecting';

  // Index deep work minutes, workouts, and reading pages by date
  const deepWorkByDate = new Map<string, number>();
  for (const dw of state.deepWorkSessions) {
    deepWorkByDate.set(dw.date, (deepWorkByDate.get(dw.date) || 0) + dw.durationMin);
  }
  const workoutDates = new Set<string>(state.workouts.map((w) => w.date));
  const pagesByDate = new Map<string, number>();
  for (const r of state.readingSessions) {
    pagesByDate.set(r.date, (pagesByDate.get(r.date) || 0) + r.pagesRead);
  }

  interface JoinedDay {
    log: DailyLog;
    dow: number;
    habitsCount: number;
    habitsPct: number;
    deepWorkMin: number;
    hadWorkout: boolean;
    pagesRead: number;
    morningAnchorDone: boolean;
    eveningDetoxDone: boolean;
  }

  const days: JoinedDay[] = logs.map((log) => {
    const habitsCount = DAILY_HABITS.filter((h) => log.habits[h.id]).length;
    const dwMin = deepWorkByDate.get(log.date) || (log.habits.deep_work ? 75 : 0);
    const hadWorkout = workoutDates.has(log.date) || Boolean(log.habits.workout_cardio);
    const pagesRead = pagesByDate.get(log.date) || (log.habits.reading_15min ? 12 : 0);
    const morningAnchorDone = Boolean(
      log.habits.back_routine && (log.habits.airplane_morning || log.habits.water_morning)
    );
    const eveningDetoxDone = Boolean(log.habits.phone_away_evening);

    return {
      log,
      dow: getDayOfWeekRo(log.date),
      habitsCount,
      habitsPct: Math.round((habitsCount / DAILY_HABITS.length) * 100),
      deepWorkMin: dwMin,
      hadWorkout,
      pagesRead,
      morningAnchorDone,
      eveningDetoxDone,
    };
  });

  const insights: PersonalInsight[] = [];

  // 1. Sleep >= 7.5h vs < 6.5h -> Deep Work minutes
  const goodSleep = days.filter((d) => (d.log.sleepHours || 0) >= 7.5);
  const shortSleep = days.filter((d) => (d.log.sleepHours || 0) > 0 && (d.log.sleepHours || 0) < 6.5);
  if (goodSleep.length >= 2 && shortSleep.length >= 2) {
    const a = Math.round(avg(goodSleep.map((d) => d.deepWorkMin)));
    const b = Math.round(avg(shortSleep.map((d) => d.deepWorkMin)));
    const diff = a - b;
    insights.push({
      id: 'sleep_vs_deepwork',
      category: 'somn',
      title: 'Somnul îți alimentează focusul',
      headline: `Când dormi ≥ 7.5h, faci în medie ${a} min Deep Work; sub 6.5h scazi la ${b} min.`,
      metricALabel: 'Somn ≥ 7.5h',
      metricAValue: `${a} min/zi`,
      metricBLabel: 'Somn < 6.5h',
      metricBValue: `${b} min/zi`,
      deltaBadge: `${diff >= 0 ? '+' : ''}${diff} min`,
      sampleSize: goodSleep.length + shortSleep.length,
      confidence: confidenceFromN(goodSleep.length + shortSleep.length),
    });
  }

  // 2. Morning Anchor (Back + Water/No Phone) -> Energy Score (1–10)
  const energyDays = days.filter((d) => (d.log.energyScore || 0) > 0);
  const withMorning = energyDays.filter((d) => d.morningAnchorDone);
  const withoutMorning = energyDays.filter((d) => !d.morningAnchorDone);
  if (withMorning.length >= 2 && withoutMorning.length >= 2) {
    const a = Number(avg(withMorning.map((d) => d.log.energyScore || 0)).toFixed(1));
    const b = Number(avg(withoutMorning.map((d) => d.log.energyScore || 0)).toFixed(1));
    const diff = Number((a - b).toFixed(1));
    insights.push({
      id: 'morning_vs_energy',
      category: 'energie',
      title: 'Ancora de dimineață îți ridică energia',
      headline: `În zilele cu rutină matinală (apă + spate/fără telefon), energia medie e ${a} vs. ${b} fără rutină.`,
      metricALabel: 'Cu rutină dimineața',
      metricAValue: `${a} / 10`,
      metricBLabel: 'Fără rutină',
      metricBValue: `${b} / 10`,
      deltaBadge: `${diff >= 0 ? '+' : ''}${diff} pct`,
      sampleSize: energyDays.length,
      confidence: confidenceFromN(energyDays.length),
    });
  }

  // 3. Workout Days -> Energy & Sleep Quality
  const wWith = energyDays.filter((d) => d.hadWorkout);
  const wWithout = energyDays.filter((d) => !d.hadWorkout);
  if (wWith.length >= 2 && wWithout.length >= 2) {
    const a = Number(avg(wWith.map((d) => d.log.energyScore || 0)).toFixed(1));
    const b = Number(avg(wWithout.map((d) => d.log.energyScore || 0)).toFixed(1));
    const diff = Number((a - b).toFixed(1));
    insights.push({
      id: 'workout_vs_energy',
      category: 'sport',
      title: 'Mișcarea creează energie, nu o consumă',
      headline: `În zilele cu antrenament sau mers pe bandă, energia ta medie este ${a}/10 față de ${b}/10 în zilele sedentare.`,
      metricALabel: 'Zi cu antrenament',
      metricAValue: `${a} / 10`,
      metricBLabel: 'Fără antrenament',
      metricBValue: `${b} / 10`,
      deltaBadge: `${diff >= 0 ? '+' : ''}${diff} pct`,
      sampleSize: wWith.length + wWithout.length,
      confidence: confidenceFromN(wWith.length + wWithout.length),
    });
  }

  // 4. Evening Phone Detox (21:30) -> Reading Pages & Sleep Hours
  const detoxYes = days.filter((d) => d.eveningDetoxDone);
  const detoxNo = days.filter((d) => !d.eveningDetoxDone);
  if (detoxYes.length >= 2 && detoxNo.length >= 2) {
    const pYes = Math.round(avg(detoxYes.map((d) => d.pagesRead)));
    const pNo = Math.round(avg(detoxNo.map((d) => d.pagesRead)));
    const sYes = Number(
      avg(detoxYes.filter((d) => d.log.sleepHours).map((d) => d.log.sleepHours || 0)).toFixed(1)
    );
    const sNo = Number(
      avg(detoxNo.filter((d) => d.log.sleepHours).map((d) => d.log.sleepHours || 0)).toFixed(1)
    );
    insights.push({
      id: 'detox_vs_reading',
      category: 'somn',
      title: 'Telefonul în altă cameră multiplică lectura',
      headline: `Când lași telefonul la 21:30, citești în medie ${pYes} pagini (vs. ${pNo} pagini)${
        sYes > 0 && sNo > 0 ? ` și dormi ${sYes}h față de ${sNo}h.` : '.'
      }`,
      metricALabel: 'Telefon departe 21:30',
      metricAValue: `${pYes} pag/seară`,
      metricBLabel: 'Cu telefon în pat',
      metricBValue: `${pNo} pag/seară`,
      deltaBadge: `+${Math.max(0, pYes - pNo)} pag.`,
      sampleSize: days.length,
      confidence: confidenceFromN(days.length),
    });
  }

  // 5. Hydration >= 2.0L -> Habit Completion Rate
  const hydHigh = days.filter((d) => d.log.waterMl >= 2000);
  const hydLow = days.filter((d) => d.log.waterMl < 1500);
  if (hydHigh.length >= 2 && hydLow.length >= 2) {
    const a = Math.round(avg(hydHigh.map((d) => d.habitsPct)));
    const b = Math.round(avg(hydLow.map((d) => d.habitsPct)));
    insights.push({
      id: 'water_vs_consistency',
      category: 'hidratare',
      title: 'Hidratarea este „piesa de domino” a zilei',
      headline: `Când atingi ≥ 2.0 L de lichide, respecți ${a}% din obiceiurile zilei, față de doar ${b}% în zilele sub 1.5 L.`,
      metricALabel: 'Lichide ≥ 2.0 L',
      metricAValue: `${a}% obiceiuri`,
      metricBLabel: 'Lichide < 1.5 L',
      metricBValue: `${b}% obiceiuri`,
      deltaBadge: `+${a - b}%`,
      sampleSize: hydHigh.length + hydLow.length,
      confidence: confidenceFromN(hydHigh.length + hydLow.length),
    });
  }

  // 6. Weekday Rhythm Analysis (Best productive days + Weakest hydration day)
  const weekdayProfile: WeekdayStat[] = WEEKDAYS.map((w) => {
    const subset = days.filter((d) => d.dow === w.idx);
    const eSubset = subset.filter((d) => (d.log.energyScore || 0) > 0);
    return {
      dayIndex: w.idx,
      dayShort: w.short,
      dayFull: w.full,
      sampleDays: subset.length,
      avgHabitsPct: Math.round(avg(subset.map((d) => d.habitsPct))),
      avgDeepWorkMin: Math.round(avg(subset.map((d) => d.deepWorkMin))),
      avgWaterL: Number((avg(subset.map((d) => d.log.waterMl)) / 1000).toFixed(2)),
      avgEnergy: Number(avg(eSubset.map((d) => d.log.energyScore || 0)).toFixed(1)),
    };
  });

  const populatedDays = weekdayProfile.filter((w) => w.sampleDays >= 2);
  if (populatedDays.length >= 4) {
    const byProd = [...populatedDays].sort(
      (a, b) => b.avgDeepWorkMin + b.avgHabitsPct - (a.avgDeepWorkMin + a.avgHabitsPct)
    );
    const byWater = [...populatedDays].sort((a, b) => a.avgWaterL - b.avgWaterL);
    const top1 = byProd[0];
    const top2 = byProd[1];
    const weakestWater = byWater[0];

    insights.push({
      id: 'weekday_rhythm',
      category: 'ritm',
      title: 'Ritmul tău săptămânal real',
      headline: `Cele mai productive zile ale tale sunt ${top1.dayFull} și ${top2.dayFull} (${top1.avgDeepWorkMin} min Deep Work); ${weakestWater.dayFull} ai cea mai mare rată de scădere la apă (${weakestWater.avgWaterL} L).`,
      metricALabel: `Vârf: ${top1.dayShort} & ${top2.dayShort}`,
      metricAValue: `${top1.avgHabitsPct}% obiceiuri`,
      metricBLabel: `Atenție: ${weakestWater.dayFull}`,
      metricBValue: `${weakestWater.avgWaterL} L apă`,
      deltaBadge: `${top1.dayShort}/${top2.dayShort}`,
      sampleSize: daysAnalyzed,
      confidence: confidenceFromN(daysAnalyzed),
    });
  }

  const topHeadline =
    insights[0]?.headline ||
    `Ai ${daysAnalyzed} ${daysAnalyzed === 1 ? 'zi înregistrată' : 'zile înregistrate'}. Continuă să notezi somnul, energia și obiceiurile — de la 10–14 zile apar primele tale corelații reale.`;

  return {
    daysAnalyzed,
    maturity,
    insights,
    weekdayProfile,
    topHeadline,
  };
}

/**
 * Generates a realistic 60-day synthetic dataset strictly for previewing how the Insights Engine
 * works before the user has collected 60 days of real logs.
 */
export function build60DayInsightsDemoState(baseState: CronicaState): CronicaState {
  const start = '2027-01-04';
  const dailyLogs: Record<string, DailyLog> = {};
  const deepWorkSessions = [...baseState.deepWorkSessions];
  const readingSessions = [...baseState.readingSessions];
  const workouts = [...baseState.workouts];

  for (let i = 0; i < 60; i++) {
    const date = addDaysISO(start, i);
    const dow = getDayOfWeekRo(date); // 1..7
    const isStrongDay = dow === 2 || dow === 4 || (dow <= 5 && i % 4 !== 0);
    const isSunday = dow === 7;
    const goodSleep = isStrongDay || i % 3 !== 0;
    const sleepHours = goodSleep ? (i % 2 === 0 ? 8.1 : 7.7) : 6.1;
    const morningDone = goodSleep && !isSunday;
    const detoxDone = goodSleep && i % 5 !== 0;
    const waterMl = isSunday ? 1750 : goodSleep ? 2750 : 1900;
    const energy = morningDone ? (isStrongDay ? 8 : 9) : 6;
    const dwMin = goodSleep ? (dow === 2 || dow === 4 ? 95 : 75) : 25;
    const pages = detoxDone ? 22 : 6;
    const didWorkout = dow <= 5 && i % 6 !== 0;

    dailyLogs[date] = {
      date,
      planMode: isSunday ? 'B' : 'A',
      habits: {
        water_morning: morningDone,
        back_routine: morningDone,
        airplane_morning: morningDone,
        menu_respected: !isSunday,
        no_junk: true,
        water_full: waterMl >= 2000,
        workout_cardio: didWorkout,
        deep_work: dwMin >= 45,
        phone_away_evening: detoxDone,
        evening_skincare: true,
        reading_15min: pages >= 15,
      },
      waterMl,
      gregerItems: ['flaxseed', 'oats', 'berries'],
      mealsCompleted: ['masa1', 'masa2', 'masa3'],
      sleepHours,
      sleepQuality: goodSleep ? 4 : 2,
      energyScore: energy,
      updatedAt: date,
    };

    if (dwMin > 0) {
      deepWorkSessions.push({
        id: `ins-dw-${i}`,
        date,
        category: 'fotografie',
        durationMin: dwMin,
        goal: 'Outreach & portofoliu Iași',
        completed: true,
        createdAt: date,
      });
    }
    if (pages > 0) {
      readingSessions.push({
        id: `ins-r-${i}`,
        bookId: 'book-greger-how-not-to-die',
        bookTitle: 'Cum să nu mori',
        date,
        pagesRead: pages,
        durationMin: Math.round(pages * 1.1),
      });
    }
    if (didWorkout) {
      workouts.push({
        id: `ins-w-${i}`,
        date,
        templateId: dow % 2 === 1 ? 'upper_a' : 'lower_a',
        title: dow % 2 === 1 ? 'Upper A' : 'Lower A',
        durationMin: 48,
        totalVolumeKg: 2800,
        kneePainFree: true,
        exercises: [],
        createdAt: date,
      });
    }
  }

  return {
    ...baseState,
    dailyLogs,
    deepWorkSessions,
    readingSessions,
    workouts,
  };
}
