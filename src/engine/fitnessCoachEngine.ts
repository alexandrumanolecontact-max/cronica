import { WORKOUT_TEMPLATES } from '../data/biblia2027';
import type {
  CronicaState,
  CustomExerciseSpec,
  CustomFitnessPlan,
  CustomWorkoutTemplate,
  FitnessTemplateId,
  WorkoutEntry,
} from '../types/cronica';
import { daysBetweenISO, getDayOfWeekRo, getTodayISO } from './cityEngine';

export interface YearlyFitnessPhase {
  id: number;
  weekStart: number;
  weekEnd: number;
  title: string;
  shortTitle: string;
  goal: string;
  expectedResult: string;
  targetIncline: string;
  splitSquatLoaded: boolean;
  extraCompoundSet?: boolean;
  restReductionSec?: number;
  accent: string;
}

export const YEARLY_FITNESS_PHASES: YearlyFitnessPhase[] = [
  {
    id: 1,
    weekStart: 1,
    weekEnd: 4,
    title: 'Faza 1 · Fundație, Formă & Protecție Rotulă',
    shortTitle: 'Fundație',
    goal: 'Execuție lentă și curată. Split Squat fără greutate (0 kg) ca să întărești controlul rotulelor și rutina de 10m spate.',
    expectedResult: '-2 până la -3.5 kg, scădere dureri spate, automatizare rutină.',
    targetIncline: '5–6%',
    splitSquatLoaded: false,
    accent: '#355E43',
  },
  {
    id: 2,
    weekStart: 5,
    weekEnd: 12,
    title: 'Faza 2 · Hipertrofie & Stabilitate Genunchi',
    shortTitle: 'Hipertrofie',
    goal: 'Progresie dublă (+1–2 kg imediat ce atingi repetările maxime) + introducere gantere ușoare la Split Squat.',
    expectedResult: '73–75 kg, talie -4–6 cm, umeri și brațe vizibil mai pline, LDL -15–25%.',
    targetIncline: '6–8%',
    splitSquatLoaded: true,
    accent: '#A6543A',
  },
  {
    id: 3,
    weekStart: 13,
    weekEnd: 24,
    title: 'Faza 3 · Forță, Recomponere & Pregătire Tenis',
    shortTitle: 'Forță & Tenis',
    goal: '+1 serie pe exercițiul principal de bază; la 50%+ Revenire la Tenis reintroduci lovituri ușoare de pe loc (30 min).',
    expectedResult: '71–74 kg definit, genunchi stabili la scări & sport, postură vizibil dreaptă.',
    targetIncline: '7–9%',
    splitSquatLoaded: true,
    extraCompoundSet: true,
    accent: '#B57F2E',
  },
  {
    id: 4,
    weekStart: 25,
    weekEnd: 36,
    title: 'Faza 4 · Densitate Atletică & Condiție',
    shortTitle: 'Atletic',
    goal: 'Pauze cu 15s mai scurte între serii pentru condiție atletică și definire; 1–2 sesiuni de tenis sau bandă înclinată.',
    expectedResult: 'Fizic atletic, rezistență excelentă, ritm cardiac de repaus scăzut.',
    targetIncline: '8–10%',
    splitSquatLoaded: true,
    restReductionSec: 15,
    accent: '#446072',
  },
  {
    id: 5,
    weekStart: 37,
    weekEnd: 52,
    title: 'Faza 5 · Performanță & Longevitate pe Viață',
    shortTitle: 'Longevitate',
    goal: 'Cicluri inteligente (încărcare + deload la fiecare 8 săptămâni) ca să îți păstrezi corpul tânăr, puternic și mobil.',
    expectedResult: 'Stil de viață definitiv — forță, mobilitate și sănătate pe termen lung.',
    targetIncline: '8–10%',
    splitSquatLoaded: true,
    accent: '#634A6E',
  },
];

export const DELOAD_WEEKS = [8, 16, 24, 32, 40, 48];

export const DAY_LABELS_RO: Record<number, string> = {
  1: 'Luni',
  2: 'Marți',
  3: 'Miercuri',
  4: 'Joi',
  5: 'Vineri',
  6: 'Sâmbătă',
  7: 'Duminică',
};

