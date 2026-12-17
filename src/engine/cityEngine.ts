import type {
  AchievementItem,
  AtmosphereMode,
  BuildingId,
  BuildingProgress,
  CityComputation,
  CronicaState,
  DailyLog,
  DistrictId,
  PlacedConstruction,
  ResolvedSeason,
  ResourcesSummary,
  SeasonMode,
  SecondaryModuleId,
} from '../types/cronica';
import { DAILY_HABITS } from '../data/biblia2027';
import { getBuildableSpec } from '../data/cityBuilderCatalog';

// Logarithmic long-term XP thresholds (Levels 1 → 10)
export const LEVEL_XP_THRESHOLDS = [
  0,      // Lv 1
  120,    // Lv 2 (~4-6 days)
  340,    // Lv 3 (~2-3 weeks)
  720,    // Lv 4 (~6-8 weeks)
  1350,   // Lv 5 (~3-4 months)
  2300,   // Lv 6 (~6-7 months)
  3700,   // Lv 7 (~10-12 months)
  5700,   // Lv 8 (~1.5 years)
  8500,   // Lv 9 (~2.5 years)
  12500,  // Lv 10 (Imperial Capital, 3-5 years)
];

export const TOWN_HALL_TITLES: Record<number, string> = {
  1: 'Coliba din Poiană',
  2: 'Cătunul Alpin',
  3: 'Satul Înfloritor',
  4: 'Târgul Fortificat',
  5: 'Cetatea de Piatră',
  6: 'Cetatea Seniorială',
  7: 'Orașul Liber',
  8: 'Bastionul Carpaților',
  9: 'Metropola Montană',
  10: 'Capitala Imperială',
};

const STAGE_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: 'Etapa 1/4 · Țăruși, piatră & plan de șantier',
  1: 'Etapa 2/4 · Schele de lemn ridicate',
  2: 'Etapa 3/4 · Zidărie nouă în construcție',
  3: 'Etapa 4/4 · Acoperiș & finisaje finale',
};

export function getTodayISO(): string {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(now);
}

export function getIasiHour(): number {
  const now = new Date();
  const str = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Bucharest',
    hour: '2-digit',
    hour12: false,
  }).format(now);
  return parseInt(str, 10) || 12;
}

export function resolveAtmosphere(mode: AtmosphereMode): 'dawn' | 'day' | 'golden' | 'night' {
  if (mode !== 'auto') return mode;
  const h = getIasiHour();
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'golden';
  return 'night';
}

