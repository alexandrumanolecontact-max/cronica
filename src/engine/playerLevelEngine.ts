import type { CronicaState, HabitId } from '../types/cronica';

/**
 * Cronica v10.3 — Standalone Player Level & XP Engine (Lv 1 → Lv 100)
 *
 * Design principles:
 *  1. 100% independent of City / Town Hall / Building levels (pure personal progression number).
 *  2. Constant XP per task regardless of current level (fairly scaled by real-world difficulty).
 *  3. Smooth progressive curve: Lv 1 → 2 takes just 100 XP (instant Day-1 reward),
 *     increasing monotonically every level so reaching Lv 100 (~145,000 total XP)
 *     corresponds to ~80–90% daily consistency across 1 full year (365 days).
 *  4. 100% deterministic from CronicaState (Single Source of Truth — zero sync drift).
 */

export const MAX_PLAYER_LEVEL = 100;

/** Constant XP awarded per daily habit (scaled strictly by real effort/difficulty) */
export const HABIT_XP_TABLE: Record<HabitId, number> = {
  water_morning: 10,       // Easy quick morning win
  evening_skincare: 12,    // Easy evening care
  airplane_morning: 15,    // Discipline: no phone until 07:30
  phone_away_evening: 15,  // Discipline: phone away at 21:30
  water_full: 15,          // Consistency: 2.0 L ideal hydration target (+ bonus above)
  reading_15min: 20,       // Medium: 15 min physical book
  back_routine: 25,        // Medium: 10–14 min posture & spine
  menu_respected: 25,      // Medium-hard: anti-LDL + protein plan
  no_junk: 25,             // Medium-hard: zero fast-food / sugar
  workout_cardio: 35,      // Hard: full workout / Fitronic session
  deep_work: 40,           // Hard: 90 min focused career work
};

/** Constant XP awarded per granular real-life action (never changes with level) */
export const ACTION_XP_RULES = {
  waterPer500ml: 6,           // +6 XP per 0.5 L water (capped at 3.0 L/day = 36 XP)
  waterDailyCapSteps: 6,      // max 6 × 500 ml = 3.0 L/day
  mealCompleted: 5,           // +5 XP per clean meal checked (max 4/day = 20 XP)
  gregerItem: 3,              // +3 XP per Greger safe item (max 6/day = 18 XP)
  sleepGood75: 20,            // +20 XP for >= 7.5h sleep
  sleepOk70: 12,              // +12 XP for 7.0–7.49h sleep
  telemetryCheckin: 10,       // +10 XP for daily 15s telemetry check-in
  workoutFullSession: 75,     // +75 XP per full strength/cardio session
  workoutPrBonus: 25,         // +25 XP bonus per Personal Record broken
  postureSession: 20,         // +20 XP per dedicated posture/back session
  tennisKneeDrill: 25,        // +25 XP per patella stabilization drill block
  readingPerPage: 1.5,        // +1.5 XP per page read
  bookFinishedBonus: 120,     // +120 XP bonus when finishing a book
  deepWorkPerMin: 0.5,        // +1 XP per 2 min Deep Work (90 min = +45 XP)
  outreachContact: 15,        // +15 XP per outreach message/contact
  outreachBookedBonus: 150,   // +150 XP per client booked
  measurementLogged: 25,      // +25 XP per body / LDL measurement
  memoryLogged: 10,           // +10 XP per manual memory/photo
  tavernaExperience: 8,       // +8 XP per cultural experience logged
  timeCapsuleWritten: 30,     // +30 XP per sealed letter to future self
} as const;

