import type { CronicaState, WorkoutEntry } from '../types/cronica';
import { WORKOUT_TEMPLATES } from '../data/biblia2027';
import { getSessionPlan2027 } from '../data/workoutPlan2027';

export type MuscleGroup = 'Spate & Postură' | 'Piept & Umeri' | 'Picioare & Rotulă' | 'Brațe' | 'Core & Coloană';

const EXERCISE_MUSCLE_MAP: Record<string, { group: MuscleGroup; branch: 'push' | 'pull' | 'legs' | 'core' }> = {
  db_flat_press: { group: 'Piept & Umeri', branch: 'push' },
  db_incline_press: { group: 'Piept & Umeri', branch: 'push' },
  pushups: { group: 'Piept & Umeri', branch: 'push' },
  db_chest_fly: { group: 'Piept & Umeri', branch: 'push' },
  db_seated_ohp: { group: 'Piept & Umeri', branch: 'push' },
  db_lat_raise: { group: 'Piept & Umeri', branch: 'push' },
  ez_skullcrusher: { group: 'Brațe', branch: 'push' },

  db_one_arm_row: { group: 'Spate & Postură', branch: 'pull' },
  ez_bent_row: { group: 'Spate & Postură', branch: 'pull' },
  db_chest_supported_row: { group: 'Spate & Postură', branch: 'pull' },
  db_rear_delt_fly: { group: 'Spate & Postură', branch: 'pull' },
  db_reverse_fly_b: { group: 'Spate & Postură', branch: 'pull' },
  db_pullover: { group: 'Spate & Postură', branch: 'pull' },
  ez_bicep_curl: { group: 'Brațe', branch: 'pull' },
  db_hammer_curl: { group: 'Brațe', branch: 'pull' },
  ez_forearm_curl: { group: 'Brațe', branch: 'pull' },

  db_rdl: { group: 'Picioare & Rotulă', branch: 'legs' },
  box_squat: { group: 'Picioare & Rotulă', branch: 'legs' },
  hip_thrust: { group: 'Picioare & Rotulă', branch: 'legs' },
  wall_sit: { group: 'Picioare & Rotulă', branch: 'legs' },
  calf_raise: { group: 'Picioare & Rotulă', branch: 'legs' },
  static_split_squat: { group: 'Picioare & Rotulă', branch: 'legs' },
  b_stance_rdl: { group: 'Picioare & Rotulă', branch: 'legs' },
  step_up_bridge: { group: 'Picioare & Rotulă', branch: 'legs' },
  curtsy_stepdown: { group: 'Picioare & Rotulă', branch: 'legs' },
  side_leg_raise: { group: 'Picioare & Rotulă', branch: 'legs' },

  bird_dog_lower: { group: 'Core & Coloană', branch: 'core' },
  dead_bug: { group: 'Core & Coloană', branch: 'core' },
  plank_combo: { group: 'Core & Coloană', branch: 'core' },
  suitcase_carry: { group: 'Core & Coloană', branch: 'core' },
  fitronic_cardio: { group: 'Core & Coloană', branch: 'core' },
};

export interface ExerciseHistoryPoint {
  date: string;
  maxWeightKg: number;
  est1Rm: number;
  volumeKg: number;
  bestReps: number;
}

export interface ExercisePrSummary {
  exerciseId: string;
  name: string;
  group: MuscleGroup;
  maxWeightKg: number;
  bestReps: number;
  bestEst1Rm: number;
  bestDate: string;
  sessionsCount: number;
  history: ExerciseHistoryPoint[];
}

export interface SkillBranchNode {
  id: string;
  name: string;
  subtitle: string;
  level: number;
  progressPercent: number;
  xpLabel: string;
  accent: string;
}

export interface BarracksAnalytics {
  skillBranches: SkillBranchNode[];
  muscleDistribution: { group: MuscleGroup; volumeKg: number; percent: number }[];
  pullToPushRatio: number | null;
  exercisePrs: ExercisePrSummary[];
  allTrackedExercises: { id: string; name: string }[];
}

export function estimate1RmEpley(weightKg: number, reps: number): number {
  if (weightKg <= 0) return 0;
  if (reps <= 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30));
}

/**
 * Checks a newly logged workout against existing history and returns the names of any exercises
 * where the user just hit a brand-new Personal Record (higher weight or higher Est. 1RM).
 */