export function resolveSeason(mode: SeasonMode, isoDate: string): ResolvedSeason {
  if (mode !== 'auto') return mode;
  const month = parseInt(isoDate.slice(5, 7), 10) || 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function getDayOfWeekRo(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const jsDay = dt.getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function addDaysISO(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenISO(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const ms = Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad);
  return Math.round(ms / 86400000);
}

export function isDaySuccessful(log: DailyLog | undefined): boolean {
  if (!log) return false;
  const completedCount = DAILY_HABITS.filter((h) => log.habits[h.id]).length;
  return log.planMode === 'B' ? completedCount >= 3 : completedCount >= 6;
}

function calcLevelFromXp(xp: number): {
  level: number;
  floorXp: number;
  nextXp: number;
  progressPercent: number;
  stage: 0 | 1 | 2 | 3;
} {
  let level = 1;
  for (let i = LEVEL_XP_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_XP_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  const floorXp = LEVEL_XP_THRESHOLDS[level - 1] ?? 0;
  const nextXp = LEVEL_XP_THRESHOLDS[level] ?? LEVEL_XP_THRESHOLDS[LEVEL_XP_THRESHOLDS.length - 1] + 5000;
  const span = Math.max(1, nextXp - floorXp);
  const rawPct = level >= 10 ? 100 : Math.min(99.9, Math.max(0, ((xp - floorXp) / span) * 100));
  const progressPercent = Math.round(rawPct);
  const stage: 0 | 1 | 2 | 3 =
    progressPercent < 25 ? 0 : progressPercent < 50 ? 1 : progressPercent < 75 ? 2 : 3;

  return { level, floorXp, nextXp, progressPercent, stage };
}

function levelToVisualTier(level: number, override: null | 1 | 2 | 3): 1 | 2 | 3 {
  if (override) return override;
  if (level <= 2) return 1;
  if (level <= 4) return 2;
  return 3;
}

/**
 * Deterministic City Engine — computes the entire alpine kingdom state as of `asOfDate`
 * (defaults to today in Iași). Powering both the live app AND the City Timelapse slider!
 */
export function computeCityState(
  state: CronicaState,
  asOfDateInput?: string,
  ignorePreviewOverrides = false
): CityComputation {
  const asOfDate = asOfDateInput || getTodayISO();
  const isTimelapseView = Boolean(asOfDateInput);
  const season = resolveSeason(
    isTimelapseView ? 'auto' : state.profile.seasonMode || 'auto',
    asOfDate
  );

  // Filter all time-series data up to `asOfDate`
  const filteredDailyMap: Record<string, DailyLog> = {};
  for (const [d, l] of Object.entries(state.dailyLogs)) {
    if (d <= asOfDate) filteredDailyMap[d] = l;
  }
  const logs = Object.values(filteredDailyMap).sort((a, b) => a.date.localeCompare(b.date));
  const workouts = state.workouts.filter((w) => w.date <= asOfDate);
  const readingSessions = state.readingSessions.filter((r) => r.date <= asOfDate);
  const deepWorkSessions = state.deepWorkSessions.filter((d) => d.date <= asOfDate);
  const outreachContacts = state.outreachContacts.filter(
    (c) => !c.contactedAt || c.contactedAt <= asOfDate
  );
  const financialEntries = state.financialEntries.filter((f) => f.date <= asOfDate);
  const measurements = state.measurements.filter((m) => m.date <= asOfDate);
  const memories = state.memories.filter((m) => m.date <= asOfDate);

  // Active placed constructions & unlocked districts up to `asOfDate`
  const activeConstructions: Record<string, PlacedConstruction> = {};
  for (const [slotId, item] of Object.entries(state.placedConstructions || {})) {
    if (item.builtAtDate <= asOfDate) {
      activeConstructions[slotId] = item;
    }
  }

  const activeDistrictRecords = (state.unlockedDistricts || []).filter(
    (d) => d.unlockedAtDate <= asOfDate
  );

  // --- Core Real Aggregates ---
  let totalWaterMl = 0;
  let backRoutineDays = 0;
  let cleanDietDays = 0;
  let sleepHoursSum = 0;
  let sleepCount = 0;
  let detoxDays = 0;
  let skincareDays = 0;
  let habitWood = 0;
  let habitStone = 0;
  let habitGold = 0;
  let habitScrolls = 0;
  let dailyStepsKm = 0;

  let challengeDaysCompleted = 0;
  const startChallenge = state.profile.challengeStartDate;

  for (const log of logs) {
    totalWaterMl += log.waterMl || 0;
    dailyStepsKm += log.stepsKm || 0;
    if (log.habits.back_routine) backRoutineDays++;
    if (log.habits.menu_respected && log.habits.no_junk) cleanDietDays++;
    else if (log.habits.menu_respected || log.habits.no_junk) cleanDietDays += 0.5;
    if (log.habits.airplane_morning || log.habits.phone_away_evening) detoxDays++;
    if (log.habits.evening_skincare) skincareDays++;
    if (log.sleepHours && log.sleepHours > 0) {
      sleepHoursSum += log.sleepHours;
      sleepCount++;
    }

    for (const h of DAILY_HABITS) {
      if (log.habits[h.id]) {
        if (h.resource === 'wood') habitWood += h.rewardAmount;
        if (h.resource === 'stone') habitStone += h.rewardAmount;
        if (h.resource === 'gold') habitGold += h.rewardAmount;
        if (h.resource === 'scrolls') habitScrolls += h.rewardAmount;
      }
    }

    const diffFromStart = daysBetweenISO(startChallenge, log.date);
    if (diffFromStart >= 0 && diffFromStart < 30 && isDaySuccessful(log)) {
      challengeDaysCompleted++;
    }
  }

  // --- Streaks & "Never twice in a row" ---
  let bestStreak = 0;
  let running = 0;
  const allDates = Object.keys(filteredDailyMap).sort();
  if (allDates.length > 0) {
    const firstDate = allDates[0];
    const spanDays = Math.min(1825, Math.max(0, daysBetweenISO(firstDate, asOfDate)));
    for (let i = 0; i <= spanDays; i++) {
      const d = addDaysISO(firstDate, i);
      if (isDaySuccessful(filteredDailyMap[d])) {
        running++;
        if (running > bestStreak) bestStreak = running;
      } else if (d !== asOfDate) {
        running = 0;
      }
    }
  }

  let currentStreak = 0;
  let cursor = isDaySuccessful(filteredDailyMap[asOfDate]) ? asOfDate : addDaysISO(asOfDate, -1);
  for (let i = 0; i < 1825; i++) {
    if (isDaySuccessful(filteredDailyMap[cursor])) {
      currentStreak++;
      cursor = addDaysISO(cursor, -1);
    } else {
      break;
    }
  }

  // Missed consecutive days strictly AFTER the user's first recorded day
  let missedConsecutiveDays = 0;
  const firstLoggedDate = allDates[0];
  if (firstLoggedDate && !isDaySuccessful(filteredDailyMap[asOfDate])) {
    for (let i = 1; i <= 7; i++) {
      const d = addDaysISO(asOfDate, -i);
      if (d < firstLoggedDate) break;
      if (!isDaySuccessful(filteredDailyMap[d])) {
        missedConsecutiveDays++;
      } else {
        break;
      }
    }
  }
  const hasMist = !isTimelapseView && Boolean(firstLoggedDate) && missedConsecutiveDays >= 2;

  // --- Workouts & Physical Metrics ---
  const totalWorkouts = workouts.length;
  const totalTonnageKg = workouts.reduce((sum, w) => sum + (w.totalVolumeKg || 0), 0);
  const treadmillKm = workouts.reduce((sum, w) => sum + (w.treadmillKm || 0), 0);
  const totalKmWalked = Number((treadmillKm + dailyStepsKm).toFixed(1));
  const kneeWorkouts = workouts.filter(
    (w) => (w.templateId === 'lower_a' || w.templateId === 'lower_b') && w.kneePainFree
  ).length;

  // --- Library Metrics ---
  const totalPagesRead = readingSessions.reduce((s, r) => s + r.pagesRead, 0);
  const totalBooksFinished = state.books.filter(
    (b) => b.status === 'finished' && (!b.finishedAt || b.finishedAt <= asOfDate)
  ).length;
  const facultySessions = state.facultyCourses.reduce((s, c) => s + (c.completedSessions || 0), 0);

  // --- Guild & Money Metrics ---
  const totalDeepWorkMin = deepWorkSessions.reduce((s, d) => s + d.durationMin, 0);
  const totalDeepWorkHours = Number((totalDeepWorkMin / 60).toFixed(1));
  const totalOutreachSent = outreachContacts.filter((c) => c.status !== 'de_contactat').length;
  const bookedContracts = outreachContacts.filter((c) => c.status === 'rezervat').length;
  const totalIncomeRon = financialEntries
    .filter((f) => f.type === 'venit_foto' || f.type === 'venit_qa' || f.type === 'venit_altul')
    .reduce((s, f) => s + f.amountRon, 0);
  const houseSavingsRon = financialEntries
    .filter((f) => f.type === 'economii_casa')
    .reduce((s, f) => s + f.amountRon, 0);

  // --- Measurements ---
  const sortedMeasurements = [...measurements].sort((a, b) => b.date.localeCompare(a.date));
  const latestWeightKg =
    sortedMeasurements.find((m) => typeof m.weightKg === 'number')?.weightKg ??
    state.profile.startingWeightKg;
  const latestWaistCm = sortedMeasurements.find((m) => typeof m.waistCm === 'number')?.waistCm ?? null;
  const latestLdl = sortedMeasurements.find((m) => typeof m.ldlCholesterol === 'number')?.ldlCholesterol ?? null;

  const kneeScore = Math.min(60, (kneeWorkouts / 32) * 60);
  const weightDelta = Math.max(0, state.profile.startingWeightKg - latestWeightKg);
  const weightGoalSpan = Math.max(1, state.profile.startingWeightKg - state.profile.targetWeightKg);
  const weightScore = Math.min(40, (weightDelta / weightGoalSpan) * 40);
  const tennisReadinessPercent = Math.min(100, Math.round(kneeScore + weightScore));

  // --- ACTIVE ECONOMY: Produced - Spent = Spendable Balance ---
  const resourcesProduced: ResourcesSummary = {
    wood: Math.round(habitWood + Math.floor(totalWaterMl / 500) * 3 + sleepCount * 10),
    stone: Math.round(
      habitStone + totalWorkouts * 35 + Math.floor(totalTonnageKg / 500) * 8 + Math.round(totalKmWalked * 5)
    ),
    gold: Math.round(
      habitGold +
        Math.round(totalDeepWorkMin * 0.45) +
        totalOutreachSent * 12 +
        Math.floor(totalIncomeRon / 100) * 6 +
        facultySessions * 10
    ),
    scrolls: Math.round(
      habitScrolls + Math.round(totalPagesRead * 1.4) + totalBooksFinished * 90 + facultySessions * 6
    ),
  };

  const resourcesSpent: ResourcesSummary = { wood: 0, stone: 0, gold: 0, scrolls: 0 };
  for (const c of Object.values(activeConstructions)) {
    resourcesSpent.wood += c.costPaid.wood;
    resourcesSpent.stone += c.costPaid.stone;
    resourcesSpent.gold += c.costPaid.gold;
    resourcesSpent.scrolls += c.costPaid.scrolls;
  }
  for (const d of activeDistrictRecords) {
    resourcesSpent.wood += d.costPaid.wood;
    resourcesSpent.stone += d.costPaid.stone;
    resourcesSpent.gold += d.costPaid.gold;
    resourcesSpent.scrolls += d.costPaid.scrolls;
  }

  const resources: ResourcesSummary = {
    wood: Math.max(0, resourcesProduced.wood - resourcesSpent.wood),
    stone: Math.max(0, resourcesProduced.stone - resourcesSpent.stone),
    gold: Math.max(0, resourcesProduced.gold - resourcesSpent.gold),
    scrolls: Math.max(0, resourcesProduced.scrolls - resourcesSpent.scrolls),
  };

  // --- Compute Individual 6 Core Buildings XP ---
  const libraryXp = Math.round(
    totalPagesRead * 1.6 + totalBooksFinished * 120 + facultySessions * 14 + habitScrolls * 0.5
  );
  const barracksXp = Math.round(
    totalWorkouts * 55 + totalTonnageKg * 0.018 + totalKmWalked * 8 + backRoutineDays * 18
  );
  const guildXp = Math.round(
    totalDeepWorkMin * 0.65 +
      totalOutreachSent * 16 +
      bookedContracts * 140 +
      totalIncomeRon * 0.04 +
      houseSavingsRon * 0.02
  );
  const apothecaryXp = Math.round(
    cleanDietDays * 34 +
      (totalWaterMl / 1000) * 7 +
      logs.reduce((s, l) => s + (l.gregerItems?.length || 0) * 3, 0)
  );
  const clocktowerXp = Math.round(
    sleepCount * 22 +
      logs.filter((l) => (l.sleepHours || 0) >= 7.5).length * 20 +
      detoxDays * 20 +
      skincareDays * 14
  );
  const chronicleXp = Math.round(
    memories.length * 28 + measurements.length * 40 + logs.length * 16 + bestStreak * 14
  );

  const libCalc = calcLevelFromXp(libraryXp);
  const barCalc = calcLevelFromXp(barracksXp);
  const gldCalc = calcLevelFromXp(guildXp);
  const apoCalc = calcLevelFromXp(apothecaryXp);
  const clkCalc = calcLevelFromXp(clocktowerXp);
  const chrCalc = calcLevelFromXp(chronicleXp);

  // --- Citadela (Town Hall) balanced cap ---
  const subLevels = [libCalc.level, barCalc.level, gldCalc.level, apoCalc.level, clkCalc.level, chrCalc.level];
  const minSubLevel = Math.min(...subLevels);
  const avgSubLevel = subLevels.reduce((a, b) => a + b, 0) / subLevels.length;
  const combinedXp = Math.round((libraryXp + barracksXp + guildXp + apothecaryXp + clocktowerXp + chronicleXp) / 4.8);
  const rawCitadel = calcLevelFromXp(combinedXp);
  const balancedCap = Math.min(10, minSubLevel + 1);
  const townHallLevel = Math.max(1, Math.min(rawCitadel.level, balancedCap));
  const citadelProgressPercent = rawCitadel.level > balancedCap ? 99 : rawCitadel.progressPercent;
  const citadelStage: 0 | 1 | 2 | 3 =
    citadelProgressPercent < 25 ? 0 : citadelProgressPercent < 50 ? 1 : citadelProgressPercent < 75 ? 2 : 3;

  const override = ignorePreviewOverrides ? null : state.profile.previewTierOverride;

  const pagesNeeded = Math.max(10, Math.ceil((libCalc.nextXp - libraryXp) / 1.6));
  const workoutsNeeded = Math.max(1, Math.ceil((barCalc.nextXp - barracksXp) / 65));
  const deepWorkHoursNeeded = Math.max(1, Math.ceil((gldCalc.nextXp - guildXp) / 39));
  const cleanDaysNeeded = Math.max(1, Math.ceil((apoCalc.nextXp - apothecaryXp) / 52));
  const routineNightsNeeded = Math.max(1, Math.ceil((clkCalc.nextXp - clocktowerXp) / 55));
  const memoriesNeeded = Math.max(1, Math.ceil((chrCalc.nextXp - chronicleXp) / 35));

  const lowestBuildingName = (() => {
    const pairs: [string, number][] = [
      ['Biblioteca', libCalc.level],
      ['Cazarma', barCalc.level],
      ['Ghilda', gldCalc.level],
      ['Apotecarul', apoCalc.level],
      ['Turnul cu Ceas', clkCalc.level],
      ['Piața Cronicilor', chrCalc.level],
    ];
    pairs.sort((a, b) => a[1] - b[1]);
    return pairs[0][0];
  })();

  const buildings: Record<BuildingId, BuildingProgress> = {
    citadel: {
      id: 'citadel',
      name: 'Citadela',
      subtitle: TOWN_HALL_TITLES[townHallLevel] || 'Cetatea',
      level: townHallLevel,
      visualTier: levelToVisualTier(townHallLevel, override),
      xp: combinedXp,
      currentLevelFloorXp: rawCitadel.floorXp,
      nextLevelXp: rawCitadel.nextXp,
      progressPercent: citadelProgressPercent,
      constructionStage: citadelStage,
      stageLabel: STAGE_LABELS[citadelStage],
      nextMilestoneHint:
        rawCitadel.level > balancedCap
          ? `Ridică ${lowestBuildingName} la Nivel ${minSubLevel + 1} pentru a debloca Citadela Nivel ${townHallLevel + 1}`
          : `Continuă echilibrat cele 6 clădiri (media actuală Lv ${avgSubLevel.toFixed(1)})`,
      realStatSummary: `Streak ${currentStreak} zile · Challenge ${challengeDaysCompleted}/30`,
      lockedByCitadel: rawCitadel.level > balancedCap,
    },
    library: {
      id: 'library',
      name: 'Biblioteca',
      subtitle: 'Turnul Cărturarului',
      level: libCalc.level,
      visualTier: levelToVisualTier(libCalc.level, override),
      xp: libraryXp,
      currentLevelFloorXp: libCalc.floorXp,
      nextLevelXp: libCalc.nextXp,
      progressPercent: libCalc.progressPercent,
      constructionStage: libCalc.stage,
      stageLabel: STAGE_LABELS[libCalc.stage],
      nextMilestoneHint: `~${pagesNeeded} pagini citite până la Nivel ${Math.min(10, libCalc.level + 1)}`,
      realStatSummary: `${totalPagesRead} pagini · ${totalBooksFinished} cărți terminate`,
    },
    barracks: {
      id: 'barracks',
      name: 'Cazarma & Arena',
      subtitle: 'Forță, Spate & Genunchi',
      level: barCalc.level,
      visualTier: levelToVisualTier(barCalc.level, override),
      xp: barracksXp,
      currentLevelFloorXp: barCalc.floorXp,
      nextLevelXp: barCalc.nextXp,
      progressPercent: barCalc.progressPercent,
      constructionStage: barCalc.stage,
      stageLabel: STAGE_LABELS[barCalc.stage],
      nextMilestoneHint: `~${workoutsNeeded} antrenamente complete până la Nivel ${Math.min(10, barCalc.level + 1)}`,
      realStatSummary: `${totalWorkouts} sesiuni · ${(totalTonnageKg / 1000).toFixed(1)} tone · ${totalKmWalked} km`,
    },
    guild: {
      id: 'guild',
      name: 'Ghilda & Trezoreria',
      subtitle: 'Bani, Fotografie & QA',
      level: gldCalc.level,
      visualTier: levelToVisualTier(gldCalc.level, override),
      xp: guildXp,
      currentLevelFloorXp: gldCalc.floorXp,
      nextLevelXp: gldCalc.nextXp,
      progressPercent: gldCalc.progressPercent,
      constructionStage: gldCalc.stage,
      stageLabel: STAGE_LABELS[gldCalc.stage],
      nextMilestoneHint: `~${deepWorkHoursNeeded}h Deep Work (sau mesaje clienți) până la Nivel ${Math.min(10, gldCalc.level + 1)}`,
      realStatSummary: `${totalDeepWorkHours}h Deep Work · ${totalOutreachSent} contacte · ${totalIncomeRon.toLocaleString('ro-RO')} RON`,
    },
    apothecary: {
      id: 'apothecary',
      name: 'Grădina Apotecarului',
      subtitle: 'Nutriție, Apă & LDL',
      level: apoCalc.level,
      visualTier: levelToVisualTier(apoCalc.level, override),
      xp: apothecaryXp,
      currentLevelFloorXp: apoCalc.floorXp,
      nextLevelXp: apoCalc.nextXp,
      progressPercent: apoCalc.progressPercent,
      constructionStage: apoCalc.stage,
      stageLabel: STAGE_LABELS[apoCalc.stage],
      nextMilestoneHint: `~${cleanDaysNeeded} zile cu meniu curat & 2 L lichide până la Nivel ${Math.min(10, apoCalc.level + 1)}`,
      realStatSummary: `${Math.floor(cleanDietDays)} zile curate · ${(totalWaterMl / 1000).toFixed(1)} L apă`,
    },
    clocktower: {
      id: 'clocktower',
      name: 'Turnul cu Ceas',
      subtitle: 'Somn, Detox & Rutină',
      level: clkCalc.level,
      visualTier: levelToVisualTier(clkCalc.level, override),
      xp: clocktowerXp,
      currentLevelFloorXp: clkCalc.floorXp,
      nextLevelXp: clkCalc.nextXp,
      progressPercent: clkCalc.progressPercent,
      constructionStage: clkCalc.stage,
      stageLabel: STAGE_LABELS[clkCalc.stage],
      nextMilestoneHint: `~${routineNightsNeeded} seri cu somn & detox până la Nivel ${Math.min(10, clkCalc.level + 1)}`,
      realStatSummary:
        sleepCount > 0
          ? `Medie ${(sleepHoursSum / sleepCount).toFixed(1)}h somn · ${detoxDays} zile detox`
          : `${detoxDays} zile detox · ${skincareDays} seri îngrijire`,
    },
    chronicle: {
      id: 'chronicle',
      name: 'Piața Cronicilor',
      subtitle: 'Arhiva Vieții & Wrapped',
      level: chrCalc.level,
      visualTier: levelToVisualTier(chrCalc.level, override),
      xp: chronicleXp,
      currentLevelFloorXp: chrCalc.floorXp,
      nextLevelXp: chrCalc.nextXp,
      progressPercent: chrCalc.progressPercent,
      constructionStage: chrCalc.stage,
      stageLabel: STAGE_LABELS[chrCalc.stage],
      nextMilestoneHint: `~${memoriesNeeded} însemnări/măsurători până la Nivel ${Math.min(10, chrCalc.level + 1)}`,
      realStatSummary: `${memories.length} cronici · ${measurements.length} măsurători`,
    },
  };

  // --- Unlocked Districts & Secondary Functional Modules ---
  const districtSet = new Set<DistrictId>(['central_meadow']);
  activeDistrictRecords.forEach((d) => districtSet.add(d.districtId));
  if (!ignorePreviewOverrides && state.profile.previewAllDistricts) {
    districtSet.add('east_quarter');
    districtSet.add('northern_highlands');
    districtSet.add('imperial_ring');
  }
  const unlockedDistrictIds = Array.from(districtSet);

  const unlockedSecondaryModules: SecondaryModuleId[] = [];
  let constructionPopBonus = 0;
  for (const c of Object.values(activeConstructions)) {
    const spec = getBuildableSpec(c.itemId);
    if (spec.unlocksModule && !unlockedSecondaryModules.includes(spec.unlocksModule)) {
      unlockedSecondaryModules.push(spec.unlocksModule);
    }
    if (spec.populationBonus) {
      constructionPopBonus += spec.populationBonus;
    }
    // Every visual upgrade above Level 1 attracts an additional villager to the valley
    const extraLevels = Math.max(0, (c.level || 1) - 1);
    if (extraLevels > 0) {
      constructionPopBonus += extraLevels;
    }
  }

  // --- Roads, Walls & Population ---
  const effectiveTownLevel = override ? (override === 1 ? 1 : override === 2 ? 3 : 6) : townHallLevel;
  const roadTier: 1 | 2 | 3 = effectiveTownLevel <= 1 ? 1 : effectiveTownLevel <= 3 ? 2 : 3;
  const wallTier: 0 | 1 | 2 | 3 =
    override === 3
      ? 3
      : override === 2
      ? 2
      : bestStreak >= 30 || townHallLevel >= 4
      ? 3
      : bestStreak >= 14 || townHallLevel >= 3
      ? 2
      : bestStreak >= 5 || townHallLevel >= 2
      ? 1
      : 0;

  const population = Math.max(
    1,
    1 +
      (townHallLevel - 1) * 5 +
      subLevels.reduce((s, l) => s + (l - 1) * 2, 0) +
      Math.min(20, bestStreak) +
      constructionPopBonus
  );

  // --- Real-Life Achievements & Monuments ---
  const constructionsCount = Object.keys(activeConstructions).length;
  const achievements: AchievementItem[] = [
    {
      id: 'streak_7',
      title: 'Prima Săptămână de Fier',
      description: '7 zile consecutive cu planul respectat (Plan A sau Plan B)',
      category: 'citadel',
      unlocked: bestStreak >= 7,
      progressText: `${Math.min(7, bestStreak)} / 7 zile`,
      progressPercent: Math.min(100, Math.round((bestStreak / 7) * 100)),
      monumentIcon: 'pillar',
    },
    {
      id: 'challenge_30',
      title: 'Cuceritorul celor 30 de Zile',
      description: 'Finalizează Challenge-ul de 30 zile (minim 26/30 zile reușite)',
      category: 'citadel',
      unlocked: challengeDaysCompleted >= 26,
      progressText: `${challengeDaysCompleted} / 26 zile`,
      progressPercent: Math.min(100, Math.round((challengeDaysCompleted / 26) * 100)),
      monumentIcon: 'crown',
    },
    {
      id: 'architect_5',
      title: 'Arhitectul Văii (5 Construcții)',
      description: 'Ridică 5 construcții pe loturile orașului din resurse reale',
      category: 'citadel',
      unlocked: constructionsCount >= 5,
      progressText: `${constructionsCount} / 5 construcții`,
      progressPercent: Math.min(100, Math.round((constructionsCount / 5) * 100)),
      monumentIcon: 'pillar',
    },
    {
      id: 'tonnage_10t',
      title: 'Fierarul Cetății (10 Tone)',
      description: 'Ridică cumulat 10.000 kg în antrenamentele de acasă',
      category: 'barracks',
      unlocked: totalTonnageKg >= 10000,
      progressText: `${(totalTonnageKg / 1000).toFixed(1)} / 10 tone`,
      progressPercent: Math.min(100, Math.round((totalTonnageKg / 10000) * 100)),
      monumentIcon: 'shield',
    },
    {
      id: 'tonnage_100t',
      title: 'Titanul Arenei (100 Tone)',
      description: 'Ridică cumulat 100.000 kg — forță și postură pe viață',
      category: 'barracks',
      unlocked: totalTonnageKg >= 100000,
      progressText: `${(totalTonnageKg / 1000).toFixed(1)} / 100 tone`,
      progressPercent: Math.min(100, Math.round((totalTonnageKg / 100000) * 100)),
      monumentIcon: 'shield',
    },
    {
      id: 'back_30',
      title: 'Coloană de Oțel',
      description: '30 de dimineți cu rutina de 10 minute pentru spate & postură',
      category: 'barracks',
      unlocked: backRoutineDays >= 30,
      progressText: `${backRoutineDays} / 30 dimineți`,
      progressPercent: Math.min(100, Math.round((backRoutineDays / 30) * 100)),
      monumentIcon: 'pillar',
    },
    {
      id: 'first_book',
      title: 'Prima Carte din 2027',
      description: 'Finalizează integral prima carte fizică din bibliotecă',
      category: 'library',
      unlocked: totalBooksFinished >= 1,
      progressText: `${totalBooksFinished} / 1 carte`,
      progressPercent: Math.min(100, totalBooksFinished * 100),
      monumentIcon: 'tome',
    },
    {
      id: 'pages_1000',
      title: 'Cărturarul din Turn (1.000 pagini)',
      description: 'Citește 1.000 de pagini reale înregistrate în Bibliotecă',
      category: 'library',
      unlocked: totalPagesRead >= 1000,
      progressText: `${totalPagesRead} / 1.000 pagini`,
      progressPercent: Math.min(100, Math.round((totalPagesRead / 1000) * 100)),
      monumentIcon: 'tome',
    },
    {
      id: 'water_100l',
      title: 'Izvorul Limpede (100 L Apă)',
      description: 'Bea cumulat 100 de litri de apă pentru digestie și energie',
      category: 'apothecary',
      unlocked: totalWaterMl >= 100000,
      progressText: `${(totalWaterMl / 1000).toFixed(1)} / 100 L`,
      progressPercent: Math.min(100, Math.round((totalWaterMl / 100000) * 100)),
      monumentIcon: 'chalice',
    },
    {
      id: 'outreach_50',
      title: 'Solul din Iași (50 Contacte)',
      description: 'Trimite 50 propuneri/mesaje foto sau aplicații QA',
      category: 'guild',
      unlocked: totalOutreachSent >= 50,
      progressText: `${totalOutreachSent} / 50 mesaje`,
      progressPercent: Math.min(100, Math.round((totalOutreachSent / 50) * 100)),
      monumentIcon: 'banner',
    },
    {
      id: 'first_contract',
      title: 'Primul Contract al Ghildei',
      description: 'Rezervă primul eveniment foto sau contract profesional',
      category: 'guild',
      unlocked: bookedContracts >= 1,
      progressText: `${bookedContracts} / 1 contract`,
      progressPercent: Math.min(100, bookedContracts * 100),
      monumentIcon: 'banner',
    },
    {
      id: 'deep_work_50h',
      title: 'Meșterul Focusului (50h Deep Work)',
      description: 'Acumulează 50 ore reale de muncă profundă fără telefon',
      category: 'guild',
      unlocked: totalDeepWorkHours >= 50,
      progressText: `${totalDeepWorkHours} / 50 ore`,
      progressPercent: Math.min(100, Math.round((totalDeepWorkHours / 50) * 100)),
      monumentIcon: 'lantern',
    },
    {
      id: 'sleep_detox_14',
      title: 'Paznicul Nopții',
      description: '14 zile cu telefonul departe de pat & rutină de somn',
      category: 'clocktower',
      unlocked: detoxDays >= 14,
      progressText: `${detoxDays} / 14 seri`,
      progressPercent: Math.min(100, Math.round((detoxDays / 14) * 100)),
      monumentIcon: 'lantern',
    },
  ];

  return {
    asOfDate,
    season,
    townHallLevel,
    townHallTitle: TOWN_HALL_TITLES[townHallLevel] || 'Cetatea',
    population,
    roadTier,
    wallTier,
    currentStreak,
    bestStreak,
    missedConsecutiveDays,
    hasMist,
    resources,
    resourcesProduced,
    resourcesSpent,
    unlockedDistrictIds,
    activeConstructions,
    unlockedSecondaryModules,
    buildings,
    achievements,
    stats: {
      totalDaysLogged: logs.length,
      challengeDaysCompleted,
      totalWaterLiters: Number((totalWaterMl / 1000).toFixed(1)),
      totalWorkouts,
      totalTonnageKg: Math.round(totalTonnageKg),
      totalKmWalked,
      totalPagesRead,
      totalBooksFinished,
      totalDeepWorkHours,
      totalOutreachSent,
      totalIncomeRon,
      houseSavingsRon,
      avgSleepHours: sleepCount > 0 ? Number((sleepHoursSum / sleepCount).toFixed(1)) : 0,
      backRoutineDays,
      cleanDietDays: Math.floor(cleanDietDays),
      tennisReadinessPercent,
      latestWeightKg,
      latestWaistCm,
      latestLdl,
      constructionsCount,
    },
  };
}

/**
 * Generates an inspirational 365-day deterministic projection state (used ONLY in Timelapse Demo Mode
 * when the user wants to preview 1 full year of seasonal growth + active city construction!).
 */
export function buildOneYearTimelapseDemoState(baseState: CronicaState): CronicaState {
  const start = '2027-01-04';
  const dailyLogs: Record<string, DailyLog> = {};
  const workouts = [...baseState.workouts];
  const readingSessions = [...baseState.readingSessions];
  const deepWorkSessions = [...baseState.deepWorkSessions];
  const outreachContacts = [...baseState.outreachContacts];
  const financialEntries = [...baseState.financialEntries];
  const measurements = [...baseState.measurements];
  const memories = [...baseState.memories];

  for (let i = 0; i < 365; i++) {
    const d = addDaysISO(start, i);
    // Realistic ~88% adherence
    if (i % 9 === 8) continue;
    dailyLogs[d] = {
      date: d,
      planMode: i % 7 === 6 ? 'B' : 'A',
      habits: {
        water_morning: true,
        back_routine: true,
        airplane_morning: i % 5 !== 0,
        menu_respected: true,
        no_junk: true,
        water_full: true,
        workout_cardio: i % 7 < 5,
        deep_work: i % 7 < 5,
        phone_away_evening: true,
        evening_skincare: true,
        reading_15min: true,
      },
      waterMl: 2750,
      gregerItems: ['flaxseed', 'oats', 'berries', 'spices', 'greentea'],
      mealsCompleted: ['masa1', 'masa2', 'masa3'],
      sleepHours: 8,
      sleepQuality: 4,
      energyScore: 8,
      updatedAt: d,
    };

    if (i % 2 === 0) {
      workouts.push({
        id: `demo-w-${i}`,
        date: d,
        templateId: i % 4 === 0 ? 'upper_a' : 'lower_a',
        title: i % 4 === 0 ? 'Upper A' : 'Lower A',
        durationMin: 48,
        totalVolumeKg: 2600 + i * 8,
        treadmillKm: i % 6 === 0 ? 3.5 : 0,
        kneePainFree: true,
        exercises: [],
        createdAt: d,
      });
    }
    if (i % 2 === 1) {
      readingSessions.push({
        id: `demo-r-${i}`,
        bookId: 'book-greger-how-not-to-die',
        bookTitle: 'Cum să nu mori',
        date: d,
        pagesRead: 18,
        durationMin: 22,
      });
    }
    if (i % 7 < 5) {
      deepWorkSessions.push({
        id: `demo-dw-${i}`,
        date: d,
        category: 'fotografie',
        durationMin: 90,
        goal: 'Portofoliu & outreach Iași',
        completed: true,
        createdAt: d,
      });
    }
    if (i % 10 === 0) {
      outreachContacts.push({
        id: `demo-o-${i}`,
        name: `Contact Iași #${i / 10 + 1}`,
        contactType: 'fotografie',
        location: 'Iași',
        status: i % 40 === 0 ? 'rezervat' : 'contactat',
        estimatedValueRon: 2000,
        contactedAt: d,
      });
    }
    if (i % 30 === 0) {
      measurements.push({
        id: `demo-m-${i}`,
        date: d,
        weightKg: Number(Math.max(72.5, 80 - (i / 180) * 7).toFixed(1)),
        waistCm: Number(Math.max(82, 90 - (i / 180) * 6).toFixed(1)),
      });
      memories.push({
        id: `demo-mem-${i}`,
        date: d,
        title: `Jurnal Luna ${Math.floor(i / 30) + 1}`,
        location: 'Iași',
        category: 'progres',
        body: 'Evoluție constantă în Valea Cetății.',
      });
    }
  }

  const zero = { wood: 0, stone: 0, gold: 0, scrolls: 0 };
  const placedConstructions: Record<string, PlacedConstruction> = {
    'c-3': { slotId: 'c-3', itemId: 'street_lantern', level: 2, builtAtDate: addDaysISO(start, 10), costPaid: zero },
    'c-4': { slotId: 'c-4', itemId: 'cherry_tree', level: 2, builtAtDate: addDaysISO(start, 20), costPaid: zero },
    'c-6': { slotId: 'c-6', itemId: 'blacksmith', level: 3, builtAtDate: addDaysISO(start, 35), costPaid: zero },
    'c-14': { slotId: 'c-14', itemId: 'watermill', level: 3, builtAtDate: addDaysISO(start, 55), costPaid: zero },
    'c-8': { slotId: 'c-8', itemId: 'stone_wall', level: 3, builtAtDate: addDaysISO(start, 75), costPaid: zero },
    'c-10': { slotId: 'c-10', itemId: 'stone_gate', level: 2, builtAtDate: addDaysISO(start, 95), costPaid: zero },
    'c-1': { slotId: 'c-1', itemId: 'park_bench', level: 2, builtAtDate: addDaysISO(start, 110), costPaid: zero },
    'e-2': { slotId: 'e-2', itemId: 'photo_studio', level: 3, builtAtDate: addDaysISO(start, 135), costPaid: zero },
    'e-4': { slotId: 'e-4', itemId: 'orchard', level: 2, builtAtDate: addDaysISO(start, 155), costPaid: zero },
    'e-5': { slotId: 'e-5', itemId: 'tennis_court', level: 3, builtAtDate: addDaysISO(start, 180), costPaid: zero },
    'c-11': { slotId: 'c-11', itemId: 'plaza_fountain', level: 2, builtAtDate: addDaysISO(start, 200), costPaid: zero },
    'e-6': { slotId: 'e-6', itemId: 'villager_cottage', level: 2, builtAtDate: addDaysISO(start, 225), costPaid: zero },
    'n-3': { slotId: 'n-3', itemId: 'watchtower', level: 3, builtAtDate: addDaysISO(start, 255), costPaid: zero },
    'n-4': { slotId: 'n-4', itemId: 'monument_statue', level: 2, builtAtDate: addDaysISO(start, 285), costPaid: zero },
    'n-1': { slotId: 'n-1', itemId: 'alpine_pines', level: 2, builtAtDate: addDaysISO(start, 310), costPaid: zero },
    'c-9': { slotId: 'c-9', itemId: 'street_lantern', level: 2, builtAtDate: addDaysISO(start, 330), costPaid: zero },
    'e-9': { slotId: 'e-9', itemId: 'stone_bridge', level: 2, builtAtDate: addDaysISO(start, 345), costPaid: zero },
  };

  return {
    ...baseState,
    profile: {
      ...baseState.profile,
      previewTierOverride: null,
      previewAllDistricts: false,
      seasonMode: 'auto',
    },
    dailyLogs,
    workouts,
    readingSessions,
    deepWorkSessions,
    outreachContacts,
    financialEntries,
    measurements,
    memories,
    placedConstructions,
    unlockedDistricts: [
      { districtId: 'east_quarter', unlockedAtDate: addDaysISO(start, 125), costPaid: zero },
      { districtId: 'northern_highlands', unlockedAtDate: addDaysISO(start, 240), costPaid: zero },
    ],
  };
}
