import type { SessionType2027, WorkoutEntry, WorkoutProgramState } from '../types/cronica';
import {
  calculatePlateLoading,
  DEFAULT_EQUIPMENT_CONFIG,
  getMaxPlatesForMode,
  getNextPlateStep,
  type EquipmentConfig,
  type EquipmentMode,
  type PlateLoadingPlan,
} from '../engine/plateCalculator';

/**
 * Cronica v10.0 — Complete 1-Year (2027) Non-Calendar Session Queue Engine
 * 260 numbered sessions (52 cycles × 5 session types A/B/C/D/E) across 4 Macro-Phases
 * + Automatic Deload cycles (7, 13, 20, 26, 33, 39, 46) + Annual Evaluation Cycle (52).
 *
 * Tailored strictly to home inventory:
 *  • 2 adjustable dumbbells (default 1.5 kg handle)
 *  • 1 EZ-bar (default 5.5 kg)
 *  • 20 kg movable plates (6×2 kg + 8×1 kg)
 *  • 2×2 kg fixed dumbbells
 *  • Adjustable bench (0° / 30° / 45° / 80°)
 *  • Fitronic D6000 treadmill (strictly Nivel 1–20 — NO invented percentages!)
 *  • Thin yoga mat (kneeling comfort reminder included automatically)
 */

export type BenchAngle = '0°' | '30°' | '45°' | '80°' | 'Podea' | 'Bandă';

export interface ProtocolStep {
  id: string;
  label: string;
  durationOrReps: string;
  timerSec?: number;
  kneelingMatTip?: boolean;
}

export interface SessionExerciseSpec {
  /** Canonical ID shared across all 4 phases for unbroken PR & 1RM curves */
  id: string;
  name: string;
  equipment: EquipmentMode;
  benchAngle: BenchAngle;
  sets: number;
  repsLabel: string;
  repsMin: number;
  repsMax: number;
  restSec: number;
  tempo: string;
  rir: string;
  /** Recommended starting PLATES kg (excluding bar/handle) */
  startPlatesKg: number;
  /** True for unilateral or per-side work */
  perSide?: boolean;
  /** Optional Fitronic D6000 level range (strictly Nivel X) */
  fitronicLevel?: string;
  fitronicSpeed?: string;
  cue: string;
  kneelingMatTip?: boolean;
}

export interface MacroPhaseInfo {
  phase: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  sessionRange: [number, number];
  cycleRange: [number, number];
  defaultTempo: string;
  defaultRir: string;
  deloadCycles: number[];
  summary: string;
}

export interface SessionPlan2027 {
  sessionNumber: number; // 1..260
  cycleNumber: number; // 1..52
  phase: MacroPhaseInfo;
  sessionType: SessionType2027;
  /** Maps seamlessly to existing WorkoutEntry.templateId for cityEngine & analytics */
  legacyTemplateId: 'upper_a' | 'lower_a' | 'treadmill' | 'upper_b' | 'lower_b';
  title: string;
  shortTitle: string;
  subtitle: string;
  estimatedMin: number;
  isDeload: boolean;
  isAnnualEvaluation: boolean;
  isLowerBody: boolean;
  hasTreadmill: boolean;
  defaultTreadmillLevel: number;
  defaultTreadmillKm: number;
  treadmillPrescription?: string;
  warmupTitle: string;
  warmupMin: number;
  warmupSteps: ProtocolStep[];
  exercises: SessionExerciseSpec[];
  cooldownTitle: string;
  cooldownMin: number;
  cooldownSteps: ProtocolStep[];
}

export interface SmartExercisePrescription {
  spec: SessionExerciseSpec;
  prescribedSets: number;
  suggestedPlatesKg: number;
  platePlan: PlateLoadingPlan;
  progressionStatus: 'progress_up' | 'ceiling_tempo' | 'knee_hold' | 'deload' | 'normal';
  progressionBadge?: string;
  lastSummary?: string;
}

export const TOTAL_SESSIONS_2027 = 260;
export const DELOAD_CYCLES = [7, 13, 20, 26, 33, 39, 46] as const;
export const ANNUAL_EVALUATION_CYCLE = 52;

export const MACRO_PHASES_2027: MacroPhaseInfo[] = [
  {
    phase: 1,
    name: 'Faza 1 — Fundație, Tehnică & Protecție Articulară',
    shortName: 'Fundație',
    sessionRange: [1, 65],
    cycleRange: [1, 13],
    defaultTempo: '2-0-1-0',
    defaultRir: 'RIR 2–3',
    deloadCycles: [7, 13],
    summary: 'Formă impecabilă, întărire tendoane & stabilitate rotulă, 3 serii controlate.',
  },
  {
    phase: 2,
    name: 'Faza 2 — Hipertrofie & Recompoziție',
    shortName: 'Hipertrofie',
    sessionRange: [66, 130],
    cycleRange: [14, 26],
    defaultTempo: '3-1-1-0',
    defaultRir: 'RIR 1–2',
    deloadCycles: [20, 26],
    summary: 'Coborâre lentă 3s + pauză 1s, 4 serii principale, Bulgarian Split Squat & deficit.',
  },
  {
    phase: 3,
    name: 'Faza 3 — Forță Unilaterală, Densitate & Atletism',
    shortName: 'Forță & Atletism',
    sessionRange: [131, 195],
    cycleRange: [27, 39],
    defaultTempo: '3-1-1-0',
    defaultRir: 'RIR 1',
    deloadCycles: [33, 39],
    summary: 'Unilateral greu pe 1 ganteră, repetări 1.5, superseturi & VO2max fără impact.',
  },
  {
    phase: 4,
    name: 'Faza 4 — Definire, Rezistență Atletică & Longevitate',
    shortName: 'Definire & Peak',
    sessionRange: [196, 260],
    cycleRange: [40, 52],
    defaultTempo: '4-1-1-0',
    defaultRir: 'RIR 0–1',
    deloadCycles: [46],
    summary: 'Mechanical Drop Sets, tempo 4-1-1-0, intervale Nivel 16–20 & Evaluare Anuală C52.',
  },
];

export const SESSION_TYPE_META: Record<
  SessionType2027,
  {
    title: string;
    shortTitle: string;
    subtitle: string;
    legacyTemplateId: 'upper_a' | 'lower_a' | 'treadmill' | 'upper_b' | 'lower_b';
    isLower: boolean;
    accent: string;
  }
> = {
  A: {
    title: 'Upper Push & Postură',
    shortTitle: 'Upper Push',
    subtitle: 'Piept · Umeri · Triceps · Spate superior',
    legacyTemplateId: 'upper_a',
    isLower: false,
    accent: '#A6543A',
  },
  B: {
    title: 'Lower Forță & Protecție Rotulă',
    shortTitle: 'Lower Forță',
    subtitle: 'Fesieri · Hamstrings · Cvadriceps controlat · Core',
    legacyTemplateId: 'lower_a',
    isLower: true,
    accent: '#355E43',
  },
  C: {
    title: 'Cardio Fitronic D6000 + Core & Elasticitate',
    shortTitle: 'Cardio & Core',
    subtitle: 'Inimă / LDL · Core · Mobilitate „20 de ani”',
    legacyTemplateId: 'treadmill',
    isLower: false,
    accent: '#3A6F8F',
  },
  D: {
    title: 'Upper Pull & Brațe',
    shortTitle: 'Upper Pull',
    subtitle: 'Spate dens & postură · Biceps · Antebrațe',
    legacyTemplateId: 'upper_b',
    isLower: false,
    accent: '#8F5B28',
  },
  E: {
    title: 'Lower Unilateral, Atletism & Bandă',
    shortTitle: 'Lower Atletic',
    subtitle: 'Stabilitate rotulă/tenis · Fesier mijlociu · Finisher D6000',
    legacyTemplateId: 'lower_b',
    isLower: true,
    accent: '#5B4D7A',
  },
};

export function createDefaultWorkoutProgramState(): WorkoutProgramState {
  return {
    currentSessionNumber: 1,
    completedSessionNumbers: [],
    restDaysLogged: [],
    dumbbellHandleKg: DEFAULT_EQUIPMENT_CONFIG.dumbbellHandleKg,
    ezBarKg: DEFAULT_EQUIPMENT_CONFIG.ezBarKg,
  };
}

export function resolveWorkoutProgramState(
  raw?: Partial<WorkoutProgramState> | null
): WorkoutProgramState {
  const def = createDefaultWorkoutProgramState();
  if (!raw) return def;
  return {
    currentSessionNumber:
      typeof raw.currentSessionNumber === 'number' && Number.isFinite(raw.currentSessionNumber)
        ? Math.min(TOTAL_SESSIONS_2027, Math.max(1, Math.round(raw.currentSessionNumber)))
        : 1,
    completedSessionNumbers: Array.isArray(raw.completedSessionNumbers)
      ? Array.from(new Set(raw.completedSessionNumbers.filter((n) => n >= 1 && n <= TOTAL_SESSIONS_2027))).sort(
          (a, b) => a - b
        )
      : [],
    restDaysLogged: Array.isArray(raw.restDaysLogged) ? Array.from(new Set(raw.restDaysLogged)).sort() : [],
    dumbbellHandleKg:
      typeof raw.dumbbellHandleKg === 'number' && Number.isFinite(raw.dumbbellHandleKg) && raw.dumbbellHandleKg >= 0
        ? raw.dumbbellHandleKg
        : def.dumbbellHandleKg,
    ezBarKg:
      typeof raw.ezBarKg === 'number' && Number.isFinite(raw.ezBarKg) && raw.ezBarKg >= 0 ? raw.ezBarKg : def.ezBarKg,
  };
}