export const FITNESS_PRESETS: {
  id: CustomFitnessPlan['presetId'];
  name: string;
  tagline: string;
  schedule: Record<number, FitnessTemplateId | 'rest'>;
}[] = [
  {
    id: 'biblia_2027',
    name: 'Biblia 2027 — Home Gym (4 Forță + Bandă)',
    tagline: 'Planul complet din documentul tău: Upper/Lower ×2, Bandă înclinată Miercuri + Plimbări weekend.',
    schedule: {
      1: 'upper_a',
      2: 'lower_a',
      3: 'treadmill',
      4: 'upper_b',
      5: 'lower_b',
      6: 'active_walk',
      7: 'active_walk',
    },
  },
  {
    id: 'exam_3days',
    name: 'Sesiune / Orar Încărcat (3 Forță + Bandă)',
    tagline: 'Ideal în sesiune sau săptămâni aglomerate la Construcții — menții progresul fără epuizare.',
    schedule: {
      1: 'upper_a',
      2: 'rest',
      3: 'lower_a',
      4: 'rest',
      5: 'upper_b',
      6: 'treadmill',
      7: 'rest',
    },
  },
  {
    id: 'athletic_tennis',
    name: 'Atletic & Revenire la Tenis',
    tagline: 'Pentru lunile 4–12: 4 zile forță acasă + 1 zi dedicată revenirii progresive la tenis + bandă.',
    schedule: {
      1: 'upper_a',
      2: 'lower_a',
      3: 'tennis',
      4: 'upper_b',
      5: 'lower_b',
      6: 'treadmill',
      7: 'rest',
    },
  },
];

export function cloneDefaultTemplates(): Record<string, CustomWorkoutTemplate> {
  const map: Record<string, CustomWorkoutTemplate> = {};
  for (const tpl of WORKOUT_TEMPLATES) {
    map[tpl.id] = {
      id: tpl.id,
      dayLabel: tpl.dayLabel,
      title: tpl.title,
      focus: tpl.focus,
      durationMin: tpl.durationMin,
      isCardio: tpl.isCardio,
      exercises: tpl.exercises.map((e) => ({ ...e })),
    };
  }
  // Ensure dedicated tennis template exists in editable map
  if (!map.tennis) {
    map.tennis = {
      id: 'tennis',
      dayLabel: 'Miercuri',
      title: 'Tenis — Revenire Controlată (Protecție Rotulă)',
      focus: 'Lovituri controlate de pe loc, raliuri ușoare, zero schimbări bruște de direcție',
      durationMin: 40,
      isCardio: true,
      exercises: [],
    };
  }
  return map;
}

export function buildDefaultFitnessPlan(
  presetId: CustomFitnessPlan['presetId'] = 'biblia_2027',
  startDate = getTodayISO(),
  existingTemplates?: Record<string, CustomWorkoutTemplate>
): CustomFitnessPlan {
  const preset = FITNESS_PRESETS.find((p) => p.id === presetId) || FITNESS_PRESETS[0];
  return {
    presetId: preset.id,
    planName: preset.name,
    startDate,
    weeklySchedule: { ...preset.schedule },
    templates: existingTemplates ? { ...cloneDefaultTemplates(), ...existingTemplates } : cloneDefaultTemplates(),
  };
}

export function getResolvedFitnessPlan(state: CronicaState, todayISO = getTodayISO()): CustomFitnessPlan {
  if (state.profile.fitnessPlan && state.profile.fitnessPlan.weeklySchedule) {
    return {
      ...state.profile.fitnessPlan,
      templates: {
        ...cloneDefaultTemplates(),
        ...(state.profile.fitnessPlan.templates || {}),
      },
    };
  }
  return buildDefaultFitnessPlan('biblia_2027', state.profile.challengeStartDate || todayISO);
}

export interface YearlyCoachStatus {
  plan: CustomFitnessPlan;
  weekNumber: number; // 1..52
  dayOfYear: number;
  phase: YearlyFitnessPhase;
  isDeloadWeek: boolean;
  nextDeloadWeek: number;
  todayDow: number;
  todayDayName: string;
  todayScheduled: FitnessTemplateId | 'rest';
  todayTemplate: CustomWorkoutTemplate | null;
  alreadyDoneToday: boolean;
  coachDirective: string;
}

