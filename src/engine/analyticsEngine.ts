import type {
  ActivityEvent,
  BodyMeasurement,
  CityComputation,
  CronicaState,
  DailyLog,
} from '../types/cronica';
import { DAILY_HABITS } from '../data/biblia2027';
import { addDaysISO, computeCityState, getDayOfWeekRo, getTodayISO, isDaySuccessful } from './cityEngine';
import { resolveDailyNutritionSummary } from './nutritionEngine';

export type StatsPeriod = '7d' | '30d' | '90d' | '365d';

export interface PeriodKpi {
  current: number;
  previous: number;
  deltaPct: number | null; // null when previous == 0 and current == 0
  deltaAbs: number;
}

export interface RpgAttribute {
  key: 'STR' | 'INT' | 'VIT' | 'WIL' | 'GLD' | 'CHA';
  label: string;
  fullName: string;
  score: number; // 0..100
  detail: string;
  color: string;
}

export interface DailySeriesPoint {
  date: string;
  shortLabel: string;
  habitsDone: number;
  habitsPct: number;
  waterL: number;
  sleepHours: number | null;
  workoutVolumeKg: number;
  pagesRead: number;
  deepWorkMin: number;
  xpEarned: number;
  energyScore: number | null;
  moodScore: number | null;
  stressScore: number | null;
  backPainScore: number | null;
  kneeComfortScore: number | null;
  digestionScore: number | null;
  screenTimeMin: number | null;
  stepsCount: number | null;
  caloriesEst: number | null;
  proteinGrams: number | null;
  carbsGrams: number | null;
  fatGrams: number | null;
  saturatedFatGrams: number | null;
  fiberGrams: number | null;
}

export interface VolumeBucket {
  label: string;
  tonnageKg: number;
  pages: number;
  deepWorkHours: number;
  waterL: number;
  habitsPct: number;
  stepsAvg: number;
  screenMinAvg: number;
  incomeRon: number;
  xpEarned: number;
}

export interface WeekdayStat {
  dayNum: number; // 1..7
  label: string;
  avgHabitsPct: number;
  avgDeepWorkMin: number;
  workoutsCount: number;
  avgWaterL: number;
}

export interface HourlyActivityBucket {
  hour: number; // 0..23
  label: string;
  events: number;
  xp: number;
}

export interface HeatmapCell {
  date: string;
  habitsDone: number;
  success: boolean;
  planMode?: 'A' | 'B';
  level: 0 | 1 | 2 | 3 | 4;
}

export interface BodyTrendPoint {
  date: string;
  shortDate: string;
  weightKg?: number;
  waistCm?: number;
  bodyFatPct?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  ldlCholesterol?: number;
  restingHr?: number;
  glucoseMgDl?: number;
}

export interface PeriodAnalyticsReport {
  period: StatsPeriod;
  periodDays: number;
  startDate: string;
  endDate: string;
  prevStartDate: string;
  prevEndDate: string;

  // RPG Character Sheet
  rpgAttributes: RpgAttribute[];
  powerScore: number; // 0..600
  characterRank: string;

  // Period-over-Period KPIs
  kpis: {
    habitsPct: PeriodKpi;
    successfulDays: PeriodKpi;
    waterTotalL: PeriodKpi;
    waterAvgL: PeriodKpi;
    tonnageKg: PeriodKpi;
    workoutsCount: PeriodKpi;
    pagesRead: PeriodKpi;
    readingSpeedPph: number;
    deepWorkHours: PeriodKpi;
    incomeRon: PeriodKpi;
    houseSavingsRon: PeriodKpi;
    avgSleepHours: PeriodKpi;
    avgEnergy: PeriodKpi;
    avgMood: PeriodKpi;
    avgStress: PeriodKpi;
    avgBackPain: PeriodKpi;
    avgKneeComfort: PeriodKpi;
    avgDigestion: PeriodKpi;
    avgScreenMin: PeriodKpi;
    avgSteps: PeriodKpi;
    avgCaloriesKcal: PeriodKpi;
    avgProteinG: PeriodKpi;
    avgCarbsG: PeriodKpi;
    avgFatG: PeriodKpi;
    avgSatFatG: PeriodKpi;
    avgFiberG: PeriodKpi;
    mealsLoggedCount: PeriodKpi;
    totalEventsCount: PeriodKpi;
    totalXpPeriod: PeriodKpi;
  };

  // Charts datasets
  dailySeries: DailySeriesPoint[];
  volumeBuckets: VolumeBucket[];
  weekdayRhythm: WeekdayStat[];
  hourlyActivity: HourlyActivityBucket[];
  peakHour: number | null;
  bestWeekday: string | null;
  heatmapDays: HeatmapCell[];
  bodySeries: BodyTrendPoint[];
  topDayTags: { tag: string; count: number }[];
  recentEvents: ActivityEvent[];
}

const WEEKDAY_SHORT = ['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'];
const MONTH_SHORT_RO = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Noi', 'Dec'];

function periodToDays(period: StatsPeriod): number {
  if (period === '7d') return 7;
  if (period === '30d') return 30;
  if (period === '90d') return 90;
  return 365;
}

function makeKpi(current: number, previous: number, decimals = 1): PeriodKpi {
  const c = Number(current.toFixed(decimals));
  const p = Number(previous.toFixed(decimals));
  const deltaAbs = Number((c - p).toFixed(decimals));
  let deltaPct: number | null = null;
  if (p > 0) {
    deltaPct = Math.round(((c - p) / p) * 100);
  } else if (c > 0) {
    deltaPct = 100;
  }
  return { current: c, previous: p, deltaPct, deltaAbs };
}