export function getPhaseForSession(sessionNumber: number): MacroPhaseInfo {
  const n = Math.min(TOTAL_SESSIONS_2027, Math.max(1, Math.round(sessionNumber)));
  return (
    MACRO_PHASES_2027.find((p) => n >= p.sessionRange[0] && n <= p.sessionRange[1]) || MACRO_PHASES_2027[0]
  );
}

export function getSessionTypeForNumber(sessionNumber: number): SessionType2027 {
  const idx = ((Math.max(1, Math.round(sessionNumber)) - 1) % 5 + 5) % 5;
  return (['A', 'B', 'C', 'D', 'E'] as const)[idx];
}

// =============================================================================
// WARMUP & COOLDOWN PROTOCOLS (EXACT SPEC)
// =============================================================================

const WARMUP_UPPER: ProtocolStep[] = [
  { id: 'wu-u1', label: 'Bandă Fitronic D6000 — mers ușor (Nivel 2 · 4.5 km/h)', durationOrReps: '3 min', timerSec: 180 },
  { id: 'wu-u2', label: 'Cat-Cow lente (mobilizare coloană)', durationOrReps: '10 rep', kneelingMatTip: true },
  { id: 'wu-u3', label: 'Open Books (rotații toracice culcat pe o parte)', durationOrReps: '8/parte' },
  { id: 'wu-u4', label: 'Wall Angels (spate & brațe lipite de perete)', durationOrReps: '12 rep' },
  { id: 'wu-u5', label: 'Rotații brațe înainte/înapoi', durationOrReps: '15 rep' },
  { id: 'wu-u6', label: 'Rotații externe umeri cu ganterele fixe de 2 kg', durationOrReps: '12 rep' },
  { id: 'wu-u7', label: 'Set ramp-up (50% greutate) la primul exercițiu', durationOrReps: '1×12 rep' },
];

const WARMUP_LOWER: ProtocolStep[] = [
  { id: 'wu-l1', label: 'Bandă Fitronic D6000 — mers înclinat blând (Nivel 4 · 4.5 km/h)', durationOrReps: '4 min', timerSec: 240 },
  { id: 'wu-l2', label: 'Leg Swings față-spate (sprijinit de perete)', durationOrReps: '10/parte' },
  { id: 'wu-l3', label: 'Mobilizare gleznă la perete (Knee-to-Wall)', durationOrReps: '10/parte' },
  { id: 'wu-l4', label: "World's Greatest Stretch (șold + toracic)", durationOrReps: '8/parte', kneelingMatTip: true },
  { id: 'wu-l5', label: 'Glute Bridges (pauză 2s sus, activare fesieri)', durationOrReps: '15 rep' },
  { id: 'wu-l6', label: 'Ridicări laterale de picior din culcat (fesier mijlociu)', durationOrReps: '12/parte' },
  { id: 'wu-l7', label: 'Genuflexiuni lente fără greutate la bancă (genunchi pe vârfuri)', durationOrReps: '10 rep' },
];

const WARMUP_CARDIO: ProtocolStep[] = [
  { id: 'wu-c1', label: 'Bandă Fitronic D6000 — mers progresiv (Nivel 1 → 4 · 4.0 → 5.0 km/h)', durationOrReps: '5 min', timerSec: 300 },
  { id: 'wu-c2', label: 'Cat-Cow lente + rotații de șold', durationOrReps: '10 + 10 rep', kneelingMatTip: true },
];

const COOLDOWN_UPPER: ProtocolStep[] = [
  { id: 'cd-u1', label: 'Doorway Chest Stretch (deschidere piept & umeri)', durationOrReps: '2×45s/parte', timerSec: 45 },
  { id: 'cd-u2', label: "Child's Pose cu întindere laterală", durationOrReps: '2×45s', timerSec: 45, kneelingMatTip: true },
  { id: 'cd-u3', label: 'Thread the Needle (mobilitate toracică)', durationOrReps: '45s/parte', timerSec: 45, kneelingMatTip: true },
  { id: 'cd-u4', label: 'Neck & Upper Trap Release (eliberare trapez)', durationOrReps: '30s/parte', timerSec: 30 },
  { id: 'cd-u5', label: 'Respirație diafragmatică 4-4-6', durationOrReps: '2 min', timerSec: 120 },
];

const COOLDOWN_LOWER: ProtocolStep[] = [
  { id: 'cd-l1', label: 'Couch / Kneeling Hip Flexor Stretch', durationOrReps: '2×45s/parte', timerSec: 45, kneelingMatTip: true },
  { id: 'cd-l2', label: 'Figure-4 Glute Stretch pe spate', durationOrReps: '2×45s/parte', timerSec: 45 },
  { id: 'cd-l3', label: 'Seated Hamstring Stretch (fără rotunjire lombară)', durationOrReps: '2×45s/parte', timerSec: 45 },
  { id: 'cd-l4', label: 'Calf Stretch pe marginea benzii / perete', durationOrReps: '45s/parte', timerSec: 45 },
  { id: 'cd-l5', label: '90/90 Hip Switches lente (mobilitate șold)', durationOrReps: '10/parte' },
];

const COOLDOWN_CARDIO_FULL: ProtocolStep[] = [
  { id: 'cd-c1', label: '90/90 Hip Mobility Flow', durationOrReps: '2 min', timerSec: 120 },
  { id: 'cd-c2', label: 'Deep Squat Hold cu sprijin (doar până la unghi 100% fără disconfort)', durationOrReps: '2×45s', timerSec: 45 },
  { id: 'cd-c3', label: 'Thoracic Extension pe bancă', durationOrReps: '2×45s', timerSec: 45, kneelingMatTip: true },
  { id: 'cd-c4', label: 'Full Flow: Hamstring + Hip Flexor + Chest + Shoulder', durationOrReps: '8 min', timerSec: 480, kneelingMatTip: true },
  { id: 'cd-c5', label: 'Respirație parasimpatică profundă', durationOrReps: '2 min', timerSec: 120 },
];

// =============================================================================
// PHASE-SPECIFIC EXERCISE BUILDERS (EXACT SPEC FOR ALL 4 PHASES × 5 DAYS)
// =============================================================================