export function getYearlyCoachStatus(
  state: CronicaState,
  todayISO = getTodayISO()
): YearlyCoachStatus {
  const plan = getResolvedFitnessPlan(state, todayISO);
  const rawDays = daysBetweenISO(plan.startDate || todayISO, todayISO);
  // If user set a future start date (e.g. 2027-01-04), smoothly anchor at Week 1
  const elapsedDays = Math.max(0, rawDays);
  const weekNumber = Math.min(52, Math.floor(elapsedDays / 7) + 1);
  const phase =
    YEARLY_FITNESS_PHASES.find((p) => weekNumber >= p.weekStart && weekNumber <= p.weekEnd) ||
    YEARLY_FITNESS_PHASES[0];
  const isDeloadWeek = DELOAD_WEEKS.includes(weekNumber);
  const nextDeloadWeek = DELOAD_WEEKS.find((w) => w > weekNumber) || 52;

  const todayDow = getDayOfWeekRo(todayISO);
  const todayDayName = DAY_LABELS_RO[todayDow] || 'Luni';
  const todayScheduled = plan.weeklySchedule[todayDow] || 'active_walk';
  const todayTemplate = todayScheduled === 'rest' ? null : plan.templates[todayScheduled] || null;
  const alreadyDoneToday = state.workouts.some((w) => w.date === todayISO && w.templateId !== 'back_only');

  let coachDirective: string;
  if (alreadyDoneToday) {
    coachDirective = `Antrenamentul de azi (${todayDayName}) e deja bifat! Recuperare, apă și somn bun — mușchii cresc când te odihnești.`;
  } else if (!todayTemplate) {
    coachDirective = `Azi (${todayDayName}) este zi de recuperare activă: fă rutina de 10 min pentru spate și o plimbare lejeră.`;
  } else if (isDeloadWeek) {
    coachDirective = `Săptămână de Deload (Săpt. ${weekNumber}/52): azi faci ${todayTemplate.title.split('—')[0].trim()} cu -15% greutate și 2 serii curate pentru articulații & rotule.`;
  } else {
    coachDirective = `Săpt. ${weekNumber}/52 (${phase.shortTitle}): azi ai prescris ${todayTemplate.title.split('—')[0].trim()} (~${todayTemplate.durationMin} min). Apasă „Începe Live” și te ghidez pas cu pas!`;
  }

  return {
    plan,
    weekNumber,
    dayOfYear: elapsedDays + 1,
    phase,
    isDeloadWeek,
    nextDeloadWeek,
    todayDow,
    todayDayName,
    todayScheduled,
    todayTemplate,
    alreadyDoneToday,
    coachDirective,
  };
}

export interface SmartExerciseTarget {
  exercise: CustomExerciseSpec;
  prescribedSets: number;
  suggestedWeightKg: number;
  prescribedRestSec: number;
  readyToProgress: boolean;
  coachBadge?: string;
}

/**
 * Computes exact per-exercise prescription combining:
 * 1) User's editable template, 2) Last logged weights & double-progression rule,
 * 3) Current 1-Year phase (e.g. Phase 1 knee-safe 0kg Split Squat, Phase 3 +1 compound set),
 * 4) Automatic Deload Week (-15% load, 2 sets).
 */
export function computeSmartExerciseTargets(
  template: CustomWorkoutTemplate,
  workouts: WorkoutEntry[],
  phase: YearlyFitnessPhase,
  isDeloadWeek: boolean
): SmartExerciseTarget[] {
  return template.exercises.map((ex, idx) => {
    // Find most recent workout containing this exact exerciseId
    let lastWeight = ex.defaultWeightKg;
    let prevReady = false;
    for (const w of workouts) {
      const found = w.exercises.find((pe) => pe.exerciseId === ex.id);
      if (found && found.sets.length > 0) {
        const doneSets = found.sets.filter((s) => s.done);
        const refSet = doneSets[0] || found.sets[0];
        lastWeight = refSet.weightKg;
        prevReady = Boolean(found.readyToProgress);
        break;
      }
    }

    let prescribedSets = ex.sets;
    let suggestedWeightKg = lastWeight;
    let prescribedRestSec = Math.max(45, ex.restSeconds - (phase.restReductionSec || 0));
    let coachBadge: string | undefined;

    if (isDeloadWeek) {
      prescribedSets = Math.max(2, ex.sets - 1);
      suggestedWeightKg = lastWeight > 0 ? Math.max(2, Math.round((lastWeight * 0.85) / 0.5) * 0.5) : 0;
      coachBadge = 'Deload -15% (protecție articulații)';
    } else if (!phase.splitSquatLoaded && (ex.id === 'static_split_squat' || ex.name.toLowerCase().includes('split squat'))) {
      suggestedWeightKg = 0;
      coachBadge = 'Faza 1: Fără greutate (rotulă sigură)';
    } else if (prevReady && lastWeight > 0) {
      suggestedWeightKg = lastWeight + 2;
      coachBadge = '+2 kg progresie recomandată!';
    } else if (phase.extraCompoundSet && idx === 0 && !template.isCardio) {
      prescribedSets = ex.sets + 1;
      coachBadge = 'Faza 3: +1 serie de forță';
    }

    return {
      exercise: ex,
      prescribedSets,
      suggestedWeightKg,
      prescribedRestSec,
      readyToProgress: prevReady && !isDeloadWeek,
      coachBadge,
    };
  });
}
