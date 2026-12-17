import type { TennisKneeState, WorkoutEntry } from '../types/cronica';

/**
 * Cronica v10.2 — 4-Phase Patella Stabilization & Return-to-Tennis Protocol
 * Designed specifically for patellar dislocation prevention:
 *  • Phase 1 (W1–6): Control & VMO activation
 *  • Phase 2 (W7–12): Eccentric control & lateral stability
 *  • Phase 3 (W13–18): Low impact & lateral braking (SAFETY-GATED: last 3 sessions must be 100% stable!)
 *  • Phase 4 (W19–24): Tennis footwork & progressive on-court ramp-up
 */

export type TennisKneePhaseNumber = 1 | 2 | 3 | 4;
export type ManualGreenLightKey = keyof TennisKneeState['greenLightTests'];
export type OnCourtStageKey = keyof TennisKneeState['onCourtStage'];

export interface TennisKneeDrill {
  id: string;
  order: number;
  name: string;
  prescription: string;
  timerSec?: number;
  cue: string;
}

export interface TennisKneePhaseConfig {
  phase: TennisKneePhaseNumber;
  title: string;
  shortTitle: string;
  weeksLabel: string;
  summary: string;
  requiresStabilityGate?: boolean;
  drills: TennisKneeDrill[];
}

export interface OnCourtStageSpec {
  key: OnCourtStageKey;
  weeks: string;
  title: string;
  detail: string;
}

export interface GreenLightCriterion {
  id: ManualGreenLightKey | 'lower_pain_free_25';
  order: number;
  title: string;
  detail: string;
  autoCalculated?: boolean;
}