function buildExercisesA(phase: 1 | 2 | 3 | 4): SessionExerciseSpec[] {
  if (phase === 1) {
    return [
      {
        id: 'db_flat_press',
        name: 'Împins cu gantere pe bancă orizontală',
        equipment: 'two-dumbbells',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 4,
        cue: 'Omoplații strânși pe bancă, coatele la ~45° față de trunchi.',
      },
      {
        id: 'db_incline_press',
        name: 'Împins cu gantere pe bancă înclinată',
        equipment: 'two-dumbbells',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 4,
        cue: 'Coborâre controlată 2s până lângă pieptul superior.',
      },
      {
        id: 'pushups',
        name: 'Flotări clasice controlate (sau cu mâinile pe bancă)',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '8–12',
        repsMin: 8,
        repsMax: 12,
        restSec: 75,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 0,
        cue: 'Corp drept ca o planșă; dacă nu ies 10 curate, pune mâinile pe bancă.',
      },
      {
        id: 'db_seated_ohp',
        name: 'Împins umeri din șezut pe bancă',
        equipment: 'two-dumbbells',
        benchAngle: '80°',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 2,
        cue: 'Abdomen încordat, fără arc lombar exagerat.',
      },
      {
        id: 'db_rear_delt_fly',
        name: 'Fluturări spate cu pieptul pe bancă',
        equipment: 'fixed-2kg',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '15–20',
        repsMin: 15,
        repsMax: 20,
        restSec: 60,
        tempo: '2-1-1-0',
        rir: 'RIR 2',
        startPlatesKg: 2,
        cue: 'Trage umerii înapoi fără balans — esențial pentru postură.',
      },
      {
        id: 'ez_skullcrusher',
        name: 'Extensii triceps pe bancă (Skullcrushers bara Z)',
        equipment: 'ez-bar',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 60,
        tempo: '2-0-1-0',
        rir: 'RIR 2',
        startPlatesKg: 4,
        cue: 'Coatele fixe, cobori bara controlat spre frunte/creștet.',
      },
    ];
  }

  if (phase === 2) {
    return [
      {
        id: 'db_flat_press',
        name: 'Împins cu gantere pe bancă (pauză 1s jos)',
        equipment: 'two-dumbbells',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10–14',
        repsMin: 10,
        repsMax: 14,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 6,
        cue: '3s coborâre + 1s pauză în întindere jos — dublează stimulul.',
      },
      {
        id: 'db_incline_press',
        name: 'Împins cu gantere pe bancă înclinată',
        equipment: 'two-dumbbells',
        benchAngle: '30°',
        sets: 4,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 6,
        cue: 'Pauză scurtă la bază, împingi explosiv controlat.',
      },
      {
        id: 'pushups',
        name: 'Flotări cu deficit (mâinile pe gantere)',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '10–15',
        repsMin: 10,
        repsMax: 15,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 0,
        cue: 'Pieptul coboară sub nivelul mâinilor pentru întindere profundă.',
      },
      {
        id: 'db_seated_ohp',
        name: 'Împins umeri (80°) + Ridicări laterale 2 kg (Superset)',
        equipment: 'two-dumbbells',
        benchAngle: '80°',
        sets: 3,
        repsLabel: '10–12 + 15–20',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 4,
        cue: 'Imediat după împins treci la 15–20 ridicări laterale cu ganterele fixe 2 kg.',
      },
      {
        id: 'db_rear_delt_fly',
        name: 'Fluturări spate cu pieptul pe bancă',
        equipment: 'fixed-2kg',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '18–20',
        repsMin: 18,
        repsMax: 20,
        restSec: 60,
        tempo: '2-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 2,
        cue: 'Strânge omoplații 1s sus la fiecare repetare.',
      },
      {
        id: 'ez_skullcrusher',
        name: 'Extensii triceps cu bara Z pe bancă',
        equipment: 'ez-bar',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 60,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 6,
        cue: 'Coborâre lentă 3s pe lângă cap, fără balans din umeri.',
      },
    ];
  }

  if (phase === 3) {
    return [
      {
        id: 'db_flat_press',
        name: 'Împins pe un singur braț cu ganteră grea',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '8–12/braț',
        repsMin: 8,
        repsMax: 12,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 12,
        perSide: true,
        cue: 'Poți încărca 12–16 kg pe o singură ganteră; core-ul stabilizează trunchiul.',
      },
      {
        id: 'pushups',
        name: 'Flotări cu picioarele pe bancă (Decline Push-ups)',
        equipment: 'bodyweight',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10–15',
        repsMin: 10,
        repsMax: 15,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 0,
        cue: 'Abdomen tare, nu lăsa bazinul să cadă.',
      },
      {
        id: 'db_chest_fly',
        name: 'Fluturări piept pe bancă (întindere maximă 2s)',
        equipment: 'two-dumbbells',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 60,
        tempo: '3-2-1-0',
        rir: 'RIR 1',
        startPlatesKg: 4,
        cue: 'Coate ușor flexate, 2s pauză în întindere jos.',
      },
      {
        id: 'db_seated_ohp',
        name: 'Pike Push-ups (umeri, picioare pe podea/bancă)',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '8–12',
        repsMin: 8,
        repsMax: 12,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 0,
        cue: 'Coboară creștetul înaintea liniei mâinilor, împingi sus-înapoi.',
      },
      {
        id: 'db_lat_raise',
        name: 'Ridicări laterale lente (1s sus) + Fluturări spate',
        equipment: 'fixed-2kg',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '15–20',
        repsMin: 15,
        repsMax: 20,
        restSec: 60,
        tempo: '2-1-1-1',
        rir: 'RIR 1',
        startPlatesKg: 2,
        cue: 'Superset cu ganterele fixe 2 kg — arsură curată pe deltoizi.',
      },
      {
        id: 'ez_skullcrusher',
        name: 'Extensii triceps deasupra capului cu bara Z',
        equipment: 'ez-bar',
        benchAngle: '80°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 60,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 8,
        cue: 'Întindere lungă a capului lung al tricepsului, coatele spre tavan.',
      },
    ];
  }

  // Phase 4
  return [
    {
      id: 'db_chest_fly',
      name: 'Mechanical Drop Set Piept: Fluturări → Împins (30°)',
      equipment: 'two-dumbbells',
      benchAngle: '30°',
      sets: 4,
      repsLabel: '10–12 + max',
      repsMin: 10,
      repsMax: 12,
      restSec: 90,
      tempo: '4-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 6,
      cue: '10–12 fluturări lente apoi imediat împins cu aceleași gantere până la RIR 1.',
    },
    {
      id: 'pushups',
      name: 'Flotări Archer (sau deficit lent 4-1-1-0)',
      equipment: 'bodyweight',
      benchAngle: 'Podea',
      sets: 3,
      repsLabel: '8–12/parte',
      repsMin: 8,
      repsMax: 12,
      restSec: 75,
      tempo: '4-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 0,
      perSide: true,
      cue: 'Încarci predominant un braț, coborâre de 4 secunde.',
    },
    {
      id: 'db_seated_ohp',
      name: 'Împins umeri unilateral din șezut',
      equipment: 'one-dumbbell',
      benchAngle: '80°',
      sets: 4,
      repsLabel: '10–12/braț',
      repsMin: 10,
      repsMax: 12,
      restSec: 75,
      tempo: '3-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 10,
      perSide: true,
      cue: 'O ganteră încărcată 8–12 kg; trunchiul rămâne perfect drept.',
    },
    {
      id: 'db_rear_delt_fly',
      name: 'Superset Postură: Fluturări spate (30°) + Prone Y-T-W (45°)',
      equipment: 'fixed-2kg',
      benchAngle: '45°',
      sets: 3,
      repsLabel: '15 + 10',
      repsMin: 15,
      repsMax: 15,
      restSec: 60,
      tempo: '2-1-1-0',
      rir: 'RIR 1',
      startPlatesKg: 2,
      cue: 'Spate superior de fier și umeri deschiși.',
    },
    {
      id: 'ez_skullcrusher',
      name: 'Superset Triceps: Skullcrushers → Împins priză îngustă (Z)',
      equipment: 'ez-bar',
      benchAngle: '0°',
      sets: 3,
      repsLabel: '10–15 + 10–15',
      repsMin: 10,
      repsMax: 15,
      restSec: 75,
      tempo: '3-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 10,
      cue: 'Fără să lași bara Z din mână, treci imediat la împins îngust.',
    },
  ];
}

function buildExercisesB(phase: 1 | 2 | 3 | 4): SessionExerciseSpec[] {
  if (phase === 1) {
    return [
      {
        id: 'box_squat',
        name: 'Box Squat Goblet controlat pe bancă',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 6,
        cue: 'Atingi ușor banca fără să te trântești; genunchii STRICT pe linia vârfurilor.',
      },
      {
        id: 'db_rdl',
        name: 'Îndreptări românești (RDL) cu bara Z',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 10,
        cue: 'Spate perfect drept, împingi șoldul înapoi, bara aproape de coapse.',
      },
      {
        id: 'hip_thrust',
        name: 'Hip Thrust pe bancă cu bara Z',
        equipment: 'ez-bar',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 90,
        tempo: '2-1-1-0',
        rir: 'RIR 2',
        startPlatesKg: 10,
        cue: 'Prosop/saltea pliată sub bară; strângi fesierii 1s sus, bărbia în piept.',
      },
      {
        id: 'side_leg_raise',
        name: 'Ridicări laterale de picior din culcat',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '15/parte',
        repsMin: 15,
        repsMax: 15,
        restSec: 45,
        tempo: '2-1-1-0',
        rir: 'RIR 2',
        startPlatesKg: 0,
        perSide: true,
        cue: 'Întărește fesierul mijlociu — stabilizatorul #1 al rotulei.',
      },
      {
        id: 'calf_raise',
        name: 'Ridicări pe vârfuri (gambe) cu 1 ganteră grea',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '15–20/picior',
        repsMin: 15,
        repsMax: 20,
        restSec: 45,
        tempo: '2-1-1-1',
        rir: 'RIR 2',
        startPlatesKg: 8,
        perSide: true,
        cue: 'Sprijinit cu cealaltă mână, cursă completă cu 1s pauză sus.',
      },
      {
        id: 'dead_bug',
        name: 'Dead Bug (core & protecție lombară)',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '10/parte',
        repsMin: 10,
        repsMax: 10,
        restSec: 45,
        tempo: '2-1-2-0',
        rir: 'RIR 2',
        startPlatesKg: 0,
        perSide: true,
        cue: 'Lombarul rămâne lipit de saltea pe tot parcursul mișcării.',
      },
    ];
  }

  if (phase === 2) {
    return [
      {
        id: 'box_squat',
        name: 'Goblet Squat liber controlat (3-1-1-0)',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–14',
        repsMin: 10,
        repsMax: 14,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 12,
        cue: 'Opțional călcâie pe 2 discuri de 1 kg pt. mobilitate; zero durere în rotulă.',
      },
      {
        id: 'db_rdl',
        name: 'RDL cu bara Z (tempo lent 3-1-1-0)',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 14,
        cue: 'Coborâre lentă 3s, 1s pauză în întinderea ischiogambierilor.',
      },
      {
        id: 'hip_thrust',
        name: 'Hip Thrust pe bancă cu bara Z (pauză 2s sus)',
        equipment: 'ez-bar',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 90,
        tempo: '2-0-1-2',
        rir: 'RIR 1–2',
        startPlatesKg: 16,
        cue: 'Pauză izometrică de 2 secunde la contracția maximă sus.',
      },
      {
        id: 'wall_sit',
        name: 'Wall Sit izometric (întărire tendon rotulian)',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '35–45s',
        repsMin: 35,
        repsMax: 45,
        restSec: 60,
        tempo: 'Izometric',
        rir: 'RIR 1–2',
        startPlatesKg: 0,
        cue: 'Unghi confortabil (60–80°), întărește tendonul rotulian fără frecare.',
      },
      {
        id: 'calf_raise',
        name: 'Ridicări pe vârfuri pe un picior cu ganteră',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '15/picior',
        repsMin: 15,
        repsMax: 15,
        restSec: 45,
        tempo: '3-1-1-1',
        rir: 'RIR 1–2',
        startPlatesKg: 10,
        perSide: true,
        cue: 'Control total pe coborâre 3s.',
      },
      {
        id: 'plank_combo',
        name: 'Planșă standard (40s) + Bird-Dog lent (8/parte)',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '40s + 8/p',
        repsMin: 8,
        repsMax: 10,
        restSec: 45,
        tempo: 'Controlat',
        rir: 'RIR 2',
        startPlatesKg: 0,
        kneelingMatTip: true,
        cue: 'Corset lombar stabil, respirație controlată.',
      },
    ];
  }

  if (phase === 3) {
    return [
      {
        id: 'box_squat',
        name: 'Goblet Squat 1.5 Rep (cobori-jumătate-cobori-sus)',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 14,
        cue: '1.5 rep = tensiune dublă pe cvadriceps fără să încarci coloana excesiv.',
      },
      {
        id: 'b_stance_rdl',
        name: 'B-Stance RDL cu bara Z (80% pe piciorul din față)',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12/picior',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 16,
        perSide: true,
        cue: 'Piciorul din spate doar pe vârf pentru echilibru; spate neutru.',
      },
      {
        id: 'hip_thrust',
        name: 'Single-Leg Hip Thrust pe bancă (ganteră pe șold)',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10–12/picior',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '2-0-1-1',
        rir: 'RIR 1',
        startPlatesKg: 8,
        perSide: true,
        cue: 'Bazinul rămâne orizontal, nu se rotește spre piciorul ridicat.',
      },
      {
        id: 'wall_sit',
        name: 'Heel-Elevated Slow Squat (4-2-1-0 control rotulă)',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '4-2-1-0',
        rir: 'RIR 1',
        startPlatesKg: 10,
        cue: '4s coborâre + 2s pauză jos — control impecabil al rotulei.',
      },
      {
        id: 'calf_raise',
        name: 'Gambe pe un picior (pauză 2s jos & sus)',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '15/picior',
        repsMin: 15,
        repsMax: 15,
        restSec: 45,
        tempo: '2-2-1-2',
        rir: 'RIR 1',
        startPlatesKg: 12,
        perSide: true,
        cue: 'Elimină complet efectul de arc — 2s pauză la bază și sus.',
      },
      {
        id: 'dead_bug',
        name: 'Hollow Body Hold / Dead Bug extins',
        equipment: 'bodyweight',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '35–45s',
        repsMin: 35,
        repsMax: 45,
        restSec: 45,
        tempo: 'Izometric',
        rir: 'RIR 1',
        startPlatesKg: 0,
        cue: 'Lombarul presat ferm în saltea.',
      },
    ];
  }

  // Phase 4
  return [
    {
      id: 'box_squat',
      name: 'Cyclist / Goblet Squat greu (tempo 4-1-1-0)',
      equipment: 'one-dumbbell',
      benchAngle: 'Podea',
      sets: 4,
      repsLabel: '12–15',
      repsMin: 12,
      repsMax: 15,
      restSec: 90,
      tempo: '4-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 16,
      cue: '4s coborâre + 1s pauză; gantera încărcată 16–20 kg.',
    },
    {
      id: 'b_stance_rdl',
      name: 'Single-Leg RDL cu 1 ganteră grea (sprijin ușor)',
      equipment: 'one-dumbbell',
      benchAngle: 'Podea',
      sets: 4,
      repsLabel: '10–12/picior',
      repsMin: 10,
      repsMax: 12,
      restSec: 75,
      tempo: '3-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 12,
      perSide: true,
      cue: 'Mână opusă sprijinită ușor pe bancă pentru stabilitate maximă.',
    },
    {
      id: 'hip_thrust',
      name: 'Single-Leg Hip Thrust pe bancă (pauză 2s sus)',
      equipment: 'one-dumbbell',
      benchAngle: '0°',
      sets: 4,
      repsLabel: '12–15/picior',
      repsMin: 12,
      repsMax: 15,
      restSec: 75,
      tempo: '2-0-1-2',
      rir: 'RIR 0–1',
      startPlatesKg: 12,
      perSide: true,
      cue: 'Contracție puternică 2s sus pe fiecare repetare.',
    },
    {
      id: 'wall_sit',
      name: 'Wall Sit cu ganteră în poală (sau alternativ pe un picior)',
      equipment: 'one-dumbbell',
      benchAngle: 'Podea',
      sets: 3,
      repsLabel: '60s',
      repsMin: 45,
      repsMax: 60,
      restSec: 60,
      tempo: 'Izometric',
      rir: 'RIR 1',
      startPlatesKg: 12,
      cue: 'Respirație calmă, zero durere ascuțită în rotulă.',
    },
    {
      id: 'calf_raise',
      name: 'Gambe pe un picior (Myo-reps pe ultima serie)',
      equipment: 'one-dumbbell',
      benchAngle: 'Podea',
      sets: 3,
      repsLabel: '15–20/picior',
      repsMin: 15,
      repsMax: 20,
      restSec: 45,
      tempo: '2-1-1-1',
      rir: 'RIR 0–1',
      startPlatesKg: 14,
      perSide: true,
      cue: 'Pe ultima serie: pauză 15s + încă 5 rep × 2 mini-serii.',
    },
    {
      id: 'dead_bug',
      name: 'Core Circuit: Dead Bug (12/p) + Planșă (60s)',
      equipment: 'bodyweight',
      benchAngle: 'Podea',
      sets: 3,
      repsLabel: '3 runde',
      repsMin: 12,
      repsMax: 12,
      restSec: 60,
      tempo: 'Controlat',
      rir: 'RIR 1',
      startPlatesKg: 0,
      cue: '3 runde complete fără pauză între cele 2 exerciții.',
    },
  ];
}

