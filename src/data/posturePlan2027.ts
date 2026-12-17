import type { CronicaState } from '../types/cronica';
import { addDaysISO } from '../engine/cityEngine';

/**
 * Cronica v10.1 — 4-Phase Posture & Spine Straightening Protocol (2027)
 * Synced automatically with `workoutProgramState` Phase 1..4 (or manually selectable).
 * Supports Plan A (12–14 min, all 8 exercises) & Plan B (5 min, exercises #1, #4, #5, 1 set of #6).
 */

export type PosturePhaseNumber = 1 | 2 | 3 | 4;
export type PosturePlanMode = 'A' | 'B';

export interface PostureExerciseStep {
  id: string;
  order: number; // 1..8
  name: string;
  prescription: string;
  planBPrescription?: string;
  includedInPlanB?: boolean;
  /** Defined for timed exercises (30s / 60s) so Guided Player runs an automatic countdown */
  timerSec?: number;
  timerSets?: number;
  planBTimerSets?: number;
  equipmentTag: string;
  cue: string;
  kneelingMatTip?: boolean;
}

export interface PosturePhaseConfig {
  phase: PosturePhaseNumber;
  title: string;
  shortTitle: string;
  monthsLabel: string;
  summary: string;
  planADurationMin: number;
  planBDurationMin: number;
  microBreaksReminder?: string;
  exercises: PostureExerciseStep[];
}

export interface ErgonomicRule {
  id: string;
  title: string;
  detail: string;
}

export const ERGONOMIC_DAILY_RULES: ErgonomicRule[] = [
  {
    id: 'eye_level_screen',
    title: 'Ecran la nivelul ochilor',
    detail: 'Ridică laptopul/monitorul astfel încât treimea superioară să fie la nivelul privirii — elimină „capul de țestoasă”.',
  },
  {
    id: 'doorway_10s',
    title: 'Regula tocului de ușă (10s)',
    detail: 'De fiecare dată când treci printr-un prag de ușă, sprijină antebrațele 10 secunde și deschide pieptul.',
  },
  {
    id: 'phone_higher',
    title: 'Telefonul mai sus',
    detail: 'Ridică telefonul spre nivelul pieptului/ochilor în loc să apleci bărbia în piept (salvează 15+ kg presiune pe cervicală).',
  },
];