export function detectNewPersonalRecords(
  existingWorkouts: WorkoutEntry[],
  candidate: Omit<WorkoutEntry, 'id' | 'createdAt'>
): string[] {
  const bestByEx = new Map<string, { maxKg: number; best1Rm: number }>();
  for (const w of existingWorkouts) {
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.done) continue;
        const e1 = estimate1RmEpley(s.weightKg, s.reps);
        const cur = bestByEx.get(ex.exerciseId);
        if (!cur) {
          bestByEx.set(ex.exerciseId, { maxKg: s.weightKg, best1Rm: e1 });
        } else {
          bestByEx.set(ex.exerciseId, {
            maxKg: Math.max(cur.maxKg, s.weightKg),
            best1Rm: Math.max(cur.best1Rm, e1),
          });
        }
      }
    }
  }

  const broken: string[] = [];
  for (const ex of candidate.exercises) {
    const prev = bestByEx.get(ex.exerciseId);
    if (!prev) continue; // Only celebrate breaking an established prior PR
    let curMaxKg = 0;
    let curMax1Rm = 0;
    for (const s of ex.sets) {
      if (!s.done) continue;
      if (s.weightKg > curMaxKg) curMaxKg = s.weightKg;
      const e1 = estimate1RmEpley(s.weightKg, s.reps);
      if (e1 > curMax1Rm) curMax1Rm = e1;
    }
    if (curMaxKg > prev.maxKg || (curMaxKg > 0 && curMax1Rm > prev.best1Rm)) {
      broken.push(ex.name);
    }
  }
  return broken;
}

function calcSkillLevel(xp: number): { level: number; pct: number } {
  // Smooth skill progression: Lv 1 at 0, Lv 2 at 100, Lv 3 at 260, Lv 4 at 500...
  const thresholds = [0, 100, 260, 500, 850, 1350, 2000, 2900, 4100, 5600];
  let level = 1;
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (xp >= thresholds[i]) {
      level = i + 1;
      break;
    }
  }
  const floor = thresholds[level - 1] ?? 0;
  const next = thresholds[level] ?? thresholds[thresholds.length - 1] + 2000;
  const pct = level >= 10 ? 100 : Math.min(99, Math.round(((xp - floor) / Math.max(1, next - floor)) * 100));
  return { level, pct };
}