function buildExercisesC(phase: 1 | 2 | 3 | 4, cycleNumber: number): {
  exercises: SessionExerciseSpec[];
  treadmillPrescription: string;
  defaultLevel: number;
  defaultKm: number;
} {
  if (phase === 1) {
    return {
      defaultLevel: 6,
      defaultKm: 2.8,
      treadmillPrescription: '30–35 min Zone 2 · Nivel 5–8 · 4.6–5.2 km/h (poți vorbi în propoziții scurte — optim LDL)',
      exercises: [
        {
          id: 'fitronic_cardio',
          name: 'Fitronic D6000 — Mers Înclinat Zone 2 (30–35 min)',
          equipment: 'treadmill',
          benchAngle: 'Bandă',
          sets: 1,
          repsLabel: '30–35 min',
          repsMin: 30,
          repsMax: 35,
          restSec: 60,
          tempo: 'Continuu',
          rir: 'Zone 2',
          startPlatesKg: 0,
          fitronicLevel: 'Nivel 5–8',
          fitronicSpeed: '4.6–5.2 km/h',
          cue: 'Ritm vorbire scurtă — zero alergare cu impact, ardere pură grăsimi & LDL.',
        },
        {
          id: 'plank_combo',
          name: 'Circuit Core & Spate: Bird-Dog (8/p, 3s) + Planșă (35s) + Planșă laterală (25–30s/p) + Glute Bridge (30s)',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '3 runde',
          repsMin: 1,
          repsMax: 3,
          restSec: 60,
          tempo: 'Controlat',
          rir: 'RIR 2',
          startPlatesKg: 0,
          kneelingMatTip: true,
          cue: '3 runde curate, coloana perfect neutră.',
        },
      ],
    };
  }

  if (phase === 2) {
    return {
      defaultLevel: 10,
      defaultKm: 3.3,
      treadmillPrescription: '35–40 min: 25m Zone 2 (Nivel 8–11, 5.0–5.5 km/h) + 5×(1m pantă Nivel 13–15 / 2m Nivel 4)',
      exercises: [
        {
          id: 'fitronic_cardio',
          name: 'Fitronic D6000 — Zone 2 + 5 Reprize Pantă (35–40 min)',
          equipment: 'treadmill',
          benchAngle: 'Bandă',
          sets: 1,
          repsLabel: '35–40 min',
          repsMin: 35,
          repsMax: 40,
          restSec: 60,
          tempo: 'Intervale',
          rir: 'Zone 2–3',
          startPlatesKg: 0,
          fitronicLevel: 'Nivel 8–15',
          fitronicSpeed: '4.8–5.5 km/h',
          cue: '25m Zone 2 (Nivel 8–11) + 5 × (1m Nivel 13–15 / 2m Nivel 4).',
        },
        {
          id: 'plank_combo',
          name: 'Circuit Core & Postură: Dead Bug (12/p) + Planșă lat. cu abducție (10/p) + Superman (12, 2s) + Hollow (30s)',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '3 runde',
          repsMin: 1,
          repsMax: 3,
          restSec: 60,
          tempo: 'Controlat',
          rir: 'RIR 1–2',
          startPlatesKg: 0,
          cue: 'Întărește simultan core-ul, spatele lombar și stabilizatorii șoldului.',
        },
      ],
    };
  }

  if (phase === 3) {
    return {
      defaultLevel: 15,
      defaultKm: 3.6,
      treadmillPrescription: 'VO2max 4×4 adaptat (38–42m): 10m Nivel 5 + 4×(3m Nivel 14–17, 5.0–5.5 km/h / 3m Nivel 3) + 8m Zone 2',
      exercises: [
        {
          id: 'fitronic_cardio',
          name: 'Fitronic D6000 — Protocol VO2max Fără Impact 4×3m (38–42 min)',
          equipment: 'treadmill',
          benchAngle: 'Bandă',
          sets: 1,
          repsLabel: '38–42 min',
          repsMin: 38,
          repsMax: 42,
          restSec: 60,
          tempo: '4×(3m/3m)',
          rir: 'VO2max',
          startPlatesKg: 0,
          fitronicLevel: 'Nivel 14–17',
          fitronicSpeed: '5.0–5.5 km/h',
          cue: '10m încălzire (Nivel 5) → 4×(3m Nivel 14–17 / 3m Nivel 3) → 8m calmare.',
        },
        {
          id: 'plank_combo',
          name: 'Circuit Core Atletic: Shoulder Taps (16) + Planșă lat. cu rotație (10/p) + Reverse Crunch bancă (12) + Swimmers (10)',
          equipment: 'bodyweight',
          benchAngle: '0°',
          sets: 4,
          repsLabel: '4 runde',
          repsMin: 1,
          repsMax: 4,
          restSec: 60,
          tempo: 'Controlat',
          rir: 'RIR 1',
          startPlatesKg: 0,
          cue: '4 runde atletice cu zero balans lombar.',
        },
      ],
    };
  }

  // Phase 4: alternates odd/even cycles!
  const isEvenCycle = cycleNumber % 2 === 0;
  return {
    defaultLevel: isEvenCycle ? 12 : 18,
    defaultKm: 3.9,
    treadmillPrescription: isEvenCycle
      ? '40 min mers montan continuu · Nivel 10–14 · 5.2–5.8 km/h (ciclu par)'
      : 'VO2max Elită (42–45m): 4×(4 min Nivel 16–20 / 3 min Nivel 3) fără impact pe rotule (ciclu impar)',
    exercises: [
      {
        id: 'fitronic_cardio',
        name: isEvenCycle
          ? 'Fitronic D6000 — Mers Montan Continuu (40 min)'
          : 'Fitronic D6000 — Intervale VO2max Elită 4×4m (42–45 min)',
        equipment: 'treadmill',
        benchAngle: 'Bandă',
        sets: 1,
        repsLabel: isEvenCycle ? '40 min' : '42–45 min',
        repsMin: 40,
        repsMax: 45,
        restSec: 60,
        tempo: isEvenCycle ? 'Continuu' : '4×(4m/3m)',
        rir: isEvenCycle ? 'Zone 2–3' : 'VO2max',
        startPlatesKg: 0,
        fitronicLevel: isEvenCycle ? 'Nivel 10–14' : 'Nivel 16–20',
        fitronicSpeed: isEvenCycle ? '5.2–5.8 km/h' : '5.0–5.5 km/h',
        cue: isEvenCycle
          ? 'Mers montan puternic și fluid, puls constant.'
          : '4×(4 min pantă Nivel 16–20 / 3 min revenire Nivel 3) — zero impact articular!',
      },
      {
        id: 'plank_combo',
        name: 'Circuit Core & Postură: Planșă RKC (40s) + Copenhagen/Lat. (45s/p) + Dead Bug 2kg (12/p) + Back Ext. 3s (12)',
        equipment: 'fixed-2kg',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '4 runde',
        repsMin: 1,
        repsMax: 4,
        restSec: 60,
        tempo: 'Controlat',
        rir: 'RIR 1',
        startPlatesKg: 2,
        cue: '4 runde complete cu contracție maximă.',
      },
    ],
  };
}