export const TENNIS_KNEE_PHASES: TennisKneePhaseConfig[] = [
  {
    phase: 1,
    title: 'Faza 1 — Control & VMO',
    shortTitle: 'Control & VMO',
    weeksLabel: 'Săpt. 1–6',
    summary: 'Activare VMO (stabilizatorul medial al rotulei), aliniere strictă și control izometric fără impact.',
    drills: [
      {
        id: 'tk_quad_slr',
        order: 1,
        name: 'Quad Sets + SLR (Straight Leg Raise)',
        prescription: '3 × 12 / picior',
        cue: 'Încordează cvadricepsul lipind spatele genunchiului de saltea, apoi ridică piciorul perfect întins la 30°.',
      },
      {
        id: 'tk_patrick_step',
        order: 2,
        name: 'Patrick Step-Down (5–10 cm)',
        prescription: '3 × 10 / picior',
        cue: 'Pe un disc/carte de 5–10 cm, atingi ușor podeaua cu călcâiul opus — genunchiul rămâne strict pe degetul 2.',
      },
      {
        id: 'tk_wall_sit_towel',
        order: 3,
        name: 'Wall Sit cu prosop între genunchi',
        prescription: '3 × 40s',
        timerSec: 40,
        cue: 'Strânge ușor un prosop rulat între genunchi (activează adductorii + VMO), unghi 60–75°, zero durere.',
      },
      {
        id: 'tk_single_leg_balance',
        order: 4,
        name: 'Echilibru pe un picior la 15° flexie',
        prescription: '3 × 30s / picior',
        timerSec: 30,
        cue: 'Genunchi ușor îndoit (15°), bazin orizontal — fără tremur sau fugă a rotulei spre interior.',
      },
    ],
  },
  {
    phase: 2,
    title: 'Faza 2 — Excentric & Stabilitate',
    shortTitle: 'Excentric',
    weeksLabel: 'Săpt. 7–12',
    summary: 'Forță excentrică lentă (3s) și stabilitate în plan lateral pentru protecția tendonului rotulian.',
    drills: [
      {
        id: 'tk_lateral_stepdown',
        order: 1,
        name: 'Lateral Step-Down lent 3s (treaptă 12–15 cm)',
        prescription: '3 × 10 / picior',
        cue: 'Coborâre lentă de 3 secunde fără să cadă genunchiul spre interior (zero valgus dinamic).',
      },
      {
        id: 'tk_clock_reaches',
        order: 2,
        name: 'Clock Reaches pe un picior',
        prescription: '3 × 2 tururi / picior',
        cue: 'Stai stabil pe un picior ușor flexat și atingi ușor cu vârful celuilalt orele 12, 3, 6 și 9.',
      },
      {
        id: 'tk_lateral_lunge',
        order: 3,
        name: 'Fandare laterală controlată',
        prescription: '3 × 10 / picior',
        cue: 'Împingi șoldul înapoi, genunchiul pe linia vârfului, revenire fermă din călcâi.',
      },
      {
        id: 'tk_sl_wall_sit',
        order: 4,
        name: 'Single-Leg Wall Sit alternativ',
        prescription: '3 × 15–20s / picior',
        timerSec: 20,
        cue: 'Întinzi alternativ câte un picior 15–20s — construiește forță egală stânga-dreapta.',
      },
    ],
  },
  {
    phase: 3,
    title: 'Faza 3 — Impact Mic & Frânare Laterală',
    shortTitle: 'Frânare',
    weeksLabel: 'Săpt. 13–18',
    summary: 'Absorbție controlată de șoc și frânare laterală (deblocată doar după 3 sesiuni consecutive 100% stabile).',
    requiresStabilityGate: true,
    drills: [
      {
        id: 'tk_drop_stick',
        order: 1,
        name: 'Drop-to-Stick (aterizare moale și înghețare)',
        prescription: '3 × 8',
        cue: 'Ridică-te pe vârfuri și „cazi” rapid în poziție atletică (genunchi aliniați, aterizare silențioasă 2s).',
      },
      {
        id: 'tk_split_step',
        order: 2,
        name: 'Split-Step de tenis pe loc',
        prescription: '3 × 10',
        cue: 'Mic salt sincronizat de 2–3 cm cu aterizare elastică pe pernițe și genunchii stabili spre exterior.',
      },
      {
        id: 'tk_skater_stick',
        order: 3,
        name: 'Lateral Skater Step & Stick (pauză 3s)',
        prescription: '3 × 8 / parte',
        cue: 'Pas lateral energic cu frânare fermă pe un picior și menținere 3 secunde nemișcat.',
      },
      {
        id: 'tk_decel_3step',
        order: 4,
        name: 'Decelerație controlată pe 3 pași',
        prescription: '3 × 6 / parte',
        cue: '3 pași rapizi lateral → frânare lină pe marginea piciorului exterior cu șoldul jos (fără pivot brusc).',
      },
    ],
  },
  {
    phase: 4,
    title: 'Faza 4 — Joc de Picioare & Ramp-Up pe Teren',
    shortTitle: 'Pe Teren',
    weeksLabel: 'Săpt. 19–24',
    summary: 'Joc de picioare specific tenisului (Shadow Tennis) și revenire progresivă pe zgură/teren.',
    requiresStabilityGate: true,
    drills: [
      {
        id: 'tk_shadow_tennis',
        order: 1,
        name: 'Shadow Tennis (joc de picioare fără minge)',
        prescription: '10 min · 2×/săpt.',
        timerSec: 120,
        cue: 'Split-step → deplasare laterală → lovitură imaginară → recuperare în centru (runde de 2 min).',
      },
      {
        id: 'tk_split_brake_combo',
        order: 2,
        name: 'Split-Step + Frânare Laterală rapidă',
        prescription: '3 × 8 / parte',
        cue: 'Reacție rapidă cu aliniere impecabilă a rotulei pe frânare.',
      },
      {
        id: 'tk_skater_stick_p4',
        order: 3,
        name: 'Lateral Skater Stick cu schimbare direcție',
        prescription: '3 × 8 / parte',
        cue: 'Menține 2s controlat înainte de a împinge lin spre partea opusă.',
      },
      {
        id: 'tk_ankle_hip_flush',
        order: 4,
        name: 'Mobilitate gleznă & șold post-teren',
        prescription: '5 min',
        cue: 'Knee-to-Wall + 90/90 Hip Switches ca articulațiile să rămână elastice după joc.',
      },
    ],
  },
];