/**
 * XP required to advance from `level` to `level + 1` (for level 1..99).
 * Formula: round((100 + 10*(L-1) + 0.272*(L-1)^2) / 10) * 10
 *  • Lv 1 → 2:   100 XP (easy first-day level-up)
 *  • Lv 10 → 11: 210 XP
 *  • Lv 25 → 26: 500 XP
 *  • Lv 50 → 51: 1,240 XP
 *  • Lv 75 → 76: 2,330 XP
 *  • Lv 99 → 100: 3,700 XP
 *  • Cumulative Lv 1 → Lv 100: ~145,150 XP (~1 full year at 80–90% daily consistency!)
 */
export function getXpStepForLevel(level: number): number {
  const L = Math.max(1, Math.min(MAX_PLAYER_LEVEL - 1, Math.floor(level)));
  const k = L - 1;
  const raw = 100 + 10 * k + 0.272 * k * k;
  return Math.round(raw / 10) * 10;
}

/** Precomputed cumulative XP floor required to reach each level 1..100 */
export const LEVEL_XP_FLOORS: number[] = (() => {
  const floors: number[] = [0, 0]; // index 1 = 0 XP (Lv 1)
  let acc = 0;
  for (let lv = 1; lv < MAX_PLAYER_LEVEL; lv++) {
    acc += getXpStepForLevel(lv);
    floors.push(acc);
  }
  return floors;
})();

export const TOTAL_XP_FOR_MAX_LEVEL = LEVEL_XP_FLOORS[MAX_PLAYER_LEVEL];

export function getPlayerRankTitle(level: number): string {
  if (level >= 100) return 'Legenda Capitalei';
  if (level >= 90) return 'Mare Maestru';
  if (level >= 75) return 'Maestru al Disciplinei';
  if (level >= 60) return 'Comandant Alpin';
  if (level >= 45) return 'Veteran';
  if (level >= 30) return 'Cavaler al Rutinei';
  if (level >= 20) return 'Cercetaș';
  if (level >= 10) return 'Călător';
  if (level >= 4) return 'Ucenic';
  return 'Începător';
}

export interface PlayerXpBreakdownItem {
  id: string;
  label: string;
  xp: number;
  accent: string;
}

export interface PlayerLevelStatus {
  level: number;
  maxLevel: number;
  isMaxLevel: boolean;
  rankTitle: string;
  totalXp: number;
  todayXp: number;
  currentLevelFloorXp: number;
  nextLevelTotalXp: number;
  xpIntoCurrentLevel: number;
  xpNeededForNextLevel: number;
  xpRemainingToNext: number;
  progressPercent: number;
  breakdown: PlayerXpBreakdownItem[];
}

export const XP_REFERENCE_GUIDE: { task: string; xpLabel: string; difficulty: 'Ușor' | 'Mediu' | 'Greu' }[] = [
  { task: 'Fiecare 0.5 L lichide (țintă 2 L, bonus până la 3 L)', xpLabel: '+6 XP', difficulty: 'Ușor' },
  { task: 'Masă curată din plan / aliment Greger', xpLabel: '+5 / +3 XP', difficulty: 'Ușor' },
  { task: '500 ml apă dimineața / Îngrijire seară', xpLabel: '+10 / +12 XP', difficulty: 'Ușor' },
  { task: 'Fără telefon dimineața sau seara', xpLabel: '+15 XP', difficulty: 'Ușor' },
  { task: 'Somn bun ≥ 7.5h / Citit 15 min', xpLabel: '+20 XP', difficulty: 'Mediu' },
  { task: 'Fiecare pagină citită', xpLabel: '+1.5 XP', difficulty: 'Mediu' },
  { task: 'Rutina de spate / Protecție rotulă', xpLabel: '+25 XP', difficulty: 'Mediu' },
  { task: 'Meniu LDL respectat / Zero junk food', xpLabel: '+25 XP', difficulty: 'Mediu' },
  { task: 'Deep Work (90 min bloc + obicei)', xpLabel: '+85 XP', difficulty: 'Greu' },
  { task: 'Sesiune completă Sală / Bandă (+ obicei)', xpLabel: '+110 XP', difficulty: 'Greu' },
  { task: 'Record Personal (PR) / Carte terminată', xpLabel: '+25 / +120 XP', difficulty: 'Greu' },
];