function avgOrZero(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

interface WindowTotals {
  habitsPct: number;
  successfulDays: number;
  waterTotalL: number;
  waterAvgL: number;
  tonnageKg: number;
  workoutsCount: number;
  pagesRead: number;
  readingMinutes: number;
  deepWorkHours: number;
  incomeRon: number;
  houseSavingsRon: number;
  avgSleepHours: number;
  avgEnergy: number;
  avgMood: number;
  avgStress: number;
  avgBackPain: number;
  avgKneeComfort: number;
  avgDigestion: number;
  avgScreenMin: number;
  avgSteps: number;
  avgCaloriesKcal: number;
  avgProteinG: number;
  avgCarbsG: number;
  avgFatG: number;
  avgSatFatG: number;
  avgFiberG: number;
  mealsLoggedCount: number;
  totalEventsCount: number;
  totalXpPeriod: number;
}

function aggregateWindow(
  state: CronicaState,
  startDate: string,
  endDate: string,
  spanDays: number
): WindowTotals {
  let habitsDoneTotal = 0;
  let loggedDays = 0;
  let successfulDays = 0;
  let waterMlTotal = 0;
  const sleeps: number[] = [];
  const energies: number[] = [];
  const moods: number[] = [];
  const stresses: number[] = [];
  const backPains: number[] = [];
  const knees: number[] = [];
  const digestions: number[] = [];
  const screens: number[] = [];
  const steps: number[] = [];
  const caloriesList: number[] = [];
  const proteins: number[] = [];
  const carbsList: number[] = [];
  const fatsList: number[] = [];
  const satFatsList: number[] = [];
  const fibersList: number[] = [];
  let mealsLoggedCount = 0;

  for (const log of Object.values(state.dailyLogs)) {
    if (log.date < startDate || log.date > endDate) continue;
    loggedDays++;
    const done = DAILY_HABITS.filter((h) => log.habits[h.id]).length;
    habitsDoneTotal += done;
    if (isDaySuccessful(log)) successfulDays++;
    waterMlTotal += log.waterMl || 0;
    if (typeof log.sleepHours === 'number' && log.sleepHours > 0) sleeps.push(log.sleepHours);
    if (typeof log.energyScore === 'number') energies.push(log.energyScore);
    if (typeof log.moodScore === 'number') moods.push(log.moodScore);
    if (typeof log.stressScore === 'number') stresses.push(log.stressScore);
    if (typeof log.backPainScore === 'number') backPains.push(log.backPainScore);
    if (typeof log.kneeComfortScore === 'number') knees.push(log.kneeComfortScore);
    if (typeof log.digestionScore === 'number') digestions.push(log.digestionScore);
    if (typeof log.screenTimeMin === 'number') screens.push(log.screenTimeMin);
    if (typeof log.stepsCount === 'number' && log.stepsCount > 0) steps.push(log.stepsCount);

    mealsLoggedCount += (log.mealsCompleted || []).length;
    const nut = resolveDailyNutritionSummary(log, log.date);
    if (nut.hasData) {
      if (nut.kcal > 0) caloriesList.push(nut.kcal);
      if (nut.proteina > 0) proteins.push(nut.proteina);
      if (nut.carbohidrati > 0) carbsList.push(nut.carbohidrati);
      if (nut.grasimiTotale > 0) fatsList.push(nut.grasimiTotale);
      if (nut.grasimiSaturate > 0) satFatsList.push(nut.grasimiSaturate);
      if (nut.fibre > 0) fibersList.push(nut.fibre);
    }
  }

  const wWorkouts = state.workouts.filter((w) => w.date >= startDate && w.date <= endDate);
  const tonnageKg = wWorkouts.reduce((s, w) => s + (w.totalVolumeKg || 0), 0);

  const wReads = state.readingSessions.filter((r) => r.date >= startDate && r.date <= endDate);
  const pagesRead = wReads.reduce((s, r) => s + r.pagesRead, 0);
  const readingMinutes = wReads.reduce((s, r) => s + (r.durationMin || 0), 0);

  const wDw = state.deepWorkSessions.filter((d) => d.date >= startDate && d.date <= endDate);
  const deepWorkMin = wDw.reduce((s, d) => s + d.durationMin, 0);

  const wFin = state.financialEntries.filter((f) => f.date >= startDate && f.date <= endDate);
  const incomeRon = wFin
    .filter((f) => f.type === 'venit_foto' || f.type === 'venit_qa' || f.type === 'venit_altul')
    .reduce((s, f) => s + f.amountRon, 0);
  const houseSavingsRon = wFin
    .filter((f) => f.type === 'economii_casa')
    .reduce((s, f) => s + f.amountRon, 0);

  const wEvents = (state.activityEvents || []).filter(
    (ev) => ev.date >= startDate && ev.date <= endDate
  );

  // XP estimate combines activity_events OR deterministic activity formula if older logs predate v7
  const derivedXp = Math.round(
    habitsDoneTotal * 14 +
      wWorkouts.length * 55 +
      tonnageKg * 0.015 +
      pagesRead * 1.6 +
      deepWorkMin * 0.65 +
      (waterMlTotal / 1000) * 7
  );
  const eventXp = wEvents.reduce((s, e) => s + (e.xpDelta || 0), 0);

  const denomDays = Math.max(1, loggedDays > 0 ? Math.min(spanDays, Math.max(loggedDays, 1)) : spanDays);
  const habitsPct = loggedDays > 0 ? (habitsDoneTotal / (loggedDays * DAILY_HABITS.length)) * 100 : 0;

  return {
    habitsPct,
    successfulDays,
    waterTotalL: waterMlTotal / 1000,
    waterAvgL: waterMlTotal / 1000 / denomDays,
    tonnageKg,
    workoutsCount: wWorkouts.length,
    pagesRead,
    readingMinutes,
    deepWorkHours: deepWorkMin / 60,
    incomeRon,
    houseSavingsRon,
    avgSleepHours: avgOrZero(sleeps),
    avgEnergy: avgOrZero(energies),
    avgMood: avgOrZero(moods),
    avgStress: avgOrZero(stresses),
    avgBackPain: avgOrZero(backPains),
    avgKneeComfort: avgOrZero(knees),
    avgDigestion: avgOrZero(digestions),
    avgScreenMin: avgOrZero(screens),
    avgSteps: avgOrZero(steps),
    avgCaloriesKcal: avgOrZero(caloriesList),
    avgProteinG: avgOrZero(proteins),
    avgCarbsG: avgOrZero(carbsList),
    avgFatG: avgOrZero(fatsList),
    avgSatFatG: avgOrZero(satFatsList),
    avgFiberG: avgOrZero(fibersList),
    mealsLoggedCount,
    totalEventsCount: wEvents.length,
    totalXpPeriod: Math.max(derivedXp, eventXp),
  };
}

function resolveRank(power: number): string {
  if (power >= 480) return 'Legendă a Carpaților';
  if (power >= 380) return 'Arhitect Imperial';
  if (power >= 280) return 'Cavaler al Cetății';
  if (power >= 180) return 'Meșter al Văii';
  if (power >= 90) return 'Cercetaș Disciplinat';
  return 'Învățăcel al Poienii';
}

export function computePeriodAnalytics(
  state: CronicaState,
  city: CityComputation,
  period: StatsPeriod,
  referenceDate?: string
): PeriodAnalyticsReport {
  const endDate = referenceDate || getTodayISO();
  const periodDays = periodToDays(period);
  const startDate = addDaysISO(endDate, -(periodDays - 1));
  const prevEndDate = addDaysISO(startDate, -1);
  const prevStartDate = addDaysISO(prevEndDate, -(periodDays - 1));

  const cur = aggregateWindow(state, startDate, endDate, periodDays);
  const prev = aggregateWindow(state, prevStartDate, prevEndDate, periodDays);

  // Pre-index workouts, reading, deep work, finances by date for O(1) series building
  const wrkByDate = new Map<string, { vol: number; count: number }>();
  for (const w of state.workouts) {
    const rec = wrkByDate.get(w.date) || { vol: 0, count: 0 };
    rec.vol += w.totalVolumeKg || 0;
    rec.count += 1;
    wrkByDate.set(w.date, rec);
  }

  const pagesByDate = new Map<string, number>();
  for (const r of state.readingSessions) {
    pagesByDate.set(r.date, (pagesByDate.get(r.date) || 0) + r.pagesRead);
  }

  const dwByDate = new Map<string, number>();
  for (const d of state.deepWorkSessions) {
    dwByDate.set(d.date, (dwByDate.get(d.date) || 0) + d.durationMin);
  }

  const incByDate = new Map<string, number>();
  for (const f of state.financialEntries) {
    if (f.type === 'venit_foto' || f.type === 'venit_qa' || f.type === 'venit_altul') {
      incByDate.set(f.date, (incByDate.get(f.date) || 0) + f.amountRon);
    }
  }

  // Daily series (cap display granularity cleanly at 90 points for 90d, 30 for 30d, 7 for 7d; for 365d take last 60 days for daily chart & 12 monthly buckets for volume)
  const dailyChartSpan = Math.min(periodDays, 60);
  const dailyStart = addDaysISO(endDate, -(dailyChartSpan - 1));
  const dailySeries: DailySeriesPoint[] = [];

  for (let i = 0; i < dailyChartSpan; i++) {
    const d = addDaysISO(dailyStart, i);
    const log: DailyLog | undefined = state.dailyLogs[d];
    const habitsDone = log ? DAILY_HABITS.filter((h) => log.habits[h.id]).length : 0;
    const waterL = Number(((log?.waterMl || 0) / 1000).toFixed(2));
    const wrk = wrkByDate.get(d) || { vol: 0, count: 0 };
    const pages = pagesByDate.get(d) || 0;
    const dwMin = dwByDate.get(d) || 0;
    const xpEarned = Math.round(
      habitsDone * 14 + wrk.count * 55 + wrk.vol * 0.015 + pages * 1.6 + dwMin * 0.65 + waterL * 7
    );

    const nut = resolveDailyNutritionSummary(log, d);

    dailySeries.push({
      date: d,
      shortLabel: periodDays <= 7 ? WEEKDAY_SHORT[getDayOfWeekRo(d) - 1] : d.slice(5),
      habitsDone,
      habitsPct: Math.round((habitsDone / DAILY_HABITS.length) * 100),
      waterL,
      sleepHours: typeof log?.sleepHours === 'number' ? log.sleepHours : null,
      workoutVolumeKg: Math.round(wrk.vol),
      pagesRead: pages,
      deepWorkMin: dwMin,
      xpEarned,
      energyScore: typeof log?.energyScore === 'number' ? log.energyScore : null,
      moodScore: typeof log?.moodScore === 'number' ? log.moodScore : null,
      stressScore: typeof log?.stressScore === 'number' ? log.stressScore : null,
      backPainScore: typeof log?.backPainScore === 'number' ? log.backPainScore : null,
      kneeComfortScore: typeof log?.kneeComfortScore === 'number' ? log.kneeComfortScore : null,
      digestionScore: typeof log?.digestionScore === 'number' ? log.digestionScore : null,
      screenTimeMin: typeof log?.screenTimeMin === 'number' ? log.screenTimeMin : null,
      stepsCount: typeof log?.stepsCount === 'number' ? log.stepsCount : null,
      caloriesEst: nut.hasData && nut.kcal > 0 ? nut.kcal : null,
      proteinGrams: nut.hasData && nut.proteina > 0 ? nut.proteina : null,
      carbsGrams: nut.hasData && nut.carbohidrati > 0 ? nut.carbohidrati : null,
      fatGrams: nut.hasData && nut.grasimiTotale > 0 ? nut.grasimiTotale : null,
      saturatedFatGrams: nut.hasData && nut.grasimiSaturate > 0 ? nut.grasimiSaturate : null,
      fiberGrams: nut.hasData && nut.fibre > 0 ? nut.fibre : null,
    });
  }

  // Grouped Volume Buckets (7d → daily, 30d/90d → weekly, 365d → monthly)
  const volumeBuckets: VolumeBucket[] = [];
  if (period === '7d') {
    for (const pt of dailySeries) {
      volumeBuckets.push({
        label: `${pt.shortLabel} ${pt.date.slice(8)}`,
        tonnageKg: pt.workoutVolumeKg,
        pages: pt.pagesRead,
        deepWorkHours: Number((pt.deepWorkMin / 60).toFixed(2)),
        waterL: pt.waterL,
        habitsPct: pt.habitsPct,
        stepsAvg: pt.stepsCount || 0,
        screenMinAvg: pt.screenTimeMin || 0,
        incomeRon: Math.round(incByDate.get(pt.date) || 0),
        xpEarned: pt.xpEarned,
      });
    }
  } else if (period === '30d' || period === '90d') {
    const numWeeks = Math.ceil(periodDays / 7);
    for (let w = 0; w < numWeeks; w++) {
      const bStart = addDaysISO(startDate, w * 7);
      const bEnd = addDaysISO(startDate, Math.min(periodDays - 1, (w + 1) * 7 - 1));
      const agg = aggregateWindow(state, bStart, bEnd, 7);
      volumeBuckets.push({
        label: `S${w + 1} (${bStart.slice(5)})`,
        tonnageKg: Math.round(agg.tonnageKg),
        pages: agg.pagesRead,
        deepWorkHours: Number(agg.deepWorkHours.toFixed(1)),
        waterL: Number(agg.waterTotalL.toFixed(1)),
        habitsPct: Math.round(agg.habitsPct),
        stepsAvg: Math.round(agg.avgSteps),
        screenMinAvg: Math.round(agg.avgScreenMin),
        incomeRon: Math.round(agg.incomeRon),
        xpEarned: agg.totalXpPeriod,
      });
    }
  } else {
    // 365d → 12 calendar month buckets ending at endDate's month
    const endYear = parseInt(endDate.slice(0, 4), 10);
    const endMonth = parseInt(endDate.slice(5, 7), 10);
    for (let offset = 11; offset >= 0; offset--) {
      const dt = new Date(Date.UTC(endYear, endMonth - 1 - offset, 1));
      const y = dt.getUTCFullYear();
      const m = dt.getUTCMonth();
      const mStart = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const mEnd = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      const agg = aggregateWindow(state, mStart, mEnd, lastDay);
      volumeBuckets.push({
        label: `${MONTH_SHORT_RO[m]} ${String(y).slice(2)}`,
        tonnageKg: Math.round(agg.tonnageKg),
        pages: agg.pagesRead,
        deepWorkHours: Number(agg.deepWorkHours.toFixed(1)),
        waterL: Number(agg.waterTotalL.toFixed(1)),
        habitsPct: Math.round(agg.habitsPct),
        stepsAvg: Math.round(agg.avgSteps),
        screenMinAvg: Math.round(agg.avgScreenMin),
        incomeRon: Math.round(agg.incomeRon),
        xpEarned: agg.totalXpPeriod,
      });
    }
  }

  // Day-of-Week Rhythm across selected period (Luni..Duminică)
  const dowAcc = Array.from({ length: 7 }, () => ({
    days: 0,
    habitsSum: 0,
    dwSum: 0,
    workouts: 0,
    waterSum: 0,
  }));
  for (let i = 0; i < periodDays; i++) {
    const d = addDaysISO(startDate, i);
    const log = state.dailyLogs[d];
    const dwMin = dwByDate.get(d) || 0;
    const wrk = wrkByDate.get(d);
    if (!log && dwMin === 0 && !wrk) continue;
    const dowIdx = getDayOfWeekRo(d) - 1;
    dowAcc[dowIdx].days += 1;
    dowAcc[dowIdx].habitsSum += log ? (DAILY_HABITS.filter((h) => log.habits[h.id]).length / DAILY_HABITS.length) * 100 : 0;
    dowAcc[dowIdx].dwSum += dwMin;
    dowAcc[dowIdx].workouts += wrk?.count || 0;
    dowAcc[dowIdx].waterSum += (log?.waterMl || 0) / 1000;
  }

  const weekdayRhythm: WeekdayStat[] = dowAcc.map((a, idx) => ({
    dayNum: idx + 1,
    label: WEEKDAY_SHORT[idx],
    avgHabitsPct: a.days > 0 ? Math.round(a.habitsSum / a.days) : 0,
    avgDeepWorkMin: a.days > 0 ? Math.round(a.dwSum / a.days) : 0,
    workoutsCount: a.workouts,
    avgWaterL: a.days > 0 ? Number((a.waterSum / a.days).toFixed(2)) : 0,
  }));

  const bestDow = [...weekdayRhythm].sort((a, b) => b.avgHabitsPct - a.avgHabitsPct)[0];
  const bestWeekday = bestDow && bestDow.avgHabitsPct > 0 ? bestDow.label : null;

  // 24-Hour Circadian Activity Distribution from `activityEvents`
  const hourlyActivity: HourlyActivityBucket[] = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    label: `${String(h).padStart(2, '0')}h`,
    events: 0,
    xp: 0,
  }));
  const periodEvents = (state.activityEvents || []).filter(
    (ev) => ev.date >= startDate && ev.date <= endDate
  );
  for (const ev of periodEvents) {
    const h = clamp(Math.round(ev.hourOfDay ?? 12), 0, 23);
    hourlyActivity[h].events += 1;
    hourlyActivity[h].xp += ev.xpDelta || 0;
  }
  const peakBucket = [...hourlyActivity].sort((a, b) => b.events - a.events)[0];
  const peakHour = peakBucket && peakBucket.events > 0 ? peakBucket.hour : null;

  // 12-Week (84-Day) Consistency Heatmap
  const heatmapDays: HeatmapCell[] = [];
  const hmStart = addDaysISO(endDate, -83);
  for (let i = 0; i < 84; i++) {
    const d = addDaysISO(hmStart, i);
    const log = state.dailyLogs[d];
    const done = log ? DAILY_HABITS.filter((h) => log.habits[h.id]).length : 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      done === 0 ? 0 : done <= 3 ? 1 : done <= 6 ? 2 : done <= 9 ? 3 : 4;
    heatmapDays.push({
      date: d,
      habitsDone: done,
      success: isDaySuccessful(log),
      planMode: log?.planMode,
      level,
    });
  }

  // Body & Clinical Biomarkers Trend
  const bodySeries: BodyTrendPoint[] = [...state.measurements]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((m: BodyMeasurement) => ({
      date: m.date,
      shortDate: m.date.slice(5),
      weightKg: m.weightKg,
      waistCm: m.waistCm,
      bodyFatPct: m.bodyFatPct,
      chestCm: m.chestCm,
      armCm: m.armCm,
      thighCm: m.thighCm,
      ldlCholesterol: m.ldlCholesterol,
      restingHr: m.restingHr,
      glucoseMgDl: m.glucoseMgDl,
    }));

  // Day tags frequency across period
  const tagCounts = new Map<string, number>();
  for (const log of Object.values(state.dailyLogs)) {
    if (log.date < startDate || log.date > endDate) continue;
    for (const tag of log.dayTags || []) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const topDayTags = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // RPG Character Sheet (6 Real-Life Attributes 0..100!)
  const strScore = clamp(
    Math.round(
      city.buildings.barracks.level * 7 +
        Math.min(25, (city.stats.totalWorkouts / 30) * 25) +
        Math.min(18, (city.stats.totalTonnageKg / 60000) * 18) +
        (cur.avgKneeComfort > 0 ? cur.avgKneeComfort : 0)
    ),
    8,
    100
  );
  const intScore = clamp(
    Math.round(
      city.buildings.library.level * 7 +
        Math.min(25, (city.stats.totalPagesRead / 1200) * 25) +
        Math.min(18, city.stats.totalBooksFinished * 6)
    ),
    8,
    100
  );
  const vitScore = clamp(
    Math.round(
      city.buildings.apothecary.level * 7 +
        Math.min(22, (city.stats.cleanDietDays / 45) * 22) +
        Math.min(18, (cur.waterAvgL / 2.0) * 18) +
        (cur.avgDigestion > 0 ? cur.avgDigestion : 0)
    ),
    8,
    100
  );
  const wilScore = clamp(
    Math.round(
      city.buildings.clocktower.level * 6 +
        Math.min(24, (city.bestStreak / 30) * 24) +
        Math.min(22, cur.habitsPct * 0.22) +
        Math.min(12, (cur.avgSleepHours / 8) * 12)
    ),
    8,
    100
  );
  const gldScore = clamp(
    Math.round(
      city.buildings.guild.level * 7 +
        Math.min(24, (city.stats.totalDeepWorkHours / 60) * 24) +
        Math.min(18, (city.stats.totalOutreachSent / 50) * 18) +
        Math.min(15, (city.stats.houseSavingsRon / Math.max(1, state.profile.houseFundGoalRon)) * 30)
    ),
    8,
    100
  );
  const chaScore = clamp(
    Math.round(
      city.buildings.chronicle.level * 6 +
        Math.min(22, (state.memories.length / 20) * 22) +
        Math.min(20, ((state.experiences || []).length / 12) * 20) +
        (cur.avgMood > 0 ? cur.avgMood * 1.4 : 6)
    ),
    8,
    100
  );

  const rpgAttributes: RpgAttribute[] = [
    {
      key: 'STR',
      label: 'Forță',
      fullName: 'Forță & Corp',
      score: strScore,
      detail: `${city.stats.totalWorkouts} sesiuni · ${(city.stats.totalTonnageKg / 1000).toFixed(1)}t`,
      color: '#A6543A',
    },
    {
      key: 'INT',
      label: 'Intelect',
      fullName: 'Citit & Învățare',
      score: intScore,
      detail: `${city.stats.totalPagesRead} pag · ${city.stats.totalBooksFinished} cărți`,
      color: '#486B82',
    },
    {
      key: 'VIT',
      label: 'Vitalitate',
      fullName: 'Nutriție, Apă & LDL',
      score: vitScore,
      detail: `${city.stats.totalWaterLiters} L · ${city.stats.cleanDietDays}z curate`,
      color: '#355E43',
    },
    {
      key: 'WIL',
      label: 'Disciplină',
      fullName: 'Somn, Detox & Streak',
      score: wilScore,
      detail: `Streak ${city.bestStreak}z · ${Math.round(cur.habitsPct)}% ader.`,
      color: '#695A82',
    },
    {
      key: 'GLD',
      label: 'Avere',
      fullName: 'Deep Work, Foto & QA',
      score: gldScore,
      detail: `${city.stats.totalDeepWorkHours}h focus · ${city.stats.totalIncomeRon.toLocaleString('ro-RO')} RON`,
      color: '#B57F2E',
    },
    {
      key: 'CHA',
      label: 'Cultură',
      fullName: 'Viață, Tavernă & Moral',
      score: chaScore,
      detail: `${(state.experiences || []).length} experiențe · ${state.memories.length} cronici`,
      color: '#9E6E3B',
    },
  ];

  const powerScore = rpgAttributes.reduce((s, a) => s + a.score, 0);
  const readingSpeedPph =
    cur.readingMinutes > 0 ? Math.round((cur.pagesRead / cur.readingMinutes) * 60) : 0;

  return {
    period,
    periodDays,
    startDate,
    endDate,
    prevStartDate,
    prevEndDate,
    rpgAttributes,
    powerScore,
    characterRank: resolveRank(powerScore),
    kpis: {
      habitsPct: makeKpi(cur.habitsPct, prev.habitsPct, 0),
      successfulDays: makeKpi(cur.successfulDays, prev.successfulDays, 0),
      waterTotalL: makeKpi(cur.waterTotalL, prev.waterTotalL, 1),
      waterAvgL: makeKpi(cur.waterAvgL, prev.waterAvgL, 2),
      tonnageKg: makeKpi(cur.tonnageKg, prev.tonnageKg, 0),
      workoutsCount: makeKpi(cur.workoutsCount, prev.workoutsCount, 0),
      pagesRead: makeKpi(cur.pagesRead, prev.pagesRead, 0),
      readingSpeedPph,
      deepWorkHours: makeKpi(cur.deepWorkHours, prev.deepWorkHours, 1),
      incomeRon: makeKpi(cur.incomeRon, prev.incomeRon, 0),
      houseSavingsRon: makeKpi(cur.houseSavingsRon, prev.houseSavingsRon, 0),
      avgSleepHours: makeKpi(cur.avgSleepHours, prev.avgSleepHours, 1),
      avgEnergy: makeKpi(cur.avgEnergy, prev.avgEnergy, 1),
      avgMood: makeKpi(cur.avgMood, prev.avgMood, 1),
      avgStress: makeKpi(cur.avgStress, prev.avgStress, 1),
      avgBackPain: makeKpi(cur.avgBackPain, prev.avgBackPain, 1),
      avgKneeComfort: makeKpi(cur.avgKneeComfort, prev.avgKneeComfort, 1),
      avgDigestion: makeKpi(cur.avgDigestion, prev.avgDigestion, 1),
      avgScreenMin: makeKpi(cur.avgScreenMin, prev.avgScreenMin, 0),
      avgSteps: makeKpi(cur.avgSteps, prev.avgSteps, 0),
      avgCaloriesKcal: makeKpi(cur.avgCaloriesKcal, prev.avgCaloriesKcal, 0),
      avgProteinG: makeKpi(cur.avgProteinG, prev.avgProteinG, 0),
      avgCarbsG: makeKpi(cur.avgCarbsG, prev.avgCarbsG, 0),
      avgFatG: makeKpi(cur.avgFatG, prev.avgFatG, 1),
      avgSatFatG: makeKpi(cur.avgSatFatG, prev.avgSatFatG, 1),
      avgFiberG: makeKpi(cur.avgFiberG, prev.avgFiberG, 1),
      mealsLoggedCount: makeKpi(cur.mealsLoggedCount, prev.mealsLoggedCount, 0),
      totalEventsCount: makeKpi(cur.totalEventsCount, prev.totalEventsCount, 0),
      totalXpPeriod: makeKpi(cur.totalXpPeriod, prev.totalXpPeriod, 0),
    },
    dailySeries,
    volumeBuckets,
    weekdayRhythm,
    hourlyActivity,
    peakHour,
    bestWeekday,
    heatmapDays,
    bodySeries,
    topDayTags,
    recentEvents: periodEvents.slice(0, 30),
  };
}