function buildExercisesD(phase: 1 | 2 | 3 | 4): SessionExerciseSpec[] {
  if (phase === 1) {
    return [
      {
        id: 'db_one_arm_row',
        name: 'Ramat cu gantera pe un braț (sprijinit pe bancă)',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10–12/braț',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 6,
        perSide: true,
        cue: 'Tragi cotul spre șold, fără să rotești trunchiul.',
      },
      {
        id: 'ez_bent_row',
        name: 'Ramat din aplecat cu bara Z',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '2-0-1-0',
        rir: 'RIR 2–3',
        startPlatesKg: 8,
        cue: 'Spate perfect drept, tragi bara spre buric și strângi omoplații.',
      },
      {
        id: 'db_chest_supported_row',
        name: 'Ramat cu pieptul sprijinit pe banca înclinată',
        equipment: 'two-dumbbells',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 75,
        tempo: '2-1-1-0',
        rir: 'RIR 2',
        startPlatesKg: 4,
        cue: 'Zero presiune pe lombar — izolează perfect spatele superior.',
      },
      {
        id: 'db_pullover',
        name: 'Pullover cu o ganteră pe bancă',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '12',
        repsMin: 10,
        repsMax: 12,
        restSec: 60,
        tempo: '2-1-1-0',
        rir: 'RIR 2',
        startPlatesKg: 6,
        cue: 'Deschide cutia toracică și mobilizează umerii + dorsalii.',
      },
      {
        id: 'ez_bicep_curl',
        name: 'Flexii biceps cu bara Z',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 60,
        tempo: '2-0-1-0',
        rir: 'RIR 2',
        startPlatesKg: 4,
        cue: 'Coatele fixe pe lângă corp, zero balans din spate.',
      },
      {
        id: 'db_hammer_curl',
        name: 'Flexii ciocan (Hammer Curls) cu gantere',
        equipment: 'two-dumbbells',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '12',
        repsMin: 10,
        repsMax: 12,
        restSec: 60,
        tempo: '2-0-1-0',
        rir: 'RIR 2',
        startPlatesKg: 2,
        cue: 'Priză neutră, brațe și antebrațe solide.',
      },
    ];
  }

  if (phase === 2) {
    return [
      {
        id: 'db_one_arm_row',
        name: 'Ramat pe un braț cu ganteră grea (pauză 1s sus)',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10–12/braț',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '3-0-1-1',
        rir: 'RIR 1–2',
        startPlatesKg: 10,
        perSide: true,
        cue: 'Pauză 1s sus cu omoplatul retras complet.',
      },
      {
        id: 'ez_bent_row',
        name: 'Ramat cu bara Z (tempo 3-1-1-0)',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 12,
        cue: 'Coborâre lentă 3s fără să rotunjești lombarul.',
      },
      {
        id: 'db_chest_supported_row',
        name: 'Ramat cu pieptul pe bancă (priză neutră/largă)',
        equipment: 'two-dumbbells',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 6,
        cue: 'Coatele ușor deschise pentru romboizi și trapez mijlociu.',
      },
      {
        id: 'db_pullover',
        name: 'Pullover cu ganteră grea (3-1-1-0)',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 60,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 10,
        cue: 'Întindere amplă în spate, tragi din dorsali.',
      },
      {
        id: 'ez_bicep_curl',
        name: 'Flexii biceps cu bara Z',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 60,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 8,
        cue: '3s coborâre, extensie completă jos.',
      },
      {
        id: 'db_hammer_curl',
        name: 'Flexii pe bancă înclinată (45°) + Shrugs bara Z',
        equipment: 'two-dumbbells',
        benchAngle: '45°',
        sets: 3,
        repsLabel: '12 + 15',
        repsMin: 12,
        repsMax: 12,
        restSec: 60,
        tempo: '3-1-1-0',
        rir: 'RIR 1–2',
        startPlatesKg: 4,
        cue: 'Întindere lungă pe biceps la 45°, urmat de 15 ridicări umeri cu bara Z.',
      },
    ];
  }

  if (phase === 3) {
    return [
      {
        id: 'db_one_arm_row',
        name: 'Ramat Meadows / Unilateral greu (pauză 2s sus)',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10–14/braț',
        repsMin: 10,
        repsMax: 14,
        restSec: 75,
        tempo: '2-0-1-2',
        rir: 'RIR 1',
        startPlatesKg: 14,
        perSide: true,
        cue: '1 ganteră încărcată 14–18 kg discuri, pauză 2s sus.',
      },
      {
        id: 'ez_bent_row',
        name: 'Ramat Pendlay / Strict din aplecat cu bara Z',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–14',
        repsMin: 10,
        repsMax: 14,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 16,
        cue: 'Trunchi aplecat strict, tragere curată din spate.',
      },
      {
        id: 'db_chest_supported_row',
        name: 'Superset Postură: Ramat coate largi (30°) + Fluturări inverse 2 kg',
        equipment: 'two-dumbbells',
        benchAngle: '30°',
        sets: 3,
        repsLabel: '12–15 + 15–20',
        repsMin: 12,
        repsMax: 15,
        restSec: 75,
        tempo: '2-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 6,
        cue: 'Imediat treci la ganterele fixe de 2 kg pentru 15–20 fluturări inverse.',
      },
      {
        id: 'db_pullover',
        name: 'Pullover cu bara Z (cursă completă)',
        equipment: 'ez-bar',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '12–15',
        repsMin: 12,
        repsMax: 15,
        restSec: 60,
        tempo: '3-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 10,
        cue: 'Priză confortabilă pe bara Z, coate ușor îndoite.',
      },
      {
        id: 'ez_bicep_curl',
        name: 'Superset Brațe: Flexii bara Z (3-0-1-0) + Flexii ciocan lente',
        equipment: 'ez-bar',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12 + 10–12',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '3-0-1-0',
        rir: 'RIR 1',
        startPlatesKg: 10,
        cue: 'Imediat după bara Z treci la 10–12 ciocan lente (6–8 kg/DB).',
      },
      {
        id: 'ez_forearm_curl',
        name: 'Flexii antebraț (Wrist / Reverse Curls cu bara Z)',
        equipment: 'ez-bar',
        benchAngle: '0°',
        sets: 3,
        repsLabel: '15',
        repsMin: 12,
        repsMax: 15,
        restSec: 45,
        tempo: '2-1-1-0',
        rir: 'RIR 1',
        startPlatesKg: 4,
        cue: 'Antebrațe și priză de oțel (util și pentru tenis!).',
      },
    ];
  }

  // Phase 4
  return [
    {
      id: 'db_one_arm_row',
      name: 'Kroc Row controlat (1 ganteră grea, high-rep)',
      equipment: 'one-dumbbell',
      benchAngle: '0°',
      sets: 3,
      repsLabel: '15–20/braț',
      repsMin: 15,
      repsMax: 20,
      restSec: 90,
      tempo: '2-0-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 16,
      perSide: true,
      cue: '16–20 kg discuri pe o ganteră, aproape de eșec tehnic.',
    },
    {
      id: 'db_chest_supported_row',
      name: 'Mechanical Drop Set Spate: Ramat piept bancă (30°) → Ramat picioare',
      equipment: 'two-dumbbells',
      benchAngle: '30°',
      sets: 4,
      repsLabel: '10–12 + 10–12',
      repsMin: 10,
      repsMax: 12,
      restSec: 90,
      tempo: '3-2-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 8,
      cue: '10–12 rep strict pe bancă (3-2-1-0) apoi imediat 10–12 din picioare.',
    },
    {
      id: 'ez_bent_row',
      name: 'Ramat cu bara Z (20 kg discuri, pauză 2s sus)',
      equipment: 'ez-bar',
      benchAngle: 'Podea',
      sets: 3,
      repsLabel: '12–15',
      repsMin: 12,
      repsMax: 15,
      restSec: 90,
      tempo: '2-0-1-2',
      rir: 'RIR 0–1',
      startPlatesKg: 20,
      cue: 'Plafon 20 kg discuri — mărești intensitatea prin pauză de 2s sus.',
    },
    {
      id: 'db_pullover',
      name: 'Pullover cu gantera (tempo lent 4-1-1-0)',
      equipment: 'one-dumbbell',
      benchAngle: '0°',
      sets: 3,
      repsLabel: '12–15',
      repsMin: 12,
      repsMax: 15,
      restSec: 60,
      tempo: '4-1-1-0',
      rir: 'RIR 0–1',
      startPlatesKg: 12,
      cue: '4 secunde coborâre în întindere toracică.',
    },
    {
      id: 'ez_bicep_curl',
      name: 'Flexii bancă 45° (6–8 kg/DB) + Flexii 21s cu bara Z',
      equipment: 'ez-bar',
      benchAngle: '45°',
      sets: 3,
      repsLabel: '12 + 21s',
      repsMin: 12,
      repsMax: 21,
      restSec: 75,
      tempo: 'Controlat',
      rir: 'RIR 0–1',
      startPlatesKg: 8,
      cue: '21s: 7 jumătate jos + 7 jumătate sus + 7 cursă completă.',
    },
    {
      id: 'ez_forearm_curl',
      name: "Farmer's / Suitcase Hold pe un braț (core lateral + priză)",
      equipment: 'one-dumbbell',
      benchAngle: 'Podea',
      sets: 3,
      repsLabel: '40s/parte',
      repsMin: 35,
      repsMax: 45,
      restSec: 60,
      tempo: 'Izometric',
      rir: 'RIR 1',
      startPlatesKg: 16,
      perSide: true,
      cue: 'Ții 16–20 kg într-o mână fără să te înclini lateral.',
    },
  ];
}