export function getPosturePhaseConfig(phase: PosturePhaseNumber): PosturePhaseConfig {
  const isPhase2 = phase === 2;
  const isPhase3 = phase === 3;
  const isPhase4 = phase === 4;

  const baseMeta: Record<
    PosturePhaseNumber,
    { title: string; shortTitle: string; monthsLabel: string; summary: string; planAMin: number; microBreaks?: string }
  > = {
    1: {
      title: 'Faza 1 — Deblocare',
      shortTitle: 'Deblocare',
      monthsLabel: 'Lunile 1–3',
      summary: 'Deschide pieptul & coloana toracică, activează mușchii posturali profunzi.',
      planAMin: 13,
    },
    2: {
      title: 'Faza 2 — Control',
      shortTitle: 'Control',
      monthsLabel: 'Lunile 4–6',
      summary: 'Pauză 3s sus la Y-T-W + Prone Swimmers pentru mobilitate scapulară activă.',
      planAMin: 13,
    },
    3: {
      title: 'Faza 3 — Întărire',
      shortTitle: 'Întărire',
      monthsLabel: 'Lunile 7–9',
      summary: 'Prone T & W pe banca 30° cu ganterele fixe 2 kg + Reverse Table Top.',
      planAMin: 14,
    },
    4: {
      title: 'Faza 4 — Postură Automată',
      shortTitle: 'Automată',
      monthsLabel: 'Lunile 10–12',
      summary: 'Flux continuu complet de 12 min cu pauze minime + micro-pauze ergonomice zilnice.',
      planAMin: 12,
      microBreaks: 'Micro-pauze ergonomice: la fiecare 45–60 min la birou, 10s piept deschis + 5 Chin Tucks.',
    },
  };

  const meta = baseMeta[phase];

  const step3: PostureExerciseStep =
    isPhase2 || isPhase4
      ? {
          id: 'open_books_swimmers',
          order: 3,
          name: 'Open Books + Prone Swimmers',
          prescription: isPhase4 ? '6/parte + 8 rep fluide' : '1×8/parte (2s) + 8 Prone Swimmers lente',
          equipmentTag: 'Saltea',
          cue: 'Un set curat de Open Books pe fiecare parte, urmat de 8 Prone Swimmers lente pe burtă fără să atingi podeaua.',
        }
      : {
          id: 'open_books',
          order: 3,
          name: 'Open Books (rotații toracice)',
          prescription: '8/parte · pauză 2s',
          equipmentTag: 'Saltea',
          cue: 'Culcat pe o parte, genunchii lipiți de podea; deschide brațul de sus spre partea opusă urmărindu-l cu privirea.',
        };

  const step6: PostureExerciseStep =
    isPhase3 || isPhase4
      ? {
          id: 'prone_tw_2kg',
          order: 6,
          name: 'Prone T & W pe bancă 30° cu 2 kg fixe',
          prescription: isPhase4 ? '2 × 10 fluid (pauză 2s sus)' : '2 × 10 · pauză 2s sus',
          planBPrescription: '1 × 10 · pauză 2s sus (Plan B)',
          includedInPlanB: true,
          equipmentTag: 'Bancă 30° · 2 kg fixe',
          cue: 'Pieptul sprijinit pe banca 30°, ganterele fixe de 2 kg; ridică brațele în T și W strângând omoplații 2 secunde.',
        }
      : {
          id: 'prone_ytw',
          order: 6,
          name: 'Prone Y-T-W pe saltea sau bancă 30°',
          prescription: isPhase2 ? '2 × 6 cicluri · pauză 3s sus' : '2 × 6 cicluri · pauză 2s sus',
          planBPrescription: isPhase2 ? '1 × 6 cicluri · pauză 3s sus (Plan B)' : '1 × 6 cicluri · pauză 2s sus (Plan B)',
          includedInPlanB: true,
          equipmentTag: 'Saltea / Bancă 30°',
          cue: isPhase2
            ? 'Degetele mari spre tavan, gâtul relaxat — menține 3 secunde sus pe fiecare literă Y, T și W.'
            : 'Degetele mari spre tavan, gâtul lung și relaxat — menține 2 secunde sus pe fiecare literă Y, T și W.',
        };

  const step7: PostureExerciseStep =
    isPhase3 || isPhase4
      ? {
          id: 'reverse_table_glute',
          order: 7,
          name: 'Reverse Table Top + Bird-Dog',
          prescription: isPhase4 ? '2 × 30s + 8/parte fluid' : '2 × 25–30s + 8/parte Bird-Dog (3s)',
          timerSec: 30,
          timerSets: 2,
          equipmentTag: 'Saltea',
          kneelingMatTip: true,
          cue: 'Reverse Table Top: ridică bazinul spre tavan deschizând umerii 25–30s; apoi Bird-Dog lent cu coloana neutră.',
        }
      : {
          id: 'glute_bridge_birddog',
          order: 7,
          name: 'Glute Bridge + Bird-Dog',
          prescription: '15 rep + 8/parte (pauză 3s)',
          equipmentTag: 'Saltea',
          kneelingMatTip: true,
          cue: '15 poduri fesiere cu contracție sus, apoi Bird-Dog menținut 3s fără să rotești bazinul.',
        };

  const exercises: PostureExerciseStep[] = [
    {
      id: 'doorway_stretch',
      order: 1,
      name: 'Doorway Chest Stretch (90° & 120°)',
      prescription: '2 × 30s (90° și 120°)',
      planBPrescription: '2 × 30s (90° și 120°)',
      includedInPlanB: true,
      timerSec: 30,
      timerSets: 2,
      planBTimerSets: 2,
      equipmentTag: 'Toc de ușă',
      cue: 'Antebrațele pe tocul ușii (set 1 la 90°, set 2 la 120°), pas ușor înainte fără să arcuiești lombarul.',
    },
    {
      id: 'bench_thoracic_ext',
      order: 2,
      name: 'Extensie toracică pe bancă 0°',
      prescription: '10 rep lente · pauză 3s jos',
      equipmentTag: 'Bancă 0°',
      kneelingMatTip: true,
      cue: 'Coatele sprijinite pe bancă, cobori pieptul lent spre podea expirând 3s — deschide spatele superior.',
    },
    step3,
    {
      id: 'wall_chin_tucks',
      order: 4,
      name: 'Chin Tucks la perete',
      prescription: '2 × 12 · pauză 3s',
      planBPrescription: '2 × 12 · pauză 3s',
      includedInPlanB: true,
      equipmentTag: 'Perete',
      cue: 'Spatele și capul lipite de perete; trage bărbia ușor spre gât („bărbie dublă”) menținând 3s, fără să privești jos.',
    },
    {
      id: 'wall_angels',
      order: 5,
      name: 'Wall Angels',
      prescription: '2 × 10 · lent',
      planBPrescription: '2 × 10 · lent',
      includedInPlanB: true,
      equipmentTag: 'Perete',
      cue: 'Lombarul, umerii și dosul palmelor spre perete; glisează brațele lent sus-jos fără să ridici umerii la urechi.',
    },
    step6,
    step7,
    {
      id: 'wall_posture_reset',
      order: 8,
      name: 'Posture Reset la perete',
      prescription: '60s · 5 respirații lente',
      timerSec: 60,
      timerSets: 1,
      equipmentTag: 'Perete',
      cue: 'Călcâie aproape de perete, fese, omoplați și ceafă aliniate — 5 respirații adânci ca să memorezi postura dreaptă.',
    },
  ];

  return {
    phase,
    title: meta.title,
    shortTitle: meta.shortTitle,
    monthsLabel: meta.monthsLabel,
    summary: meta.summary,
    planADurationMin: meta.planAMin,
    planBDurationMin: 5,
    microBreaksReminder: meta.microBreaks,
    exercises,
  };
}