/**
 * Generates a realistic 60-day Quantified-Self Demo state (purely in-memory for the "Demo 60z" preview toggle!)
 * so the user can inspect how every chart, biomarker curve, circadian heatmap, and RPG stat behaves with real history.
 */
export function buildDemoTelemetryState(baseState: CronicaState, todayISO = getTodayISO()): {
  state: CronicaState;
  city: CityComputation;
} {
  const dailyLogs: Record<string, DailyLog> = {};
  const workouts = [...baseState.workouts];
  const readingSessions = [...baseState.readingSessions];
  const deepWorkSessions = [...baseState.deepWorkSessions];
  const financialEntries = [...baseState.financialEntries];
  const measurements: BodyMeasurement[] = [];
  const activityEvents: ActivityEvent[] = [];

  const tagPool = ['productiv', 'sală bună', 'cu iubita', 'facultate', 'foto', 'fără stres', 'somn bun'];

  for (let i = 59; i >= 0; i--) {
    const d = addDaysISO(todayISO, -i);
    const progress = (59 - i) / 59; // 0 -> 1 over 60 days
    const dow = getDayOfWeekRo(d);
    const isOffDay = i % 11 === 4;
    const doneRatio = isOffDay ? 0.36 : 0.65 + progress * 0.28 + (dow <= 5 ? 0.05 : -0.06);
    const doneTarget = clamp(Math.round(doneRatio * DAILY_HABITS.length), 3, 11);

    const habits: DailyLog['habits'] = {};
    DAILY_HABITS.forEach((h, idx) => {
      habits[h.id] = idx < doneTarget;
    });

    const sleepHours = Number((6.6 + progress * 1.4 + ((i % 3) - 1) * 0.25).toFixed(1));
    const energyScore = clamp(Math.round(5.8 + progress * 2.8 + (isOffDay ? -1.5 : 0)), 3, 10);
    const moodScore = clamp(Math.round(6.0 + progress * 2.6 + (dow >= 6 ? 0.8 : 0)), 4, 10);
    const stressScore = clamp(Math.round(7.2 - progress * 3.8 + (dow === 1 ? 0.7 : 0)), 1, 9);
    const backPainScore = clamp(Math.round(5.4 - progress * 4.4 + (isOffDay ? 1 : 0)), 0, 7);
    const kneeComfortScore = clamp(Math.round(5.8 + progress * 3.4), 4, 10);
    const digestionScore = clamp(Math.round(6.2 + progress * 3.1), 5, 10);
    const screenTimeMin = clamp(Math.round(195 - progress * 115 + (dow >= 6 ? 20 : 0)), 45, 240);
    const stepsCount = Math.round(5800 + progress * 3800 + (dow === 6 ? 2100 : 0));
    const waterMl = Math.round(1900 + progress * 950 + (isOffDay ? -400 : 0));

    dailyLogs[d] = {
      date: d,
      planMode: isOffDay ? 'B' : 'A',
      habits,
      waterMl,
      gregerItems: ['flaxseed', 'oats', 'berries', 'spices', 'greentea'].slice(0, 3 + Math.round(progress * 2)),
      mealsCompleted: ['masa1', 'masa2', 'masa3'],
      sleepBedtime: progress > 0.5 ? '22:30' : '23:45',
      sleepWaketime: progress > 0.5 ? '06:30' : '07:15',
      sleepHours,
      sleepQuality: progress > 0.4 ? 4 : 3,
      energyScore,
      moodScore,
      stressScore,
      backPainScore,
      kneeComfortScore,
      digestionScore,
      screenTimeMin,
      stepsCount,
      stepsKm: Number((stepsCount * 0.00075).toFixed(1)),
      sunlightMin: Math.round(20 + progress * 35),
      caloriesEst: dow <= 5 ? 2080 : 1940,
      proteinGrams: Math.round(138 + progress * 20),
      carbsGrams: dow <= 5 ? Math.round(218 - progress * 8) : Math.round(196 - progress * 6),
      fatGrams: Number((62 - progress * 7).toFixed(1)),
      saturatedFatGrams: Number((17 - progress * 5.5).toFixed(1)),
      fiberGrams: Number((27 + progress * 10).toFixed(1)),
      caffeineCups: 2,
      locationTag: dow === 2 || dow === 4 ? 'Iași — Facultate' : 'Iași — Acasă',
      dayTags: [tagPool[i % tagPool.length], tagPool[(i + 2) % tagPool.length]],
      updatedAt: `${d}T21:30:00.000Z`,
    };

    // Seed circadian events for the 24h heatmap!
    const morningEvHour = 6 + (i % 2);
    activityEvents.push({
      id: `demo-ev-m-${i}`,
      occurredAt: `${d}T0${morningEvHour}:20:00.000Z`,
      date: d,
      hourOfDay: morningEvHour,
      dayOfWeek: dow,
      category: 'habit',
      action: 'habit_back_routine',
      label: 'Rutina de 10 min spate + 500 ml apă',
      valueNum: 1,
      unit: 'obicei',
      xpDelta: 26,
    });

    if (dow <= 5 && !isOffDay) {
      const dwMin = Math.round(55 + progress * 40);
      deepWorkSessions.push({
        id: `demo-stat-dw-${i}`,
        date: d,
        category: i % 3 === 0 ? 'qa' : 'fotografie',
        durationMin: dwMin,
        goal: 'Portofoliu foto Iași & outreach',
        completed: true,
        createdAt: `${d}T10:30:00.000Z`,
      });
      activityEvents.push({
        id: `demo-ev-dw-${i}`,
        occurredAt: `${d}T10:30:00.000Z`,
        date: d,
        hourOfDay: 10 + (i % 2),
        dayOfWeek: dow,
        category: 'deep_work',
        action: 'deep_work_fotografie',
        label: `Deep Work · ${dwMin} min`,
        valueNum: dwMin,
        unit: 'min',
        xpDelta: Math.round(dwMin * 0.65),
      });
    }

    if ((dow === 1 || dow === 2 || dow === 4 || dow === 5) && !isOffDay) {
      const vol = Math.round(2300 + progress * 1400);
      workouts.push({
        id: `demo-stat-w-${i}`,
        date: d,
        templateId: dow === 1 ? 'upper_a' : dow === 2 ? 'lower_a' : dow === 4 ? 'upper_b' : 'lower_b',
        title: dow === 1 ? 'Upper A' : dow === 2 ? 'Lower A' : dow === 4 ? 'Upper B' : 'Lower B',
        durationMin: 48,
        totalVolumeKg: vol,
        treadmillKm: 2.2,
        kneePainFree: true,
        exercises: [],
        createdAt: `${d}T17:30:00.000Z`,
      });
      activityEvents.push({
        id: `demo-ev-w-${i}`,
        occurredAt: `${d}T17:30:00.000Z`,
        date: d,
        hourOfDay: 17 + (i % 2),
        dayOfWeek: dow,
        category: 'workout',
        action: 'workout_strength',
        label: `Antrenament forță · ${vol} kg`,
        valueNum: vol,
        unit: 'kg',
        xpDelta: 85,
      });
    }

    if (i % 2 === 0) {
      const pages = Math.round(14 + progress * 12);
      readingSessions.push({
        id: `demo-stat-r-${i}`,
        bookId: 'book-greger-how-not-to-die',
        bookTitle: 'Cum să nu mori',
        date: d,
        pagesRead: pages,
        durationMin: 22,
      });
      activityEvents.push({
        id: `demo-ev-r-${i}`,
        occurredAt: `${d}T21:45:00.000Z`,
        date: d,
        hourOfDay: 21,
        dayOfWeek: dow,
        category: 'reading',
        action: 'reading_session',
        label: `Lectură · ${pages} pagini`,
        valueNum: pages,
        unit: 'pag',
        xpDelta: Math.round(pages * 1.6),
      });
    }

    if (i % 15 === 0) {
      financialEntries.push({
        id: `demo-stat-fin-${i}`,
        date: d,
        type: 'venit_foto',
        amountRon: 1400 + Math.round(progress * 900),
        description: 'Contract fotografie Iași',
      });
      measurements.push({
        id: `demo-stat-m-${i}`,
        date: d,
        weightKg: Number((80.2 - progress * 3.4).toFixed(1)),
        waistCm: Number((91.0 - progress * 4.2).toFixed(1)),
        bodyFatPct: Number((21.5 - progress * 2.8).toFixed(1)),
        chestCm: Number((100.5 + progress * 1.6).toFixed(1)),
        armCm: Number((34.2 + progress * 1.1).toFixed(1)),
        ldlCholesterol: Math.round(164 - progress * 32),
        restingHr: Math.round(72 - progress * 8),
        energyAvg: energyScore,
      });
    }
  }

  const demoState: CronicaState = {
    ...baseState,
    dailyLogs,
    workouts,
    readingSessions,
    deepWorkSessions,
    financialEntries,
    measurements,
    activityEvents: activityEvents.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
  };

  return {
    state: demoState,
    city: computeCityState(demoState, todayISO, true),
  };
}

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildDailyStatsCsv(state: CronicaState): string {
  const header = [
    'Data',
    'Plan',
    'Obiceiuri_Bifate',
    'Apa_ml',
    'Somn_ore',
    'Calitate_Somn',
    'Energie',
    'Moral',
    'Stres',
    'Durere_Spate',
    'Confort_Genunchi',
    'Digestie',
    'Pasi',
    'Km',
    'Telefon_min',
    'Lumina_afara_min',
    'Kcal',
    'Proteina_g',
    'Carbohidrati_g',
    'Grasimi_Totale_g',
    'Grasimi_Saturate_g',
    'Fibre_g',
    'Cafele_Ceai',
    'Locatie',
    'Taguri',
    'Notite',
  ];
  const rows = Object.values(state.dailyLogs)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => {
      const nut = resolveDailyNutritionSummary(l, l.date);
      return [
      l.date,
      l.planMode,
      DAILY_HABITS.filter((h) => l.habits[h.id]).length,
      l.waterMl ?? 0,
      l.sleepHours ?? '',
      l.sleepQuality ?? '',
      l.energyScore ?? '',
      l.moodScore ?? '',
      l.stressScore ?? '',
      l.backPainScore ?? '',
      l.kneeComfortScore ?? '',
      l.digestionScore ?? '',
      l.stepsCount ?? '',
      l.stepsKm ?? '',
      l.screenTimeMin ?? '',
      l.sunlightMin ?? '',
      nut.hasData ? nut.kcal : '',
      nut.hasData ? nut.proteina : '',
      nut.hasData ? nut.carbohidrati : '',
      nut.hasData ? nut.grasimiTotale : '',
      nut.hasData ? nut.grasimiSaturate : '',
      nut.hasData ? nut.fibre : '',
      l.caffeineCups ?? '',
      l.locationTag ?? '',
      (l.dayTags || []).join('; '),
      l.notes ?? '',
    ];
    });

  return '\uFEFF' + [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
}

export function buildActivityEventsCsv(events: ActivityEvent[]): string {
  const header = [
    'ID',
    'Timestamp',
    'Data',
    'Ora',
    'Zi_Saptamana',
    'Categorie',
    'Actiune',
    'Descriere',
    'Valoare',
    'Unitate',
    'XP',
  ];
  const rows = (events || []).map((e) => [
    e.id,
    e.occurredAt,
    e.date,
    e.hourOfDay,
    e.dayOfWeek,
    e.category,
    e.action,
    e.label,
    e.valueNum ?? '',
    e.unit ?? '',
    e.xpDelta ?? 0,
  ]);
  return '\uFEFF' + [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