export function computePlayerLevel(state: CronicaState, todayISO: string): PlayerLevelStatus {
  let habitsXp = 0;
  let nutritionWaterXp = 0;
  let fitnessXp = 0;
  let readingXp = 0;
  let careerXp = 0;
  let sleepChronicleXp = 0;
  let todayXp = 0;

  // 1. Daily Logs (Habits, Water per 0.5L, Meals, Greger, Sleep, Telemetry)
  for (const log of Object.values(state.dailyLogs)) {
    const isToday = log.date === todayISO;
    let dayHabits = 0;
    for (const [hid, done] of Object.entries(log.habits || {})) {
      if (done) {
        dayHabits += HABIT_XP_TABLE[hid as HabitId] ?? 15;
      }
    }
    habitsXp += dayHabits;

    const waterSteps = Math.min(ACTION_XP_RULES.waterDailyCapSteps, Math.floor((log.waterMl || 0) / 500));
    const mealsCount = Math.min(4, (log.mealsCompleted || []).length);
    const gregerCount = Math.min(6, (log.gregerItems || []).length);
    const dayNutri =
      waterSteps * ACTION_XP_RULES.waterPer500ml +
      mealsCount * ACTION_XP_RULES.mealCompleted +
      gregerCount * ACTION_XP_RULES.gregerItem;
    nutritionWaterXp += dayNutri;

    let daySleepTel = 0;
    if (typeof log.sleepHours === 'number') {
      if (log.sleepHours >= 7.5) daySleepTel += ACTION_XP_RULES.sleepGood75;
      else if (log.sleepHours >= 7.0) daySleepTel += ACTION_XP_RULES.sleepOk70;
    }
    if (
      typeof log.moodScore === 'number' ||
      typeof log.backPainScore === 'number' ||
      typeof log.stepsCount === 'number'
    ) {
      daySleepTel += ACTION_XP_RULES.telemetryCheckin;
    }
    sleepChronicleXp += daySleepTel;

    if (isToday) {
      todayXp += dayHabits + dayNutri + daySleepTel;
    }
  }

  // 2. Workouts, PRs, Posture & Patella Drills
  for (const w of state.workouts) {
    const base = w.templateId === 'back_only' ? ACTION_XP_RULES.postureSession : ACTION_XP_RULES.workoutFullSession;
    const prBonus = (w.prBrokenNames?.length || 0) * ACTION_XP_RULES.workoutPrBonus;
    const add = base + prBonus;
    fitnessXp += add;
    if (w.date === todayISO) todayXp += add;
  }

  const kneeDrills = state.profile.tennisKneeState?.completedDrillsCount || 0;
  fitnessXp += kneeDrills * ACTION_XP_RULES.tennisKneeDrill;
  const kneeDrillsToday = (state.profile.tennisKneeState?.recentStabilityLog || []).filter(
    (e) => e.date === todayISO
  ).length;
  todayXp += kneeDrillsToday * ACTION_XP_RULES.tennisKneeDrill;

  // 3. Reading Sessions & Finished Books
  for (const r of state.readingSessions) {
    const add = Math.round(r.pagesRead * ACTION_XP_RULES.readingPerPage);
    readingXp += add;
    if (r.date === todayISO) todayXp += add;
  }
  const finishedBooks = state.books.filter((b) => b.status === 'finished').length;
  readingXp += finishedBooks * ACTION_XP_RULES.bookFinishedBonus;

  // 4. Deep Work & Outreach Career
  for (const dw of state.deepWorkSessions) {
    const add = Math.round(dw.durationMin * ACTION_XP_RULES.deepWorkPerMin);
    careerXp += add;
    if (dw.date === todayISO) todayXp += add;
  }
  for (const c of state.outreachContacts) {
    if (c.status !== 'de_contactat') {
      careerXp += ACTION_XP_RULES.outreachContact;
      if (c.contactedAt === todayISO) todayXp += ACTION_XP_RULES.outreachContact;
    }
    if (c.status === 'rezervat') {
      careerXp += ACTION_XP_RULES.outreachBookedBonus;
    }
  }

  // 5. Measurements, Manual Memories, Taverna & Time Capsules
  for (const m of state.measurements) {
    sleepChronicleXp += ACTION_XP_RULES.measurementLogged;
    if (m.date === todayISO) todayXp += ACTION_XP_RULES.measurementLogged;
  }
  for (const mem of state.memories) {
    if (!mem.autoGenerated) {
      sleepChronicleXp += ACTION_XP_RULES.memoryLogged;
      if (mem.date === todayISO) todayXp += ACTION_XP_RULES.memoryLogged;
    }
  }
  for (const exp of state.experiences || []) {
    sleepChronicleXp += ACTION_XP_RULES.tavernaExperience;
    if (exp.date === todayISO) todayXp += ACTION_XP_RULES.tavernaExperience;
  }
  sleepChronicleXp += (state.timeCapsules || []).length * ACTION_XP_RULES.timeCapsuleWritten;

  const totalXp = Math.max(
    0,
    Math.round(habitsXp + nutritionWaterXp + fitnessXp + readingXp + careerXp + sleepChronicleXp)
  );

  // Resolve current level (1..100) from precomputed cumulative floors
  let level = 1;
  for (let lv = MAX_PLAYER_LEVEL; lv >= 1; lv--) {
    if (totalXp >= LEVEL_XP_FLOORS[lv]) {
      level = lv;
      break;
    }
  }

  const isMaxLevel = level >= MAX_PLAYER_LEVEL;
  const currentLevelFloorXp = LEVEL_XP_FLOORS[level];
  const nextLevelTotalXp = isMaxLevel ? LEVEL_XP_FLOORS[MAX_PLAYER_LEVEL] : LEVEL_XP_FLOORS[level + 1];
  const xpIntoCurrentLevel = Math.max(0, totalXp - currentLevelFloorXp);
  const xpNeededForNextLevel = isMaxLevel ? 0 : Math.max(1, nextLevelTotalXp - currentLevelFloorXp);
  const xpRemainingToNext = isMaxLevel ? 0 : Math.max(0, nextLevelTotalXp - totalXp);
  const progressPercent = isMaxLevel
    ? 100
    : Math.min(99, Math.round((xpIntoCurrentLevel / xpNeededForNextLevel) * 100));

  const breakdown: PlayerXpBreakdownItem[] = [
    { id: 'habits', label: 'Obiceiuri Zilnice', xp: Math.round(habitsXp), accent: '#355E43' },
    { id: 'fitness', label: 'Sală, Spate & Rotulă', xp: Math.round(fitnessXp), accent: '#A6543A' },
    { id: 'nutrition', label: 'Apă & Nutriție', xp: Math.round(nutritionWaterXp), accent: '#3A6F8F' },
    { id: 'career', label: 'Deep Work & Carieră', xp: Math.round(careerXp), accent: '#B57F2E' },
    { id: 'reading', label: 'Lectură & Cărți', xp: Math.round(readingXp), accent: '#446072' },
    { id: 'chronicle', label: 'Somn, Analize & Jurnal', xp: Math.round(sleepChronicleXp), accent: '#695A82' },
  ];

  return {
    level,
    maxLevel: MAX_PLAYER_LEVEL,
    isMaxLevel,
    rankTitle: getPlayerRankTitle(level),
    totalXp,
    todayXp: Math.round(todayXp),
    currentLevelFloorXp,
    nextLevelTotalXp,
    xpIntoCurrentLevel,
    xpNeededForNextLevel,
    xpRemainingToNext,
    progressPercent,
    breakdown,
  };
}