export const ON_COURT_RAMPUP_STAGES: OnCourtStageSpec[] = [
  {
    key: 's19_20_mini',
    weeks: 'Săpt. 19–20',
    title: 'Mini-tenis 30 min (fără sprinturi)',
    detail: 'Schimburi ușoare din careul de serviciu, accent pe split-step relaxat și zero alunecări bruște.',
  },
  {
    key: 's21_22_rally',
    weeks: 'Săpt. 21–22',
    title: 'Raliu 45 min la 75% intensitate',
    detail: 'Schimburi de pe linia de fund la ritm controlat, fără urmărirea mingilor imposibile.',
  },
  {
    key: 's23_24_match',
    weeks: 'Săpt. 23–24',
    title: 'Puncte / Meci complet 60 min',
    detail: 'Revenire completă pe teren cu încălzirea de 12 min înainte și stretching după joc.',
  },
];

export const GREEN_LIGHT_CRITERIA: GreenLightCriterion[] = [
  {
    id: 'lateral_step_down',
    order: 1,
    title: 'Lateral Step-Down: 10 rep curate fără valgus',
    detail: 'Pe treaptă de 12–15 cm, genunchiul nu fuge deloc spre interior pe niciun picior.',
  },
  {
    id: 'single_leg_wall_sit',
    order: 2,
    title: 'Single-Leg Wall Sit ≥ 30s (simetrie ≤ 10%)',
    detail: 'Reziști minim 30s pe fiecare picior cu diferență sub 10% între stângul și dreptul.',
  },
  {
    id: 'single_leg_hop_stick',
    order: 3,
    title: 'Single-Leg Hop & Stick stabil 3s fără aprehensiune',
    detail: 'Mic salt controlat pe un picior, aterizare liniștită 3s fără frică sau instabilitate.',
  },
  {
    id: 'lateral_skater_stick',
    order: 4,
    title: '8× Lateral Skater Stick curate pe fiecare parte',
    detail: 'Frânare laterală fermă, pauză 3s fără pierdere de echilibru sau durere.',
  },
  {
    id: 'lower_pain_free_25',
    order: 5,
    title: '≥ 25 sesiuni Lower pain-free (calculat automat)',
    detail: 'Se completează automat din istoricul tău de sesiuni Lower (B / E) fără dureri la genunchi.',
    autoCalculated: true,
  },
];

export function createDefaultTennisKneeState(): TennisKneeState {
  return {
    currentPhase: 1,
    completedDrillsCount: 0,
    recentStabilityLog: [],
    greenLightTests: {
      lateral_step_down: false,
      single_leg_wall_sit: false,
      single_leg_hop_stick: false,
      lateral_skater_stick: false,
    },
    onCourtStage: {
      s19_20_mini: false,
      s21_22_rally: false,
      s23_24_match: false,
    },
  };
}

export function resolveTennisKneeState(raw?: Partial<TennisKneeState> | null): TennisKneeState {
  const def = createDefaultTennisKneeState();
  if (!raw) return def;
  return {
    currentPhase:
      raw.currentPhase === 1 || raw.currentPhase === 2 || raw.currentPhase === 3 || raw.currentPhase === 4
        ? raw.currentPhase
        : 1,
    completedDrillsCount:
      typeof raw.completedDrillsCount === 'number' && Number.isFinite(raw.completedDrillsCount) && raw.completedDrillsCount >= 0
        ? Math.round(raw.completedDrillsCount)
        : 0,
    recentStabilityLog: Array.isArray(raw.recentStabilityLog) ? raw.recentStabilityLog : [],
    greenLightTests: {
      lateral_step_down: Boolean(raw.greenLightTests?.lateral_step_down),
      single_leg_wall_sit: Boolean(raw.greenLightTests?.single_leg_wall_sit),
      single_leg_hop_stick: Boolean(raw.greenLightTests?.single_leg_hop_stick),
      lateral_skater_stick: Boolean(raw.greenLightTests?.lateral_skater_stick),
    },
    onCourtStage: {
      s19_20_mini: Boolean(raw.onCourtStage?.s19_20_mini),
      s21_22_rally: Boolean(raw.onCourtStage?.s21_22_rally),
      s23_24_match: Boolean(raw.onCourtStage?.s23_24_match),
    },
  };
}