function buildExercisesE(phase: 1 | 2 | 3 | 4, cycleNumber: number): {
  exercises: SessionExerciseSpec[];
  treadmillPrescription: string;
  defaultLevel: number;
  defaultKm: number;
} {
  if (phase === 1) {
    const splitPlates = cycleNumber <= 4 ? 0 : 2;
    return {
      defaultLevel: 7,
      defaultKm: 1.0,
      treadmillPrescription: 'Finisher 12 min mers înclinat · Nivel 6–8 · 4.8 km/h',
      exercises: [
        {
          id: 'static_split_squat',
          name: 'Split Squat static (fandare pe loc, control rotulă)',
          equipment: splitPlates === 0 ? 'bodyweight' : 'two-dumbbells',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '8–10/picior',
          repsMin: 8,
          repsMax: 10,
          restSec: 75,
          tempo: '2-0-1-0',
          rir: 'RIR 2–3',
          startPlatesKg: splitPlates,
          perSide: true,
          kneelingMatTip: true,
          cue:
            cycleNumber <= 4
              ? 'Primele 4 cicluri FĂRĂ greutate; genunchi aliniat perfect peste gleznă, zero durere.'
              : 'Genunchi aliniat pe linia vârfurilor, coborâre lină spre saltea.',
        },
        {
          id: 'b_stance_rdl',
          name: 'B-Stance RDL cu 2 gantere',
          equipment: 'two-dumbbells',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '10/picior',
          repsMin: 10,
          repsMax: 10,
          restSec: 75,
          tempo: '2-0-1-0',
          rir: 'RIR 2–3',
          startPlatesKg: 4,
          perSide: true,
          cue: 'Corectează asimetriile dintre picioare, spate drept.',
        },
        {
          id: 'step_up_bridge',
          name: 'Pod fesier pe un picior (pe podea) / Step-Up jos',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '10–12/picior',
          repsMin: 10,
          repsMax: 12,
          restSec: 60,
          tempo: '2-0-1-1',
          rir: 'RIR 2',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Fără bancă înaltă la început; strângi fesierul 1s sus.',
        },
        {
          id: 'side_leg_raise',
          name: 'Ridicări laterale picior + Clamshells lente',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '15/parte',
          repsMin: 15,
          repsMax: 15,
          restSec: 45,
          tempo: '2-1-1-0',
          rir: 'RIR 2',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Scutul lateral al genunchiului — previne luxația de rotulă.',
        },
        {
          id: 'plank_combo',
          name: 'Planșă laterală (stabilitate trunchi & șold)',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '25–35s/parte',
          repsMin: 25,
          repsMax: 35,
          restSec: 45,
          tempo: 'Izometric',
          rir: 'RIR 2',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Corp aliniat drept din călcâi până în umăr.',
        },
        {
          id: 'fitronic_cardio',
          name: 'Finisher Fitronic D6000 (12 min · Nivel 6–8)',
          equipment: 'treadmill',
          benchAngle: 'Bandă',
          sets: 1,
          repsLabel: '12 min',
          repsMin: 12,
          repsMax: 12,
          restSec: 0,
          tempo: 'Continuu',
          rir: 'Zone 2',
          startPlatesKg: 0,
          fitronicLevel: 'Nivel 6–8',
          fitronicSpeed: '4.8 km/h',
          cue: '12 min mers înclinat constant pentru circulație și ardere.',
        },
      ],
    };
  }

  if (phase === 2) {
    return {
      defaultLevel: 10,
      defaultKm: 1.3,
      treadmillPrescription: 'Finisher 15 min mers înclinat · Nivel 9–12 · 5.0 km/h',
      exercises: [
        {
          id: 'static_split_squat',
          name: 'Bulgarian Split Squat (picior spate pe bancă)',
          equipment: 'one-dumbbell',
          benchAngle: '0°',
          sets: 4,
          repsLabel: '8–10/picior',
          repsMin: 8,
          repsMax: 10,
          restSec: 90,
          tempo: '3-1-1-0',
          rir: 'RIR 1–2',
          startPlatesKg: 4,
          perSide: true,
          cue: 'Ține gantera în mâna opusă piciorului din față (începe fără greutate dacă e prima dată).',
        },
        {
          id: 'b_stance_rdl',
          name: 'Single-Leg RDL sprijinit (o mână pe spătar la 80°)',
          equipment: 'one-dumbbell',
          benchAngle: '80°',
          sets: 3,
          repsLabel: '10/picior',
          repsMin: 10,
          repsMax: 10,
          restSec: 75,
          tempo: '3-1-1-0',
          rir: 'RIR 1–2',
          startPlatesKg: 6,
          perSide: true,
          cue: 'Echilibru stabil, șoldurile paralele cu podeaua.',
        },
        {
          id: 'step_up_bridge',
          name: 'Step-Up controlat pe bancă (coborâre lentă 3s)',
          equipment: 'bodyweight',
          benchAngle: '0°',
          sets: 3,
          repsLabel: '10/picior',
          repsMin: 10,
          repsMax: 10,
          restSec: 75,
          tempo: '3-0-1-0',
          rir: 'RIR 1–2',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Împingi STRICT prin călcâiul piciorului de sus, cobori lent 3s fără să cazi.',
        },
        {
          id: 'side_leg_raise',
          name: 'Side-Lying Hip Abduction (pauză 2s sus)',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '15/parte',
          repsMin: 15,
          repsMax: 15,
          restSec: 45,
          tempo: '2-0-1-2',
          rir: 'RIR 1–2',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Pauză 2s sus — arde fesierul mijlociu care protejează rotula.',
        },
        {
          id: 'suitcase_carry',
          name: 'Suitcase Carry pe loc (marș 40s cu 1 ganteră grea)',
          equipment: 'one-dumbbell',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '40s/parte',
          repsMin: 35,
          repsMax: 45,
          restSec: 60,
          tempo: 'Controlat',
          rir: 'RIR 1–2',
          startPlatesKg: 12,
          perSide: true,
          cue: 'Marș lent pe loc cu trunchiul perfect vertical.',
        },
        {
          id: 'fitronic_cardio',
          name: 'Finisher Fitronic D6000 (15 min · Nivel 9–12)',
          equipment: 'treadmill',
          benchAngle: 'Bandă',
          sets: 1,
          repsLabel: '15 min',
          repsMin: 15,
          repsMax: 15,
          restSec: 0,
          tempo: 'Continuu',
          rir: 'Zone 2',
          startPlatesKg: 0,
          fitronicLevel: 'Nivel 9–12',
          fitronicSpeed: '5.0 km/h',
          cue: '15 min mers înclinat constant.',
        },
      ],
    };
  }

  if (phase === 3) {
    return {
      defaultLevel: 13,
      defaultKm: 1.4,
      treadmillPrescription: 'Finisher 15 min mers înclinat · Nivel 12–15 · 5.0–5.3 km/h',
      exercises: [
        {
          id: 'static_split_squat',
          name: 'Bulgarian Split Squat cu 1 ganteră grea (3-1-1-0)',
          equipment: 'one-dumbbell',
          benchAngle: '0°',
          sets: 4,
          repsLabel: '10–12/picior',
          repsMin: 10,
          repsMax: 12,
          restSec: 90,
          tempo: '3-1-1-0',
          rir: 'RIR 1',
          startPlatesKg: 10,
          perSide: true,
          cue: 'Coborâre lentă 3s, 1s pauză jos, urcare fermă.',
        },
        {
          id: 'b_stance_rdl',
          name: 'Single-Leg RDL liber cu ganteră',
          equipment: 'one-dumbbell',
          benchAngle: 'Podea',
          sets: 4,
          repsLabel: '10/picior',
          repsMin: 10,
          repsMax: 10,
          restSec: 75,
          tempo: '3-1-1-0',
          rir: 'RIR 1',
          startPlatesKg: 10,
          perSide: true,
          cue: 'Propriocepție și echilibru atletic pentru revenirea la tenis.',
        },
        {
          id: 'step_up_bridge',
          name: 'Reverse Lunge controlat (fandare înapoi cu 2 gantere)',
          equipment: 'two-dumbbells',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '12/picior',
          repsMin: 12,
          repsMax: 12,
          restSec: 75,
          tempo: '2-0-1-0',
          rir: 'RIR 1',
          startPlatesKg: 6,
          perSide: true,
          kneelingMatTip: true,
          cue: 'Fandarea înapoi e cea mai sigură variantă pentru rotulă.',
        },
        {
          id: 'curtsy_stepdown',
          name: 'Step-Down lateral lent (10 cm) / Curtsy Lunge controlat',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '10/picior',
          repsMin: 10,
          repsMax: 10,
          restSec: 60,
          tempo: '3-1-1-0',
          rir: 'RIR 1',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Tracking impecabil al rotulei la mișcare laterală (pregătire tenis).',
        },
        {
          id: 'plank_combo',
          name: 'Planșă laterală dinamică (Hip Dips)',
          equipment: 'bodyweight',
          benchAngle: 'Podea',
          sets: 3,
          repsLabel: '12/parte',
          repsMin: 12,
          repsMax: 12,
          restSec: 45,
          tempo: '2-0-1-0',
          rir: 'RIR 1',
          startPlatesKg: 0,
          perSide: true,
          cue: 'Coboară și ridică șoldul controlat fără rotație.',
        },
        {
          id: 'fitronic_cardio',
          name: 'Finisher Fitronic D6000 (15 min · Nivel 12–15)',
          equipment: 'treadmill',
          benchAngle: 'Bandă',
          sets: 1,
          repsLabel: '15 min',
          repsMin: 15,
          repsMax: 15,
          restSec: 0,
          tempo: 'Continuu',
          rir: 'Zone 2–3',
          startPlatesKg: 0,
          fitronicLevel: 'Nivel 12–15',
          fitronicSpeed: '5.0–5.3 km/h',
          cue: 'Pantă atletică fără sărituri.',
        },
      ],
    };
  }

  // Phase 4
  return {
    defaultLevel: 16,
    defaultKm: 1.5,
    treadmillPrescription: 'Finisher 15 min mers înclinat · Nivel 14–18 · 5.0–5.4 km/h',
    exercises: [
      {
        id: 'static_split_squat',
        name: 'Bulgarian Split Squat 1.5 Rep',
        equipment: 'one-dumbbell',
        benchAngle: '0°',
        sets: 4,
        repsLabel: '10/picior',
        repsMin: 10,
        repsMax: 10,
        restSec: 90,
        tempo: '3-1-1-0',
        rir: 'RIR 0–1',
        startPlatesKg: 8,
        perSide: true,
        cue: 'Cobori jos, urci jumătate, cobori din nou, urci complet = 1 rep.',
      },
      {
        id: 'b_stance_rdl',
        name: 'Single-Leg RDL (pauză 1s jos)',
        equipment: 'one-dumbbell',
        benchAngle: 'Podea',
        sets: 4,
        repsLabel: '10–12/picior',
        repsMin: 10,
        repsMax: 12,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 0–1',
        startPlatesKg: 12,
        perSide: true,
        cue: '12–16 kg pe o ganteră, pauză 1s în întindere jos.',
      },
      {
        id: 'step_up_bridge',
        name: 'Reverse Lunge cu deficit (pas de pe un disc)',
        equipment: 'two-dumbbells',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '12/picior',
        repsMin: 12,
        repsMax: 12,
        restSec: 75,
        tempo: '3-1-1-0',
        rir: 'RIR 0–1',
        startPlatesKg: 8,
        perSide: true,
        kneelingMatTip: true,
        cue: 'Piciorul din față pe un disc de 2 kg, genunchiul stabil pe vârf.',
      },
      {
        id: 'curtsy_stepdown',
        name: 'Complex Metabolic Gantere (8 RDL + 8 Ramat + 8 Squat + 8 OHP)',
        equipment: 'two-dumbbells',
        benchAngle: 'Podea',
        sets: 3,
        repsLabel: '3 runde (32 rep)',
        repsMin: 8,
        repsMax: 8,
        restSec: 90,
        tempo: 'Fluid',
        rir: 'RIR 1',
        startPlatesKg: 6,
        cue: 'Fără să lași ganterele jos între mișcări; zero impact pe genunchi.',
      },
      {
        id: 'fitronic_cardio',
        name: 'Finisher Fitronic D6000 (15 min · Nivel 14–18)',
        equipment: 'treadmill',
        benchAngle: 'Bandă',
        sets: 1,
        repsLabel: '15 min',
        repsMin: 15,
        repsMax: 15,
        restSec: 0,
        tempo: 'Continuu',
        rir: 'Zone 3',
        startPlatesKg: 0,
        fitronicLevel: 'Nivel 14–18',
        fitronicSpeed: '5.0–5.4 km/h',
        cue: 'Finisher montan puternic pe Fitronic D6000.',
      },
    ],
  };
}