export function computeBarracksAnalytics(state: CronicaState): BarracksAnalytics {
  const chronological = [...state.workouts].sort((a, b) => a.date.localeCompare(b.date));

  const groupVolumes: Record<MuscleGroup, number> = {
    'Spate & Postură': 0,
    'Piept & Umeri': 0,
    'Picioare & Rotulă': 0,
    Brațe: 0,
    'Core & Coloană': 0,
  };

  let pullSets = 0;
  let pushSets = 0;
  const branchXp = { push: 0, pull: 0, legs: 0, core: 0 };

  const exMap = new Map<string, ExercisePrSummary>();

  for (const w of chronological) {
    if (w.treadmillKm) branchXp.core += Math.round(w.treadmillKm * 12);
    for (const ex of w.exercises) {
      const meta = EXERCISE_MUSCLE_MAP[ex.exerciseId] || { group: 'Spate & Postură' as MuscleGroup, branch: 'pull' as const };
      let sessionVol = 0;
      let sessionMaxKg = 0;
      let sessionBest1Rm = 0;
      let sessionBestReps = 0;
      let doneSets = 0;

      for (const s of ex.sets) {
        if (!s.done) continue;
        doneSets++;
        const effKg = s.weightKg > 0 ? s.weightKg : 15;
        sessionVol += effKg * s.reps;
        if (s.weightKg > sessionMaxKg || (s.weightKg === sessionMaxKg && s.reps > sessionBestReps)) {
          sessionMaxKg = s.weightKg;
          sessionBestReps = s.reps;
        }
        const e1 = estimate1RmEpley(s.weightKg, s.reps);
        if (e1 > sessionBest1Rm) sessionBest1Rm = e1;
      }

      if (doneSets === 0) continue;

      groupVolumes[meta.group] += Math.round(sessionVol);
      branchXp[meta.branch] += Math.round(doneSets * 8 + sessionVol * 0.015);
      if (meta.branch === 'pull') pullSets += doneSets;
      if (meta.branch === 'push') pushSets += doneSets;

      const existing = exMap.get(ex.exerciseId);
      const pt: ExerciseHistoryPoint = {
        date: w.date.slice(5),
        maxWeightKg: sessionMaxKg,
        est1Rm: sessionBest1Rm,
        volumeKg: Math.round(sessionVol),
        bestReps: sessionBestReps,
      };

      if (!existing) {
        exMap.set(ex.exerciseId, {
          exerciseId: ex.exerciseId,
          name: ex.name,
          group: meta.group,
          maxWeightKg: sessionMaxKg,
          bestReps: sessionBestReps,
          bestEst1Rm: sessionBest1Rm,
          bestDate: w.date,
          sessionsCount: 1,
          history: [pt],
        });
      } else {
        existing.sessionsCount++;
        existing.history.push(pt);
        if (
          sessionMaxKg > existing.maxWeightKg ||
          (sessionMaxKg === existing.maxWeightKg && sessionBestReps > existing.bestReps)
        ) {
          existing.maxWeightKg = sessionMaxKg;
          existing.bestReps = sessionBestReps;
          existing.bestDate = w.date;
        }
        if (sessionBest1Rm > existing.bestEst1Rm) {
          existing.bestEst1Rm = sessionBest1Rm;
        }
      }
    }
  }

  // Add back-routine habit days into Core & Coloană skill branch
  const backDays = Object.values(state.dailyLogs).filter((l) => l.habits.back_routine).length;
  branchXp.core += backDays * 22;

  const totalMuscleVol = Object.values(groupVolumes).reduce((a, b) => a + b, 0);
  const muscleDistribution = (Object.keys(groupVolumes) as MuscleGroup[])
    .map((group) => ({
      group,
      volumeKg: groupVolumes[group],
      percent: totalMuscleVol > 0 ? Math.round((groupVolumes[group] / totalMuscleVol) * 100) : 0,
    }))
    .sort((a, b) => b.volumeKg - a.volumeKg);

  const pullToPushRatio = pushSets > 0 ? Number((pullSets / pushSets).toFixed(2)) : null;

  const pullLv = calcSkillLevel(branchXp.pull);
  const pushLv = calcSkillLevel(branchXp.push);
  const legsLv = calcSkillLevel(branchXp.legs);
  const coreLv = calcSkillLevel(branchXp.core);

  const skillBranches: SkillBranchNode[] = [
    {
      id: 'pull',
      name: 'Tras & Postură',
      subtitle: 'Ramat, Fluturări spate, Brațe',
      level: pullLv.level,
      progressPercent: pullLv.pct,
      xpLabel: `${branchXp.pull} XP · ${(groupVolumes['Spate & Postură'] / 1000).toFixed(1)} t`,
      accent: '#355E43',
    },
    {
      id: 'legs',
      name: 'Picioare & Rotulă',
      subtitle: 'RDL, Box Squat, Hip Thrust, Fesier',
      level: legsLv.level,
      progressPercent: legsLv.pct,
      xpLabel: `${branchXp.legs} XP · ${(groupVolumes['Picioare & Rotulă'] / 1000).toFixed(1)} t`,
      accent: '#A6543A',
    },
    {
      id: 'push',
      name: 'Împins & Umeri',
      subtitle: 'Bancă orizontal/30°, OHP, Triceps',
      level: pushLv.level,
      progressPercent: pushLv.pct,
      xpLabel: `${branchXp.push} XP · ${(groupVolumes['Piept & Umeri'] / 1000).toFixed(1)} t`,
      accent: '#B57F2E',
    },
    {
      id: 'core',
      name: 'Coloană, Core & Cardio',
      subtitle: 'Rutina 10m spate, Dead Bug, Bandă',
      level: coreLv.level,
      progressPercent: coreLv.pct,
      xpLabel: `${branchXp.core} XP · ${backDays} zile spate`,
      accent: '#446072',
    },
  ];

  // Full canonical list of exercises from 2027 260-session plan + legacy templates (no duplicates)
  const allTrackedExercises: { id: string; name: string }[] = [];
  const seen = new Set<string>();
  // Sample all 5 session types across Phase 1..4 so every canonical exercise ID is registered once
  for (const sampleSession of [1, 2, 3, 4, 5, 66, 67, 69, 70, 131, 132, 134, 135, 196, 197, 199, 200]) {
    const plan = getSessionPlan2027(sampleSession);
    for (const ex of plan.exercises) {
      if (ex.equipment === 'treadmill') continue;
      if (!seen.has(ex.id)) {
        seen.add(ex.id);
        allTrackedExercises.push({ id: ex.id, name: ex.name });
      }
    }
  }
  for (const tpl of WORKOUT_TEMPLATES) {
    for (const ex of tpl.exercises) {
      if (!seen.has(ex.id)) {
        seen.add(ex.id);
        allTrackedExercises.push({ id: ex.id, name: ex.name });
      }
    }
  }

  return {
    skillBranches,
    muscleDistribution,
    pullToPushRatio,
    exercisePrs: Array.from(exMap.values()).sort((a, b) => b.bestEst1Rm - a.bestEst1Rm),
    allTrackedExercises,
  };
}