export function getTennisKneePhaseConfig(phase: TennisKneePhaseNumber): TennisKneePhaseConfig {
  return TENNIS_KNEE_PHASES.find((p) => p.phase === phase) || TENNIS_KNEE_PHASES[0];
}

/**
 * Automatic Phase 3 Impact Safety Gate:
 * Returns true ONLY if the last 3 logged knee drill sessions were ALL `100% stabil`.
 */
export function hasThreeConsecutiveStableSessions(tk: TennisKneeState): boolean {
  const log = tk.recentStabilityLog || [];
  if (log.length < 3) return false;
  const last3 = log.slice(-3);
  return last3.every((entry) => entry.stable === true);
}

export function getRecentStabilityStreak(tk: TennisKneeState): number {
  const log = tk.recentStabilityLog || [];
  let streak = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    if (log[i].stable) streak++;
    else break;
  }
  return streak;
}

/**
 * Pure transition when user completes a patella drill block (from B/C/E mini-block or Tenis tab).
 * Enforces:
 *  • If `stable === false` ("Ușor disconfort"), NEVER advances phase!
 *  • Cannot auto-advance into Phase 3 (Impact) unless last 3 sessions are ALL `100% stabil`!
 */
export function applyTennisKneeDrillOutcome(
  current: TennisKneeState,
  dateISO: string,
  stable: boolean
): { next: TennisKneeState; advancedToPhase: TennisKneePhaseNumber | null; blockedByGate: boolean } {
  const nextCount = current.completedDrillsCount + 1;
  const nextLog = [
    ...current.recentStabilityLog,
    { date: dateISO, stable, phase: current.currentPhase },
  ].slice(-15);

  const tentative: TennisKneeState = {
    ...current,
    completedDrillsCount: nextCount,
    recentStabilityLog: nextLog,
  };

  if (!stable) {
    return { next: tentative, advancedToPhase: null, blockedByGate: false };
  }

  let nextPhase = current.currentPhase;
  let blockedByGate = false;

  if (current.currentPhase === 1 && nextCount >= 12) {
    nextPhase = 2;
  } else if (current.currentPhase === 2 && nextCount >= 24) {
    if (hasThreeConsecutiveStableSessions(tentative)) {
      nextPhase = 3;
    } else {
      blockedByGate = true;
    }
  } else if (current.currentPhase === 3 && nextCount >= 36) {
    if (hasThreeConsecutiveStableSessions(tentative)) {
      nextPhase = 4;
    } else {
      blockedByGate = true;
    }
  }

  return {
    next: { ...tentative, currentPhase: nextPhase },
    advancedToPhase: nextPhase !== current.currentPhase ? nextPhase : null,
    blockedByGate,
  };
}

export interface GreenLightSummary {
  passedCount: number;
  totalCount: 5;
  isGreenLight: boolean;
  lowerPainFreeCount: number;
  lowerPainFreePassed: boolean;
  badgeText: string;
}

export function computeGreenLightStatus(
  tk: TennisKneeState,
  workouts: WorkoutEntry[]
): GreenLightSummary {
  const lowerPainFreeCount = workouts.filter(
    (w) =>
      (w.templateId === 'lower_a' || w.templateId === 'lower_b' || w.sessionType === 'B' || w.sessionType === 'E') &&
      w.kneePainFree !== false
  ).length;
  const lowerPainFreePassed = lowerPainFreeCount >= 25;

  const manualPassed =
    (tk.greenLightTests.lateral_step_down ? 1 : 0) +
    (tk.greenLightTests.single_leg_wall_sit ? 1 : 0) +
    (tk.greenLightTests.single_leg_hop_stick ? 1 : 0) +
    (tk.greenLightTests.lateral_skater_stick ? 1 : 0);

  const passedCount = manualPassed + (lowerPainFreePassed ? 1 : 0);
  const isGreenLight = passedCount === 5;

  return {
    passedCount,
    totalCount: 5,
    isGreenLight,
    lowerPainFreeCount,
    lowerPainFreePassed,
    badgeText: isGreenLight
      ? 'LUMINĂ VERDE PENTRU TEREN (5/5 teste trecute)'
      : `În Pregătire (Faza ${tk.currentPhase}/4)`,
  };
}