/**
 * Deterministically generates any of the 260 sessions (#1..#260) in full detail,
 * applying Deload rules (Cycles 7, 13, 20, 26, 33, 39, 46) and Cycle 52 Annual Evaluation.
 */
export function getSessionPlan2027(sessionNumber: number): SessionPlan2027 {
  const n = Math.min(TOTAL_SESSIONS_2027, Math.max(1, Math.round(sessionNumber)));
  const cycleNumber = Math.floor((n - 1) / 5) + 1;
  const phase = getPhaseForSession(n);
  const sessionType = getSessionTypeForNumber(n);
  const typeMeta = SESSION_TYPE_META[sessionType];
  const isDeload = (DELOAD_CYCLES as readonly number[]).includes(cycleNumber);
  const isAnnualEvaluation = cycleNumber === ANNUAL_EVALUATION_CYCLE;

  let exercises: SessionExerciseSpec[] = [];
  let treadmillPrescription: string | undefined;
  let defaultTreadmillLevel = 0;
  let defaultTreadmillKm = 0;

  if (sessionType === 'A') {
    exercises = buildExercisesA(phase.phase);
  } else if (sessionType === 'B') {
    exercises = buildExercisesB(phase.phase);
  } else if (sessionType === 'C') {
    const c = buildExercisesC(phase.phase, cycleNumber);
    exercises = c.exercises;
    treadmillPrescription = c.treadmillPrescription;
    defaultTreadmillLevel = c.defaultLevel;
    defaultTreadmillKm = c.defaultKm;
  } else if (sessionType === 'D') {
    exercises = buildExercisesD(phase.phase);
  } else {
    const e = buildExercisesE(phase.phase, cycleNumber);
    exercises = e.exercises;
    treadmillPrescription = e.treadmillPrescription;
    defaultTreadmillLevel = e.defaultLevel;
    defaultTreadmillKm = e.defaultKm;
  }

  // Apply Automatic Deload adjustments (-1..2 sets -> 2 clean sets, ~-20% weight, RIR 4, +5m stretching)
  if (isDeload) {
    exercises = exercises.map((ex) => {
      if (ex.equipment === 'treadmill') {
        return {
          ...ex,
          rir: 'Deload ușor',
          cue: `DELOAD: redu intensitatea cu ~20% și bucură-te de mișcare ușoară. ${ex.cue}`,
        };
      }
      const reducedPlates = ex.startPlatesKg > 0 ? Math.max(2, Math.floor((ex.startPlatesKg * 0.8) / 2) * 2) : 0;
      return {
        ...ex,
        sets: Math.min(2, ex.sets),
        rir: 'RIR 4 (Deload)',
        startPlatesKg: reducedPlates,
      };
    });
  }

  const warmupSteps =
    sessionType === 'C' ? WARMUP_CARDIO : typeMeta.isLower ? WARMUP_LOWER : WARMUP_UPPER;
  const warmupMin = sessionType === 'C' ? 6 : typeMeta.isLower ? 12 : 10;
  const warmupTitle =
    sessionType === 'C'
      ? 'Încălzire Cardio & Mobilitate (6 min)'
      : typeMeta.isLower
        ? 'Încălzire Lower & Protecție Rotulă (12 min)'
        : 'Încălzire Upper & Postură (10 min)';

  const cooldownSteps =
    sessionType === 'C'
      ? COOLDOWN_CARDIO_FULL
      : typeMeta.isLower
        ? COOLDOWN_LOWER
        : COOLDOWN_UPPER;
  const baseCooldownMin = sessionType === 'C' ? 15 : typeMeta.isLower ? 12 : 10;
  const cooldownMin = isDeload ? baseCooldownMin + 5 : baseCooldownMin;
  const cooldownTitle =
    sessionType === 'C'
      ? `Elasticitate Completă „20 de ani” (${cooldownMin} min)`
      : typeMeta.isLower
        ? `Elasticitate Lower & Șold (${cooldownMin} min)`
        : `Elasticitate Upper & Torace (${cooldownMin} min)`;

  return {
    sessionNumber: n,
    cycleNumber,
    phase,
    sessionType,
    legacyTemplateId: typeMeta.legacyTemplateId,
    title: isAnnualEvaluation
      ? `Evaluare Anuală 2027 · ${typeMeta.title}`
      : isDeload
        ? `Deload · ${typeMeta.title}`
        : typeMeta.title,
    shortTitle: typeMeta.shortTitle,
    subtitle: isAnnualEvaluation
      ? 'Săptămâna de Evaluare Anuală 2027: testează PR-uri tehnice, mobilitate & bandă!'
      : typeMeta.subtitle,
    estimatedMin: isDeload ? 55 : 65,
    isDeload,
    isAnnualEvaluation,
    isLowerBody: typeMeta.isLower,
    hasTreadmill: sessionType === 'C' || sessionType === 'E',
    defaultTreadmillLevel,
    defaultTreadmillKm,
    treadmillPrescription,
    warmupTitle,
    warmupMin,
    warmupSteps,
    exercises,
    cooldownTitle,
    cooldownMin,
    cooldownSteps,
  };
}