export function getStepsForPlanMode(config: PosturePhaseConfig, mode: PosturePlanMode): PostureExerciseStep[] {
  if (mode === 'A') return config.exercises;
  return config.exercises.filter((ex) => ex.includedInPlanB);
}

export interface PostureStatsSummary {
  consecutivePostureDays: number;
  totalPostureMinutes2027: number;
  totalPostureDays: number;
  loggedBackOnlyToday: boolean;
}

/**
 * Deterministic posture statistics using strictly Europe/Bucharest `todayISO`.
 * Counts consecutive days with `back_routine === true` OR a `back_only` workout,
 * and totals minutes across 2027 without double-counting the same day.
 */
export function computePostureStats(state: CronicaState, todayISO: string): PostureStatsSummary {
  const activeDates = new Set<string>();
  const backOnlyMinutesByDate = new Map<string, number>();

  for (const w of state.workouts) {
    if (w.templateId === 'back_only') {
      activeDates.add(w.date);
      backOnlyMinutesByDate.set(w.date, (backOnlyMinutesByDate.get(w.date) || 0) + (w.durationMin || 12));
    }
  }

  for (const log of Object.values(state.dailyLogs)) {
    if (log.habits.back_routine) {
      activeDates.add(log.date);
    }
  }

  // Consecutive posture streak ending today or yesterday
  let streak = 0;
  let cursor = activeDates.has(todayISO) ? todayISO : addDaysISO(todayISO, -1);
  while (activeDates.has(cursor)) {
    streak++;
    cursor = addDaysISO(cursor, -1);
  }

  // Total posture minutes (prefer exact back_only logged duration, fallback 12 min for checked habit days)
  let totalMinutes = 0;
  for (const d of activeDates) {
    const exactMin = backOnlyMinutesByDate.get(d);
    totalMinutes += exactMin !== undefined ? exactMin : 12;
  }

  return {
    consecutivePostureDays: streak,
    totalPostureMinutes2027: Math.round(totalMinutes),
    totalPostureDays: activeDates.size,
    loggedBackOnlyToday: backOnlyMinutesByDate.has(todayISO),
  };
}