// =============================================================================
// DOUBLE PROGRESSION + KNEE-SAFETY AUTO-REGULATION ENGINE
// =============================================================================

export function computeSessionPrescriptions2027(
  session: SessionPlan2027,
  workouts: WorkoutEntry[],
  equipmentConfig: EquipmentConfig = DEFAULT_EQUIPMENT_CONFIG
): SmartExercisePrescription[] {
  // Sort newest first so we inspect the latest performance for each canonical exercise ID
  const sorted = [...workouts].sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date));

  // Check if the most recent Lower workout had any knee discomfort
  const lastLowerWorkout = sorted.find(
    (w) => w.sessionType === 'B' || w.sessionType === 'E' || w.templateId === 'lower_a' || w.templateId === 'lower_b'
  );
  const recentKneeDiscomfort = Boolean(session.isLowerBody && lastLowerWorkout && lastLowerWorkout.kneePainFree === false);

  return session.exercises.map((spec) => {
    // Find latest logged entry for this exact canonical exercise ID
    let lastMatch: {
      platesKg: number;
      allTopReps: boolean;
      kneePainFree: boolean;
      date: string;
      maxReps: number;
    } | null = null;

    for (const w of sorted) {
      const ex = w.exercises.find((e) => e.exerciseId === spec.id);
      if (!ex) continue;
      const doneSets = ex.sets.filter((s) => s.done);
      if (doneSets.length === 0) continue;

      const lastWeight = doneSets[doneSets.length - 1].weightKg;
      const allTopReps =
        doneSets.length >= Math.min(2, spec.sets) && doneSets.every((s) => s.reps >= spec.repsMax);
      const maxReps = doneSets.reduce((m, s) => Math.max(m, s.reps), 0);
      lastMatch = {
        platesKg: lastWeight,
        allTopReps,
        kneePainFree: w.kneePainFree !== false,
        date: w.date,
        maxReps,
      };
      break;
    }

    let suggestedPlatesKg = spec.startPlatesKg;
    let progressionStatus: SmartExercisePrescription['progressionStatus'] = 'normal';
    let progressionBadge: string | undefined;
    let lastSummary: string | undefined;

    if (lastMatch) {
      lastSummary = `Ultima dată (${lastMatch.date.slice(5)}): ${
        spec.equipment === 'bodyweight' ? `${lastMatch.maxReps} rep` : `${lastMatch.platesKg} kg discuri × ${lastMatch.maxReps}`
      }`;
    }

    if (session.isDeload) {
      const base = lastMatch ? lastMatch.platesKg : spec.startPlatesKg;
      suggestedPlatesKg = base > 0 ? Math.max(2, Math.floor((base * 0.8) / 2) * 2) : 0;
      progressionStatus = 'deload';
      progressionBadge = 'Deload (-20% · RIR 4)';
    } else if (recentKneeDiscomfort && session.isLowerBody) {
      suggestedPlatesKg = lastMatch ? lastMatch.platesKg : spec.startPlatesKg;
      progressionStatus = 'knee_hold';
      progressionBadge = 'Menține greutatea — verifică alinierea rotulei & încălzirea 12m';
    } else if (lastMatch) {
      suggestedPlatesKg = lastMatch.platesKg;
      const canProgress = lastMatch.allTopReps && lastMatch.kneePainFree;
      if (canProgress && spec.equipment !== 'bodyweight' && spec.equipment !== 'treadmill') {
        const nextStep = getNextPlateStep(spec.equipment, lastMatch.platesKg);
        if (nextStep !== null) {
          suggestedPlatesKg = nextStep;
          progressionStatus = 'progress_up';
          progressionBadge = `↑ Urcă la ${nextStep} kg discuri`;
        } else if (lastMatch.platesKg >= getMaxPlatesForMode(spec.equipment)) {
          progressionStatus = 'ceiling_tempo';
          progressionBadge = 'Plafon discuri atins → Tempo 4-1-1-0 / +2 rep / pauză 2s';
        }
      }
    }

    const platePlan = calculatePlateLoading(spec.equipment, suggestedPlatesKg, equipmentConfig);

    return {
      spec,
      prescribedSets: spec.sets,
      suggestedPlatesKg: platePlan.platesKg,
      platePlan,
      progressionStatus,
      progressionBadge,
      lastSummary,
    };
  });
}

// =============================================================================
// RECOVERY & CONSECUTIVE WORKOUT DAYS ANALYZER (EUROPE/BUCHAREST DATES)
// =============================================================================

export interface RecoveryCadenceStatus {
  daysSinceLastWorkout: number | null;
  restDaysSinceLastWorkout: number;
  consecutiveWorkoutDays: number;
  lastWorkoutDate: string | null;
  isRestLoggedToday: boolean;
  tone: 'rest_suggested' | 'recovered' | 'neutral';
  message: string;
}

/**
 * Finds all past calendar days strictly between the user's first main workout date
 * and yesterday (todayISO - 1) that had no main workout, so days away / unopened app
 * are automatically logged as Rest Days while the session queue stays paused at #X.
 */
export function computeMissingAutoRestDays(
  workouts: WorkoutEntry[],
  programState: WorkoutProgramState,
  todayISO: string,
  daysBetweenFn: (a: string, b: string) => number,
  addDaysFn: (iso: string, delta: number) => string
): string[] {
  const realWorkouts = workouts.filter((w) => w.templateId !== 'back_only');
  if (realWorkouts.length === 0) return [];
  const workoutDateSet = new Set(realWorkouts.map((w) => w.date));
  const sortedDates = Array.from(workoutDateSet).sort();
  const firstDate = sortedDates[0];
  const yesterday = addDaysFn(todayISO, -1);
  if (firstDate >= yesterday) return [];

  const existingRest = new Set(programState.restDaysLogged);
  const span = Math.min(400, Math.max(0, daysBetweenFn(firstDate, yesterday)));
  const missing: string[] = [];

  for (let i = 1; i <= span; i++) {
    const d = addDaysFn(firstDate, i);
    if (d > yesterday) break;
    if (!workoutDateSet.has(d) && !existingRest.has(d)) {
      missing.push(d);
    }
  }
  return missing;
}

export function computeRecoveryStatus2027(
  workouts: WorkoutEntry[],
  programState: WorkoutProgramState,
  todayISO: string,
  daysBetweenFn: (a: string, b: string) => number,
  addDaysFn: (iso: string, delta: number) => string
): RecoveryCadenceStatus {
  const realWorkouts = workouts.filter((w) => w.templateId !== 'back_only');
  const uniqueDates = Array.from(new Set(realWorkouts.map((w) => w.date))).sort();
  const isRestLoggedToday = programState.restDaysLogged.includes(todayISO);

  if (uniqueDates.length === 0) {
    return {
      daysSinceLastWorkout: null,
      restDaysSinceLastWorkout: 0,
      consecutiveWorkoutDays: 0,
      lastWorkoutDate: null,
      isRestLoggedToday,
      tone: 'recovered',
      message: `Începi de la Antrenamentul #${programState.currentSessionNumber} — pauzele ți le iei flexibil, iar planul te așteaptă exact unde ai rămas.`,
    };
  }

  const lastWorkoutDate = uniqueDates[uniqueDates.length - 1];
  const daysSince = Math.max(0, daysBetweenFn(lastWorkoutDate, todayISO));
  const restDaysBetween = Math.max(0, daysSince - 1);

  // Count consecutive workout days ending on todayISO or yesterday
  const dateSet = new Set(uniqueDates);
  let streak = 0;
  let cursor = dateSet.has(todayISO) ? todayISO : addDaysFn(todayISO, -1);
  while (dateSet.has(cursor)) {
    streak++;
    cursor = addDaysFn(cursor, -1);
  }

  if (streak >= 3 && !dateSet.has(todayISO)) {
    return {
      daysSinceLastWorkout: daysSince,
      restDaysSinceLastWorkout: restDaysBetween,
      consecutiveWorkoutDays: streak,
      lastWorkoutDate,
      isRestLoggedToday,
      tone: 'rest_suggested',
      message: `Ai ${streak} zile de sală la rând — azi ar fi ideală o zi de pauză pentru refacere musculară (continui mâine de la #${programState.currentSessionNumber}).`,
    };
  }

  if (streak >= 3) {
    return {
      daysSinceLastWorkout: daysSince,
      restDaysSinceLastWorkout: restDaysBetween,
      consecutiveWorkoutDays: streak,
      lastWorkoutDate,
      isRestLoggedToday,
      tone: 'rest_suggested',
      message: `Ai ${streak} zile de sală la rând — mâine e ideală o zi de pauză pentru refacere!`,
    };
  }

  if (restDaysBetween >= 1) {
    return {
      daysSinceLastWorkout: daysSince,
      restDaysSinceLastWorkout: restDaysBetween,
      consecutiveWorkoutDays: streak,
      lastWorkoutDate,
      isRestLoggedToday,
      tone: 'recovered',
      message:
        restDaysBetween === 1
          ? `Ai avut 1 zi de pauză (înregistrată automat) — continui exact de unde ai rămas, de la #${programState.currentSessionNumber}!`
          : `Ai avut ${restDaysBetween} zile de pauză (înregistrate automat) — ești refăcut complet și continui de la #${programState.currentSessionNumber}!`,
    };
  }

  return {
    daysSinceLastWorkout: daysSince,
    restDaysSinceLastWorkout: 0,
    consecutiveWorkoutDays: streak,
    lastWorkoutDate,
    isRestLoggedToday,
    tone: 'neutral',
    message:
      daysSince === 0
        ? 'Antrenamentul de azi este gata — refacere bună!'
        : `Ultimul antrenament: ieri · ritm excelent pentru #${programState.currentSessionNumber}.`,
  };
}
