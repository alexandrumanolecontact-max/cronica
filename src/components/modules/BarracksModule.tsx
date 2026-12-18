import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coffee,
  Dumbbell,
  Flame,
  GitBranch,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Wind,
} from 'lucide-react';
import { Area, AreaChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import {
  computeRecoveryStatus2027,
  computeSessionPrescriptions2027,
  getPhaseForSession,
  getSessionPlan2027,
  resolveWorkoutProgramState,
  SESSION_TYPE_META,
  TOTAL_SESSIONS_2027,
  type ProtocolStep,
} from '../../data/workoutPlan2027';
import { computePostureStats } from '../../data/posturePlan2027';
import { getTennisKneePhaseConfig, resolveTennisKneeState } from '../../data/tennisKneePlan';
import { computeBarracksAnalytics } from '../../engine/barracksAnalytics';
import { addDaysISO, daysBetweenISO } from '../../engine/cityEngine';
import { calculatePlateLoading } from '../../engine/plateCalculator';
import { playGentleChime } from '../../lib/chime';
import type { LoggedExercise } from '../../types/cronica';
import { LiveBackRoutineCoach } from '../barracks/LiveBackRoutineCoach';
import { TennisKneeView } from '../barracks/TennisKneeView';
import { YearMap2027View } from '../barracks/YearMap2027View';
import { ExerciseGuideModal, ExerciseGuideThumbButton } from '../barracks/ExerciseGuideModal';
import type { ExerciseVisualGuide } from '../../data/exerciseGuides';

const LIVE_WORKOUT_KEY = 'cronica_live_workout_started_at';

export const BarracksModule: React.FC = () => {
  const {
    state,
    city,
    todayISO,
    todayLog,
    addWorkout,
    deleteWorkout,
    toggleHabit,
    toggleRestDay,
    updateWorkoutProgramState,
    logTennisKneeDrill,
  } = useCronica();

  const [tab, setTab] = useState<'back' | 'session' | 'tennis' | 'yearmap' | 'skills'>('back');
  const [activeVisualGuide, setActiveVisualGuide] = useState<{
    guide: ExerciseVisualGuide;
    title?: string;
  } | null>(null);
  const openVisualGuide = (guide: ExerciseVisualGuide, title?: string) =>
    setActiveVisualGuide({ guide, title });
  const [prSubTab, setPrSubTab] = useState<'pr' | 'history'>('pr');
  const [forceExtraSessionToday, setForceExtraSessionToday] = useState(false);
  const [kneeMiniOpen, setKneeMiniOpen] = useState(false);
  const [kneeMiniChecked, setKneeMiniChecked] = useState<Record<string, boolean>>({});
  const [kneeMiniStable, setKneeMiniStable] = useState(true);

  const programState = useMemo(
    () => resolveWorkoutProgramState(state.profile.workoutProgramState),
    [state.profile.workoutProgramState]
  );

  const equipmentConfig = useMemo(
    () => ({
      dumbbellHandleKg: programState.dumbbellHandleKg,
      ezBarKg: programState.ezBarKg,
    }),
    [programState.dumbbellHandleKg, programState.ezBarKg]
  );

  const [activeSessionNum, setActiveSessionNum] = useState<number>(programState.currentSessionNumber);

  // Sync active session when currentSessionNumber advances after saving a workout
  useEffect(() => {
    setActiveSessionNum(programState.currentSessionNumber);
  }, [programState.currentSessionNumber]);

  const sessionPlan = useMemo(() => getSessionPlan2027(activeSessionNum), [activeSessionNum]);

  const prescriptions = useMemo(
    () => computeSessionPrescriptions2027(sessionPlan, state.workouts, equipmentConfig),
    [sessionPlan, state.workouts, equipmentConfig]
  );

  const recoveryStatus = useMemo(
    () => computeRecoveryStatus2027(state.workouts, programState, todayISO, daysBetweenISO, addDaysISO),
    [state.workouts, programState, todayISO]
  );

  const postureStats = useMemo(() => computePostureStats(state, todayISO), [state, todayISO]);
  const currentProgramPhase = useMemo(
    () => getPhaseForSession(programState.currentSessionNumber).phase,
    [programState.currentSessionNumber]
  );
  const tennisKneeState = useMemo(
    () => resolveTennisKneeState(state.profile.tennisKneeState),
    [state.profile.tennisKneeState]
  );
  const tennisKneePhaseCfg = useMemo(
    () => getTennisKneePhaseConfig(tennisKneeState.currentPhase),
    [tennisKneeState.currentPhase]
  );

  const analytics = useMemo(() => computeBarracksAnalytics(state), [state]);
  const [selectedExChartId, setSelectedExChartId] = useState<string>(
    () => analytics.exercisePrs[0]?.exerciseId || 'db_one_arm_row'
  );

  // Collapsible 3-stage execution flow: starts cleanly on 1. Încălzire -> 2. Principal -> 3. Elasticitate
  const [openStage, setOpenStage] = useState<'warmup' | 'main' | 'cooldown'>('warmup');
  const stageBarRef = useRef<HTMLDivElement>(null);
  const switchStage = (next: 'warmup' | 'main' | 'cooldown') => {
    setOpenStage(next);
    window.requestAnimationFrame(() => {
      stageBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const [warmupChecked, setWarmupChecked] = useState<Record<string, boolean>>({});
  const [cooldownChecked, setCooldownChecked] = useState<Record<string, boolean>>({});
  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);

  // Step timer for Warmup / Stretching holds (e.g. 45s, 2m, 3m, 4m)
  const [stepTimerLabel, setStepTimerLabel] = useState<string | null>(null);
  const [stepTimerSec, setStepTimerSec] = useState<number>(0);

  // Editable logged exercises pre-filled from Double Progression engine
  const buildInitialExercises = (): LoggedExercise[] =>
    prescriptions.map((p) => ({
      exerciseId: p.spec.id,
      name: p.spec.name,
      targetSets: p.prescribedSets,
      targetReps: p.spec.repsLabel,
      readyToProgress: p.progressionStatus === 'progress_up',
      sets: Array.from({ length: p.prescribedSets }, (_, i) => ({
        setNumber: i + 1,
        weightKg: p.suggestedPlatesKg,
        reps: p.spec.repsMax,
        done: false,
      })),
    }));

  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>(() => buildInitialExercises());
  const [durationMin, setDurationMin] = useState<number>(sessionPlan.estimatedMin);
  const [fitronicLevel, setFitronicLevel] = useState<number>(sessionPlan.defaultTreadmillLevel || 6);
  const [fitronicKm, setFitronicKm] = useState<number>(sessionPlan.defaultTreadmillKm || 2.5);
  const [kneePainFree, setKneePainFree] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');

  // Live Workout Stopwatch (persisted across tab switches)
  const [liveStartedAt, setLiveStartedAt] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(LIVE_WORKOUT_KEY);
      return saved ? Number(saved) || null : null;
    } catch {
      return null;
    }
  });
  const [liveElapsedSec, setLiveElapsedSec] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);

  // Reset stage/sets whenever user switches session number
  useEffect(() => {
    setLoggedExercises(buildInitialExercises());
    setDurationMin(sessionPlan.estimatedMin);
    setFitronicLevel(sessionPlan.defaultTreadmillLevel || 6);
    setFitronicKm(sessionPlan.defaultTreadmillKm || 2.5);
    setWarmupChecked({});
    setCooldownChecked({});
    setOpenStage('warmup');
    setExpandedCueId(null);
    setKneePainFree(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionNum, programState.dumbbellHandleKg, programState.ezBarKg]);

  useEffect(() => {
    if (!liveStartedAt) {
      setLiveElapsedSec(0);
      return;
    }
    const tick = () => setLiveElapsedSec(Math.max(0, Math.floor((Date.now() - liveStartedAt) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [liveStartedAt]);

  useEffect(() => {
    if (restSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setRestSecondsLeft((s) => {
        if (s <= 1) {
          playGentleChime('step');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restSecondsLeft]);

  useEffect(() => {
    if (stepTimerSec <= 0) return;
    const id = window.setInterval(() => {
      setStepTimerSec((s) => {
        if (s <= 1) {
          playGentleChime('step');
          setStepTimerLabel(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stepTimerSec]);

  const startLiveWorkout = () => {
    const now = Date.now();
    setLiveStartedAt(now);
    try {
      localStorage.setItem(LIVE_WORKOUT_KEY, String(now));
    } catch {
      // ignore
    }
    playGentleChime('step');
  };

  const stopLiveWorkout = () => {
    if (liveElapsedSec >= 60) {
      setDurationMin(Math.max(1, Math.round(liveElapsedSec / 60)));
    }
    setLiveStartedAt(null);
    try {
      localStorage.removeItem(LIVE_WORKOUT_KEY);
    } catch {
      // ignore
    }
  };

  const startStepTimer = (step: ProtocolStep) => {
    if (!step.timerSec) return;
    setStepTimerLabel(step.label.split('(')[0].trim());
    setStepTimerSec(step.timerSec);
    playGentleChime('step');
  };

  // Real total volume calculation (includes bar/handle weights & both dumbbells!)
  const liveVolumeKg = useMemo(() => {
    return loggedExercises.reduce((total, ex, exIdx) => {
      const spec = sessionPlan.exercises[exIdx];
      if (!spec || spec.equipment === 'treadmill') return total;
      return (
        total +
        ex.sets.reduce((sSum, s) => {
          if (!s.done) return sSum;
          const plateInfo = calculatePlateLoading(spec.equipment, s.weightKg, equipmentConfig);
          const sideMul = spec.perSide ? 2 : 1;
          return sSum + plateInfo.tonnageLoadKg * s.reps * sideMul;
        }, 0)
      );
    }, 0);
  }, [loggedExercises, sessionPlan.exercises, equipmentConfig]);

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weightKg' | 'reps' | 'done',
    value: number | boolean
  ) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const spec = sessionPlan.exercises[exIdx];
        const sets = ex.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s));
        const allDoneTopReps = Boolean(spec && sets.every((s) => s.done && s.reps >= spec.repsMax));
        return { ...ex, sets, readyToProgress: allDoneTopReps };
      })
    );
    if (field === 'done' && value === true) {
      const rest = sessionPlan.exercises[exIdx]?.restSec ?? 75;
      if (rest > 0) setRestSecondsLeft(rest);
    }
  };

  const warmupDoneCount = sessionPlan.warmupSteps.filter((s) => warmupChecked[s.id]).length;
  const cooldownDoneCount = sessionPlan.cooldownSteps.filter((s) => cooldownChecked[s.id]).length;
  const totalSetsCount = loggedExercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const doneSetsCount = loggedExercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.done).length, 0);

  const handleSaveSession = () => {
    const cleanedExercises = loggedExercises.map((ex) => {
      const anyChecked = ex.sets.some((s) => s.done);
      return anyChecked ? ex : { ...ex, sets: ex.sets.map((s) => ({ ...s, done: true })) };
    });

    const finalVolume = cleanedExercises.reduce((sum, ex, exIdx) => {
      const spec = sessionPlan.exercises[exIdx];
      if (!spec || spec.equipment === 'treadmill') return sum;
      return (
        sum +
        ex.sets.reduce((ss, s) => {
          if (!s.done) return ss;
          const plateInfo = calculatePlateLoading(spec.equipment, s.weightKg, equipmentConfig);
          const sideMul = spec.perSide ? 2 : 1;
          return ss + plateInfo.tonnageLoadKg * s.reps * sideMul;
        }, 0)
      );
    }, 0);

    const computedDuration = liveElapsedSec >= 60 ? Math.max(1, Math.round(liveElapsedSec / 60)) : durationMin;
    const isCooldownDone = cooldownDoneCount >= Math.max(1, Math.ceil(sessionPlan.cooldownSteps.length * 0.5));
    const isWarmupDone = warmupDoneCount >= Math.max(1, Math.ceil(sessionPlan.warmupSteps.length * 0.5));

    addWorkout({
      date: todayISO,
      templateId: sessionPlan.legacyTemplateId,
      title: `S#${sessionPlan.sessionNumber} · ${sessionPlan.shortTitle}`,
      durationMin: computedDuration,
      totalVolumeKg: Math.round(finalVolume),
      treadmillKm: sessionPlan.hasTreadmill ? fitronicKm : 0,
      treadmillIncline: sessionPlan.hasTreadmill ? fitronicLevel : 0,
      kneePainFree,
      exercises: cleanedExercises,
      sessionNumber: sessionPlan.sessionNumber,
      sessionType: sessionPlan.sessionType,
      cycleNumber: sessionPlan.cycleNumber,
      phaseNumber: sessionPlan.phase.phase,
      isDeload: sessionPlan.isDeload,
      warmupDone: isWarmupDone,
      cooldownDone: isCooldownDone,
      notes: notes.trim() || undefined,
    });

    stopLiveWorkout();
    playGentleChime('complete');
    setNotes('');
    setForceExtraSessionToday(false);
    // Stay right on the Sală tab so the peaceful "✓ Antrenamentul de azi este GATA" card appears!
    setTab('session');
  };

  // Daily completion flags (persisted from real state — gives instant peace of mind!)
  const backDoneToday = Boolean(todayLog.habits.back_routine || postureStats.loggedBackOnlyToday);
  const todayMainWorkout = useMemo(
    () => state.workouts.find((w) => w.date === todayISO && w.templateId !== 'back_only') || null,
    [state.workouts, todayISO]
  );
  const kneeDoneToday = useMemo(
    () => tennisKneeState.recentStabilityLog.some((e) => e.date === todayISO),
    [tennisKneeState.recentStabilityLog, todayISO]
  );
  const nextQueuedPlan = useMemo(
    () => getSessionPlan2027(programState.currentSessionNumber),
    [programState.currentSessionNumber]
  );
  const gymDoneOrRestToday = Boolean(todayMainWorkout || recoveryStatus.isRestLoggedToday);
  const allPhysicalDoneToday = Boolean(backDoneToday && gymDoneOrRestToday);

  // Current cycle's 5 session numbers (A..E) so user can freely switch day order inside the cycle
  const cycleStartNum = (sessionPlan.cycleNumber - 1) * 5 + 1;
  const completedSet = useMemo(
    () => new Set(programState.completedSessionNumbers),
    [programState.completedSessionNumbers]
  );

  const volumeChartData = useMemo(() => {
    return [...state.workouts]
      .reverse()
      .slice(-14)
      .map((w) => ({
        date: w.date.slice(5),
        vol: Math.round(w.totalVolumeKg),
        km: w.treadmillKm || 0,
      }));
  }, [state.workouts]);

  const annualPct = Math.round((programState.completedSessionNumbers.length / TOTAL_SESSIONS_2027) * 100);

  return (
    <div className="space-y-3">
      {/* PEACE-OF-MIND DAILY STATUS STRIP ("Ce am de făcut azi & ce am terminat") */}
      <div
        className={`rounded-2xl border p-2.5 transition ${
          allPhysicalDoneToday
            ? 'border-[#355E43]/45 bg-[#E2EFE4]'
            : 'border-[#D8CAB0] bg-[#EFE7D6]'
        }`}
      >
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <button
            type="button"
            onClick={() => setTab('back')}
            className={`flex flex-col items-center rounded-xl border px-1.5 py-1.5 transition ${
              backDoneToday
                ? 'border-[#355E43]/40 bg-[#D7EBDC] text-[#1D472B]'
                : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136] hover:bg-white'
            }`}
          >
            <span className="text-[10.5px] font-extrabold">
              1. Spate {backDoneToday ? '✓' : ''}
            </span>
            <span className="text-[9px] font-semibold opacity-80">
              {backDoneToday ? 'Terminat azi' : 'Dimineața'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab('session')}
            className={`flex flex-col items-center rounded-xl border px-1.5 py-1.5 transition ${
              todayMainWorkout
                ? 'border-[#355E43]/40 bg-[#D7EBDC] text-[#1D472B]'
                : recoveryStatus.isRestLoggedToday
                  ? 'border-[#C68934]/45 bg-[#FBF1DA] text-[#6E4914]'
                  : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136] hover:bg-white'
            }`}
          >
            <span className="text-[10.5px] font-extrabold">
              2. Sală {todayMainWorkout ? '✓' : recoveryStatus.isRestLoggedToday ? '☕' : ''}
            </span>
            <span className="text-[9px] font-semibold opacity-80 tabular-nums">
              {todayMainWorkout
                ? 'Terminat azi'
                : recoveryStatus.isRestLoggedToday
                  ? 'Zi de pauză'
                  : `Urmează #${programState.currentSessionNumber}`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab('tennis')}
            className={`flex flex-col items-center rounded-xl border px-1.5 py-1.5 transition ${
              kneeDoneToday
                ? 'border-[#355E43]/40 bg-[#D7EBDC] text-[#1D472B]'
                : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136] hover:bg-white'
            }`}
          >
            <span className="text-[10.5px] font-extrabold">
              3. Rotulă {kneeDoneToday ? '✓' : ''}
            </span>
            <span className="text-[9px] font-semibold opacity-80">
              {kneeDoneToday
                ? 'Terminat azi'
                : sessionPlan.sessionType === 'B' ||
                    sessionPlan.sessionType === 'C' ||
                    sessionPlan.sessionType === 'E'
                  ? `Faza ${tennisKneeState.currentPhase}`
                  : 'Opțional azi'}
            </span>
          </button>
        </div>

        {allPhysicalDoneToday && (
          <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-extrabold text-[#1E4A2D]">
            <Check className="h-3.5 w-3.5 stroke-[3]" />
            <span>Ai terminat tot ce ți-ai propus pe azi — poți sta liniștit!</span>
          </div>
        )}
      </div>

      {/* Clean Daily-Order 5-Tab Bar: Spate -> Sală -> Tenis -> Plan (260 overview) -> PR */}
      <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {[
          { id: 'back', label: 'Spate', done: backDoneToday },
          { id: 'session', label: 'Sală', done: gymDoneOrRestToday },
          { id: 'tennis', label: 'Tenis', done: kneeDoneToday },
          { id: 'yearmap', label: 'Plan', done: false },
          { id: 'skills', label: 'PR', done: false },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`relative rounded-lg px-1 py-2 text-[11px] font-bold transition ${
              tab === t.id ? 'bg-[#2C241E] text-[#F6ECE0]' : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            <span>{t.label}</span>
            {t.done && (
              <span
                className={`ml-0.5 inline-block text-[9.5px] font-black ${
                  tab === t.id ? 'text-[#82E0A2]' : 'text-[#2D6B42]'
                }`}
              >
                ✓
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 2 — HARTA ANULUI 2027 (260 SESIUNI · 4 MACRO-FAZE) */}
      {tab === 'yearmap' && (
        <YearMap2027View
          currentSessionNumber={programState.currentSessionNumber}
          completedSessionNumbers={programState.completedSessionNumbers}
          equipmentConfig={equipmentConfig}
          onOpenVisualGuide={openVisualGuide}
          onSelectSession={(num) => {
            setActiveSessionNum(num);
            setTab('session');
          }}
        />
      )}

      {/* TAB 3 — RUTINA DE ÎNDREPTAT SPATELE & POSTURĂ (FAZELE 1–4 · PLAN A/B) */}
      {tab === 'back' && (
        <LiveBackRoutineCoach
          defaultPhase={currentProgramPhase}
          postureStats={postureStats}
          alreadyDoneToday={Boolean(todayLog.habits.back_routine)}
          onOpenVisualGuide={openVisualGuide}
          onComplete={({ phase, planMode, durationMin: backDur }) => {
            if (!postureStats.loggedBackOnlyToday) {
              addWorkout({
                date: todayISO,
                templateId: 'back_only',
                title: `Postură & Spate · Faza ${phase} (Plan ${planMode})`,
                durationMin: backDur,
                totalVolumeKg: 0,
                kneePainFree: true,
                exercises: [],
                phaseNumber: phase,
                notes: `Rutina de îndreptat spatele — Faza ${phase}, Plan ${planMode} (${backDur} min)`,
              });
            } else if (!todayLog.habits.back_routine) {
              toggleHabit('back_routine', todayISO);
            }
          }}
        />
      )}

      {/* TAB 4 — PROTECȚIE ROTULĂ & REVENIRE LA TENIS (4 FAZE + 5 TESTE LUMINĂ VERDE) */}
      {tab === 'tennis' && <TennisKneeView onOpenVisualGuide={openVisualGuide} />}

      {/* TAB 5 — SKILL TREE, PR-URI & ISTORIC */}
      {tab === 'skills' && (
        <div className="space-y-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPrSubTab('pr')}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                prSubTab === 'pr'
                  ? 'bg-[#355E43] text-white'
                  : 'border border-[#D8CAB0] bg-[#FAF6EC] text-[#5C4E42]'
              }`}
            >
              Skill & PR
            </button>
            <button
              type="button"
              onClick={() => setPrSubTab('history')}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                prSubTab === 'history'
                  ? 'bg-[#355E43] text-white'
                  : 'border border-[#D8CAB0] bg-[#FAF6EC] text-[#5C4E42]'
              }`}
            >
              Istoric ({state.workouts.length})
            </button>
          </div>

          {prSubTab === 'pr' && (
            <>
              {/* Return to Tennis & Physical Summary */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-bold text-[#2C241E]">
                <ShieldCheck className="h-4 w-4 text-[#355E43]" /> Revenire la Tenis (Rotule)
              </span>
              <span className="font-bold text-[#355E43] tabular-nums">{city.stats.tennisReadinessPercent}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#DDD0B6]">
              <div
                style={{ width: `${Math.max(4, city.stats.tennisReadinessPercent)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#A6543A] via-[#C68E3F] to-[#355E43]"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#5C4E42] tabular-nums">
              <span><strong>{(city.stats.totalTonnageKg / 1000).toFixed(1)}t</strong> ridicate</span>
              <span><strong>{programState.completedSessionNumbers.length}/260</strong> sesiuni</span>
              <span><strong>{city.stats.totalKmWalked} km</strong> D6000</span>
            </div>
          </div>

          {/* 4-Branch Skill Tree */}
          <div className="rounded-2xl border border-[#C8AE82] bg-[#FAF6EC] p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#2C241E]">
                <GitBranch className="h-4 w-4 text-[#A6543A]" /> Skill Tree — Cazarma
              </h4>
              {analytics.pullToPushRatio !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                    analytics.pullToPushRatio >= 1.1
                      ? 'bg-[#DCECE0] text-[#285236]'
                      : 'bg-[#F7E6CA] text-[#7D521B]'
                  }`}
                >
                  Tras/Împins: {analytics.pullToPushRatio}×
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {analytics.skillBranches.map((br) => (
                <div key={br.id} className="rounded-xl border border-[#DED2BC] bg-[#F5EFE2] p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#2C241E]">{br.name}</span>
                    <span
                      style={{ backgroundColor: br.accent }}
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums"
                    >
                      Lv {br.level}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#DFD2BA]">
                    <div
                      style={{ width: `${Math.max(4, br.progressPercent)}%`, backgroundColor: br.accent }}
                      className="h-full rounded-full"
                    />
                  </div>
                  <div className="mt-1 text-[9px] font-semibold text-[#5C4E42] tabular-nums">{br.xpLabel}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Exercise Progression & Est. 1RM Chart */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#2C241E]">Progresie & 1RM Estimat</div>
              <select
                value={selectedExChartId}
                onChange={(e) => setSelectedExChartId(e.target.value)}
                className="max-w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#2C241E]"
              >
                {analytics.allTrackedExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const exPr = analytics.exercisePrs.find((p) => p.exerciseId === selectedExChartId);
              if (!exPr || exPr.history.length === 0) {
                return (
                  <div className="mt-3 rounded-xl border border-dashed border-[#D4C4A6] bg-[#F5EFE2] p-3 text-center text-xs text-[#6B5B4D]">
                    Salvează sesiuni pentru acest exercițiu ca să vezi curba de progresie și 1RM estimat.
                  </div>
                );
              }
              return (
                <div className="mt-3 space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                    <div className="rounded-xl bg-[#EFE7D6] p-2">
                      <div className="text-[9px] uppercase text-[#6B5B4D]">PR Discuri</div>
                      <div className="font-bold text-[#A6543A] tabular-nums">
                        {exPr.maxWeightKg}kg × {exPr.bestReps}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#EFE7D6] p-2">
                      <div className="text-[9px] uppercase text-[#6B5B4D]">1RM Est.</div>
                      <div className="font-bold text-[#355E43] tabular-nums">{exPr.bestEst1Rm} kg</div>
                    </div>
                    <div className="rounded-xl bg-[#EFE7D6] p-2">
                      <div className="text-[9px] uppercase text-[#6B5B4D]">Sesiuni</div>
                      <div className="font-bold text-[#2C241E] tabular-nums">{exPr.sessionsCount}</div>
                    </div>
                  </div>
                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={exPr.history}>
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                        <YAxis tick={{ fontSize: 10, fill: '#6B5B4D' }} width={32} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FAF6EC',
                            border: '1px solid #C6B698',
                            borderRadius: 12,
                            fontSize: 11,
                          }}
                        />
                        <Line type="monotone" dataKey="maxWeightKg" name="Discuri (kg)" stroke="#A6543A" strokeWidth={2.5} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="est1Rm" name="1RM est." stroke="#355E43" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 2.5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Muscle Group Volume Distribution */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <h4 className="mb-2 text-xs font-bold text-[#2C241E]">Volum pe Grupe Musculare</h4>
            <div className="space-y-1.5">
              {analytics.muscleDistribution.map((m) => (
                <div key={m.group}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#3C3026]">{m.group}</span>
                    <span className="font-bold text-[#6B5B4D] tabular-nums">
                      {m.volumeKg.toLocaleString('ro-RO')} kg ({m.percent}%)
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#E5DAC5]">
                    <div
                      style={{ width: `${Math.max(2, m.percent)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#A6543A] to-[#C99644]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PR Badges List */}
          {analytics.exercisePrs.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="flex items-center gap-1.5 px-1 font-display text-xs font-bold uppercase text-[#5C4E42]">
                <Trophy className="h-3.5 w-3.5 text-[#B57F2E]" /> Recorduri Personale (PR)
              </h4>
              {analytics.exercisePrs.map((pr) => (
                <button
                  key={pr.exerciseId}
                  type="button"
                  onClick={() => setSelectedExChartId(pr.exerciseId)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2 text-left text-xs hover:border-[#B57F2E]"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-bold text-[#2C241E]">{pr.name}</div>
                    <div className="text-[10px] text-[#6B5B4D]">{pr.group} · {pr.bestDate}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F7E6C2] px-2 py-0.5 text-[10.5px] font-extrabold text-[#7D5118] tabular-nums">
                    {pr.maxWeightKg}kg × {pr.bestReps}
                  </span>
                </button>
              ))}
            </div>
          )}
            </>
          )}

          {prSubTab === 'history' && (
            <div className="space-y-3">
              {/* Quick Queue Jump & Rest Days Count */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] px-3 py-2 text-[11px] tabular-nums">
                <span>
                  <strong className="text-[#2C241E]">{state.workouts.length}</strong> sesiuni ·{' '}
                  <strong className="text-[#355E43]">{programState.restDaysLogged.length}</strong> zile pauză
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = Math.min(TOTAL_SESSIONS_2027, programState.currentSessionNumber + 1);
                    updateWorkoutProgramState({ currentSessionNumber: nextNum });
                  }}
                  className="rounded-lg bg-[#FAF6EC] px-2 py-1 text-[10px] font-bold text-[#5C4E42] hover:bg-[#E2D4BA]"
                  title="Sari la următoarea sesiune din coadă"
                >
                  Sari la #{Math.min(TOTAL_SESSIONS_2027, programState.currentSessionNumber + 1)} →
                </button>
              </div>

              {volumeChartData.length >= 2 && (
                <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
                    <TrendingUp className="h-3.5 w-3.5 text-[#A6543A]" /> Evoluție Volum Ridicat (kg)
                  </div>
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={volumeChartData}>
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                        <YAxis tick={{ fontSize: 10, fill: '#6B5B4D' }} width={36} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FAF6EC',
                            border: '1px solid #C6B698',
                            borderRadius: 12,
                            fontSize: 11,
                          }}
                        />
                        <Area type="monotone" dataKey="vol" name="Volum (kg)" stroke="#A6543A" fill="#A6543A" fillOpacity={0.2} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {state.workouts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#C6B698] bg-[#FAF6EC] p-5 text-center text-xs text-[#6B5B4D]">
                  <Activity className="mx-auto mb-1.5 h-6 w-6 text-[#A6543A]/60" />
                  Nicio sesiune salvată încă. Începe cu <strong>Sesiunea #1 / 260</strong> din primul tab!
                </div>
              ) : (
                <div className="space-y-2">
                  {state.workouts.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {w.sessionNumber && (
                            <span className="rounded bg-[#2C241E] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#F5D692] tabular-nums">
                              #{w.sessionNumber}
                            </span>
                          )}
                          <strong className="text-[#2C241E]">{w.title}</strong>
                          {w.isDeload && (
                            <span className="rounded bg-[#ECE5F4] px-1.5 py-0.5 text-[9px] font-bold text-[#52436B]">
                              Deload
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6B5B4D] tabular-nums">
                          {w.date} · {w.durationMin}m
                          {w.totalVolumeKg > 0 ? ` · ${w.totalVolumeKg.toLocaleString('ro-RO')} kg` : ''}
                          {w.treadmillKm ? ` · D6000 ${w.treadmillKm} km` : ''}
                          {w.treadmillIncline ? ` (Nivel ${w.treadmillIncline})` : ''}
                        </div>
                        {w.prBrokenNames && w.prBrokenNames.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {w.prBrokenNames.map((pr, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-0.5 rounded-full bg-[#F7E6C2] px-2 py-0.5 text-[9.5px] font-extrabold text-[#7D5118]"
                              >
                                <Sparkles className="h-2.5 w-2.5" /> PR: {pr}
                              </span>
                            ))}
                          </div>
                        )}
                        {w.notes && <p className="mt-1 italic text-[#5C4E42]">„{w.notes}”</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteWorkout(w.id)}
                        className="rounded-lg p-1.5 text-[#8A7A68] hover:bg-[#F5DFDC] hover:text-[#8E3529]"
                        aria-label="Șterge sesiunea"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2 — SALĂ (SESIUNEA CURENTĂ SAU ECRAN LINIȘTITOR „TERMINAT PE AZI”) */}
      {tab === 'session' && todayMainWorkout && !forceExtraSessionToday && (
        <div className="space-y-3">
          {/* DONE-FOR-TODAY CELEBRATION CARD (NO TOMORROW CHECKBOXES SHOWN!) */}
          <div className="space-y-3 rounded-2xl border-2 border-[#355E43] bg-gradient-to-br from-[#1F3A29] to-[#172B1F] p-4 text-[#F6ECE0] shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#54B074] text-[#102417] shadow">
                <Check className="h-6 w-6 stroke-[3]" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#9BE0B3]">
                  ✓ Complet pe ziua de azi
                </div>
                <h3 className="font-display text-base font-bold text-white">
                  Antrenamentul de azi este GATA!
                </h3>
              </div>
            </div>

            <div className="rounded-xl bg-black/25 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[#FFF5E2]">
                  {todayMainWorkout.sessionNumber ? `#${todayMainWorkout.sessionNumber} · ` : ''}
                  {todayMainWorkout.title}
                </strong>
                <span className="shrink-0 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-[#DDF3E4] tabular-nums">
                  {todayMainWorkout.durationMin} min
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#CBE0D2] tabular-nums">
                {todayMainWorkout.totalVolumeKg > 0 && (
                  <span>Volum: {Math.round(todayMainWorkout.totalVolumeKg).toLocaleString('ro-RO')} kg</span>
                )}
                {todayMainWorkout.treadmillKm ? (
                  <span>
                    · Bandă: {todayMainWorkout.treadmillKm} km
                    {todayMainWorkout.treadmillIncline ? ` (Nivel ${todayMainWorkout.treadmillIncline})` : ''}
                  </span>
                ) : null}
                <span>· {todayMainWorkout.kneePainFree ? 'Genunchi 100% OK ✓' : 'Ușor disconfort notat'}</span>
              </div>

              {todayMainWorkout.prBrokenNames && todayMainWorkout.prBrokenNames.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
                  {todayMainWorkout.prBrokenNames.map((pr, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F5D084] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1E1409]"
                    >
                      <Trophy className="h-3 w-3" /> PR Nou: {pr}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Calm Read-Only Preview of What's Next (NO checkboxes!) */}
            <div className="rounded-xl border border-white/12 bg-white/8 px-3 py-2.5 text-[11.5px] text-[#DCE8DF]">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#F2CA7A]">
                Data viitoare (mâine sau după pauză)
              </div>
              <div className="mt-0.5 font-semibold text-white">
                Continui exact de unde ai rămas: <strong>#{nextQueuedPlan.sessionNumber} — {nextQueuedPlan.title}</strong>
              </div>
              <div className="mt-0.5 text-[10.5px] text-[#BDD3C4]">
                Dacă mâine iei pauză sau nu intri în aplicație, ziua se trece automat ca pauză și #{nextQueuedPlan.sessionNumber} te așteaptă!
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setPrSubTab('pr');
                  setTab('skills');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D8A754] px-3 py-2 text-xs font-extrabold text-[#1E150D] transition hover:bg-[#E5B869]"
              >
                <Trophy className="h-3.5 w-3.5" /> Vezi PR-uri & Grafice
              </button>
              <button
                type="button"
                onClick={() => setForceExtraSessionToday(true)}
                className="text-[10.5px] font-semibold text-[#C8DEC9] underline decoration-dotted hover:text-white"
              >
                Fă o sesiune extra azi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2 — REST DAY ASSUMED TODAY (CALM RECOVERY CARD) */}
      {tab === 'session' && !todayMainWorkout && recoveryStatus.isRestLoggedToday && !forceExtraSessionToday && (
        <div className="space-y-3">
          <div className="space-y-3 rounded-2xl border-2 border-[#C8AE82] bg-[#FAF3E2] p-4 text-[#3A2B18]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#A97A38] text-white shadow-xs">
                <Coffee className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A681D]">
                  ☕ Zi de Pauză · Refacere
                </div>
                <h3 className="font-display text-base font-bold text-[#2C241E]">
                  Azi te odihnești — ai terminat pe partea de sală!
                </h3>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#5C4A36]">
              Mușchii cresc în zilele de refacere. Când revii mâine (sau după oricâte zile de pauză), continui exact de unde ai rămas: <strong>#{nextQueuedPlan.sessionNumber} — {nextQueuedPlan.title}</strong>.
            </p>
            <button
              type="button"
              onClick={() => toggleRestDay(todayISO)}
              className="w-full rounded-xl border border-[#C8AE82] bg-white py-2 text-xs font-bold text-[#4E3B22] hover:bg-[#EFE7D6]"
            >
              M-am răzgândit · Deschide #{nextQueuedPlan.sessionNumber} azi
            </button>
          </div>
        </div>
      )}

      {/* TAB 2 — ACTIVE WORKOUT SESSION (#X) */}
      {tab === 'session' && ((!todayMainWorkout && !recoveryStatus.isRestLoggedToday) || forceExtraSessionToday) && (
        <div className="space-y-3">
          {forceExtraSessionToday && (
            <button
              type="button"
              onClick={() => setForceExtraSessionToday(false)}
              className="w-full rounded-xl border border-[#355E43]/40 bg-[#E3ECDF] py-1.5 text-[11px] font-bold text-[#1F4A2F]"
            >
              ← Înapoi la rezumatul zilei de azi (terminat ✓)
            </button>
          )}
          {/* SESSION HERO CARD */}
          <div className="rounded-2xl border border-[#C8AE82]/75 bg-gradient-to-br from-[#2B2017] to-[#211912] p-3.5 text-[#F6ECE0] shadow-sm">
            {/* Top Meta Row + Prev/Next */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  style={{ backgroundColor: SESSION_TYPE_META[sessionPlan.sessionType].accent }}
                  className="rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-white"
                >
                  Ziua {sessionPlan.sessionType}
                </span>
                <span className="text-[10.5px] font-bold text-[#F0C97A] tabular-nums">
                  Faza {sessionPlan.phase.phase} · Ciclul {sessionPlan.cycleNumber}/52
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={activeSessionNum <= 1}
                  onClick={() => setActiveSessionNum((n) => Math.max(1, n - 1))}
                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-[#F6ECE0] hover:bg-white/20 disabled:opacity-30"
                  aria-label="Sesiunea anterioară"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-1 text-[11px] font-extrabold text-[#FFF4DE] tabular-nums">
                  #{sessionPlan.sessionNumber}/{TOTAL_SESSIONS_2027}
                </span>
                <button
                  type="button"
                  disabled={activeSessionNum >= TOTAL_SESSIONS_2027}
                  onClick={() => setActiveSessionNum((n) => Math.min(TOTAL_SESSIONS_2027, n + 1))}
                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-[#F6ECE0] hover:bg-white/20 disabled:opacity-30"
                  aria-label="Sesiunea următoare"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#FFF7E8]">{sessionPlan.title}</h3>
              <span className="shrink-0 text-[10px] text-[#CEBEA6] tabular-nums">~{sessionPlan.estimatedMin} min</span>
            </div>

            {/* Deload / Annual Eval Banner */}
            {sessionPlan.isDeload && (
              <div className="mt-2 rounded-xl border border-[#B7A1D6]/40 bg-[#4E3D66]/60 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#EFE6FA]">
                CICLU DE DELOAD · 2 serii curate · -20% greutate · RIR 4 · +5m elasticitate
              </div>
            )}
            {sessionPlan.isAnnualEvaluation && (
              <div className="mt-2 rounded-xl border border-[#F2C464]/50 bg-[#7A541A]/60 px-2.5 py-1.5 text-[10.5px] font-semibold text-[#FFF2CF]">
                <Award className="mr-1 inline h-3.5 w-3.5" /> Săptămâna de Evaluare Anuală 2027 (PR-uri + Mobilitate + Bandă)
              </div>
            )}

            {/* Quick Cycle Order Switcher (A B C D E) + Jump back to current */}
            <div className="mt-2.5 flex items-center justify-between gap-1.5">
              <div className="flex flex-1 gap-1">
                {(['A', 'B', 'C', 'D', 'E'] as const).map((letter, idx) => {
                  const sNum = cycleStartNum + idx;
                  const isSel = sNum === activeSessionNum;
                  const isDone = completedSet.has(sNum);
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setActiveSessionNum(sNum)}
                      className={`flex flex-1 items-center justify-center gap-0.5 rounded-lg py-1 text-[10.5px] font-extrabold transition ${
                        isSel
                          ? 'bg-[#D8A754] text-[#1D150D]'
                          : isDone
                            ? 'bg-[#355E43]/70 text-[#DDF2E4]'
                            : 'bg-white/10 text-[#E5D7C2] hover:bg-white/20'
                      }`}
                      title={`Sesiunea #${sNum} · ${SESSION_TYPE_META[letter].shortTitle}`}
                    >
                      {letter}
                      {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
              {activeSessionNum !== programState.currentSessionNumber && (
                <button
                  type="button"
                  onClick={() => setActiveSessionNum(programState.currentSessionNumber)}
                  className="shrink-0 rounded-lg bg-white/15 px-2 py-1 text-[10px] font-bold text-[#F5D692]"
                >
                  → #{programState.currentSessionNumber}
                </button>
              )}
            </div>

            {/* Annual Progress Bar (X / 260) */}
            <div className="mt-2.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  style={{ width: `${Math.max(2, annualPct)}%` }}
                  className="h-full rounded-full bg-[#E5B863] transition-all"
                />
              </div>
              <span className="text-[9.5px] font-bold text-[#D9C7AE] tabular-nums">
                {programState.completedSessionNumbers.length}/260 ({annualPct}%)
              </span>
            </div>

            {/* Live Stopwatch / Start Session Button */}
            <div className="mt-2.5">
              {liveStartedAt ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-black/35 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#7AD198]" />
                    <span className="font-display text-base font-bold text-[#F5D692] tabular-nums">
                      {Math.floor(liveElapsedSec / 60)}:{String(liveElapsedSec % 60).padStart(2, '0')}
                    </span>
                    <span className="text-[10.5px] text-[#CEBEA6] tabular-nums">
                      · {Math.round(liveVolumeKg).toLocaleString('ro-RO')} kg
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={stopLiveWorkout}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                  >
                    <Pause className="h-3 w-3" /> Oprește
                  </button>
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={startLiveWorkout}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D8A754] py-2 text-xs font-extrabold text-[#1E150D] shadow transition hover:bg-[#E4B86A] active:scale-[0.99]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Pornește Sesiunea #{sessionPlan.sessionNumber}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRestDay(todayISO)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                      recoveryStatus.isRestLoggedToday
                        ? 'border-[#82C994] bg-[#355E43] text-white'
                        : 'border-white/20 bg-white/10 text-[#F5EAD8] hover:bg-white/20'
                    }`}
                    title="Marchează ziua de azi ca Zi de Pauză Asumată (Refacere)"
                  >
                    <Coffee className="h-3.5 w-3.5" />
                    {recoveryStatus.isRestLoggedToday ? 'Pauză ✓' : 'Pauză'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* COMPACT RECOVERY CADENCE LINE */}
          <div
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
              recoveryStatus.tone === 'rest_suggested'
                ? 'border-[#C68934]/60 bg-[#FAF0D7] text-[#6B4712]'
                : recoveryStatus.tone === 'recovered'
                  ? 'border-[#355E43]/35 bg-[#E6F0E7] text-[#234730]'
                  : 'border-[#D8CAB0] bg-[#EFE7D6] text-[#4E4136]'
            }`}
          >
            <span className="leading-snug">{recoveryStatus.message}</span>
            {recoveryStatus.daysSinceLastWorkout !== null && (
              <span className="shrink-0 rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-extrabold tabular-nums">
                {recoveryStatus.daysSinceLastWorkout}z
              </span>
            )}
          </div>

          {/* ACTIVE STEP COUNTDOWN TIMER BANNER (Warmup / Stretch holds) */}
          {stepTimerSec > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#3A6F8F]/40 bg-[#E6F1F5] px-3 py-2 text-xs text-[#1D4254]">
              <div className="flex min-w-0 items-center gap-2">
                <Timer className="h-4 w-4 shrink-0 animate-pulse text-[#3A6F8F]" />
                <span className="truncate font-bold">{stepTimerLabel}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-display text-sm font-bold tabular-nums">
                  {Math.floor(stepTimerSec / 60)}:{String(stepTimerSec % 60).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStepTimerSec(0);
                    setStepTimerLabel(null);
                  }}
                  className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-[#3A6F8F]"
                >
                  Stop
                </button>
              </div>
            </div>
          )}

          {/* MINI-BLOC INTEGRAT PROTECȚIE ROTULĂ (10–12 MIN) ÎN ZILELE B, C ȘI E */}
          {(sessionPlan.sessionType === 'B' ||
            sessionPlan.sessionType === 'C' ||
            sessionPlan.sessionType === 'E') && (
            <div className="rounded-2xl border border-[#355E43]/40 bg-[#EAF2EB] p-3">
              <button
                type="button"
                onClick={() => setKneeMiniOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-[#1E472D]"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#355E43]" />
                  🛡️ Protecție Rotulă — Faza {tennisKneeState.currentPhase} (10–12m)
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[10.5px] tabular-nums">
                  {kneeDoneToday ? 'Terminat azi ✓' : `${tennisKneeState.completedDrillsCount} ses.`}
                  {kneeMiniOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </span>
              </button>

              {kneeMiniOpen && (
                <div className="mt-2.5 space-y-1.5 border-t border-[#355E43]/20 pt-2.5">
                  {kneeDoneToday && (
                    <div className="rounded-xl bg-[#D7EBDC] px-2.5 py-1.5 text-[11px] font-bold text-[#1D472B]">
                      ✓ Blocul de Protecție Rotulă este salvat pe azi!
                    </div>
                  )}
                  {tennisKneePhaseCfg.drills.map((d) => {
                    const checked = Boolean(kneeMiniChecked[d.id] || kneeDoneToday);
                    return (
                      <div
                        key={d.id}
                        className={`flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-[11px] transition ${
                          checked ? 'border-[#355E43]/40 bg-[#D7E9DA]' : 'border-[#C6DAC9] bg-white'
                        }`}
                      >
                        <ExerciseGuideThumbButton
                          exerciseId={d.id}
                          exerciseName={d.name}
                          onOpen={openVisualGuide}
                          size="sm"
                        />
                        <button
                          type="button"
                          onClick={() => setKneeMiniChecked((prev) => ({ ...prev, [d.id]: !prev[d.id] }))}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <div
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              checked ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#9EB8A3]'
                            }`}
                          >
                            {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </div>
                          <span className={`min-w-0 flex-1 font-bold ${checked ? 'text-[#224A30] line-through' : 'text-[#2C241E]'}`}>
                            {d.order}. {d.name}
                          </span>
                          <span className="shrink-0 text-[10px] font-semibold text-[#4E6354] tabular-nums">
                            {d.prescription}
                          </span>
                        </button>
                      </div>
                    );
                  })}

                  <div className="flex items-center gap-1.5 pt-1 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setKneeMiniStable(true)}
                      className={`flex-1 rounded-lg py-1.5 font-bold ${
                        kneeMiniStable ? 'bg-[#355E43] text-white' : 'bg-white text-[#4E4136]'
                      }`}
                    >
                      100% stabil ✓
                    </button>
                    <button
                      type="button"
                      onClick={() => setKneeMiniStable(false)}
                      className={`flex-1 rounded-lg py-1.5 font-bold ${
                        !kneeMiniStable ? 'bg-[#B65F36] text-white' : 'bg-white text-[#4E4136]'
                      }`}
                    >
                      Ușor disconfort
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setTab('tennis')}
                      className="text-[10.5px] font-bold text-[#2E583D] underline decoration-dotted"
                    >
                      Deschide Tab Tenis →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logTennisKneeDrill(kneeMiniStable, todayISO);
                        const allDone: Record<string, boolean> = {};
                        tennisKneePhaseCfg.drills.forEach((dr) => {
                          allDone[dr.id] = true;
                        });
                        setKneeMiniChecked(allDone);
                        playGentleChime('step');
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-extrabold ${
                        kneeDoneToday
                          ? 'border border-[#355E43]/40 bg-[#D7EBDC] text-[#1D472B]'
                          : 'bg-[#2C241E] text-[#F5D692]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                      {kneeDoneToday ? '✓ Salvat pe azi' : 'Salvează Bloc Rotulă'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3-STAGE SEQUENTIAL PILLS (1. Încălzire · 2. Antrenament · 3. Elasticitate) */}
          <div ref={stageBarRef} className="grid grid-cols-3 gap-1.5 scroll-mt-2">
            <button
              type="button"
              onClick={() => setOpenStage('warmup')}
              className={`flex flex-col items-center rounded-xl border py-2 text-center transition ${
                openStage === 'warmup'
                  ? 'border-[#C66331] bg-[#2C241E] text-[#F5D692]'
                  : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136]'
              }`}
            >
              <span className="flex items-center gap-1 text-[11px] font-bold">
                <Flame className="h-3 w-3 text-[#E07A47]" /> 1. Încălzire
              </span>
              <span className="text-[9.5px] opacity-80 tabular-nums">
                {warmupDoneCount}/{sessionPlan.warmupSteps.length} · {sessionPlan.warmupMin}m
              </span>
            </button>
            <button
              type="button"
              onClick={() => setOpenStage('main')}
              className={`flex flex-col items-center rounded-xl border py-2 text-center transition ${
                openStage === 'main'
                  ? 'border-[#A6543A] bg-[#2C241E] text-[#F5D692]'
                  : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136]'
              }`}
            >
              <span className="flex items-center gap-1 text-[11px] font-bold">
                <Dumbbell className="h-3 w-3 text-[#E5B863]" /> 2. Principal
              </span>
              <span className="text-[9.5px] opacity-80 tabular-nums">
                {doneSetsCount}/{totalSetsCount} serii
              </span>
            </button>
            <button
              type="button"
              onClick={() => setOpenStage('cooldown')}
              className={`flex flex-col items-center rounded-xl border py-2 text-center transition ${
                openStage === 'cooldown'
                  ? 'border-[#355E43] bg-[#2C241E] text-[#F5D692]'
                  : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#4E4136]'
              }`}
            >
              <span className="flex items-center gap-1 text-[11px] font-bold">
                <Wind className="h-3 w-3 text-[#82C994]" /> 3. Elasticitate
              </span>
              <span className="text-[9.5px] opacity-80 tabular-nums">
                {cooldownDoneCount}/{sessionPlan.cooldownSteps.length} · {sessionPlan.cooldownMin}m
              </span>
            </button>
          </div>

          {/* STAGE 1: WARMUP (with big bottom CTA after checking off all warmup steps!) */}
          {openStage === 'warmup' && (
            <div className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-bold text-[#2C241E]">{sessionPlan.warmupTitle}</h4>
                <span className="text-[10px] font-bold text-[#6B5B4D] tabular-nums">
                  {warmupDoneCount}/{sessionPlan.warmupSteps.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {sessionPlan.warmupSteps.map((step) => {
                  const checked = Boolean(warmupChecked[step.id]);
                  return (
                    <div
                      key={step.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2 py-1.5 text-xs ${
                        checked ? 'border-[#355E43]/40 bg-[#E3ECDF]' : 'border-[#E2D6C0] bg-white'
                      }`}
                    >
                      <ExerciseGuideThumbButton
                        exerciseId={step.id}
                        exerciseName={step.label}
                        onOpen={openVisualGuide}
                        size="sm"
                      />
                      <button
                        type="button"
                        onClick={() => setWarmupChecked((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
                        className="flex min-w-0 flex-1 items-start gap-2 text-left"
                      >
                        <div
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            checked ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A]'
                          }`}
                        >
                          {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </div>
                        <div className="min-w-0">
                          <div className={`font-semibold leading-snug ${checked ? 'text-[#285236] line-through' : 'text-[#2C241E]'}`}>
                            {step.label}
                          </div>
                          {step.kneelingMatTip && (
                            <div className="mt-0.5 text-[10px] text-[#7A5E3B]">
                              Îndoaie salteaua sub genunchi pentru confort.
                            </div>
                          )}
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="text-[10px] font-bold text-[#6B5B4D] tabular-nums">{step.durationOrReps}</span>
                        {step.timerSec && (
                          <button
                            type="button"
                            onClick={() => startStepTimer(step)}
                            className="rounded-lg bg-[#EFE7D6] p-1 text-[#3A6F8F] hover:bg-[#DFD2BA]"
                            title="Pornește timer"
                          >
                            <Timer className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => switchStage('main')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2C241E] py-2.5 text-xs font-extrabold text-[#F5D692] shadow transition hover:bg-[#3B3027] active:scale-[0.99]"
              >
                Treci la 2. Principal ({sessionPlan.exercises.length} exerciții) →
              </button>
            </div>
          )}

          {/* STAGE 2: MAIN WORKOUT */}
          {openStage === 'main' && (
            <div className="space-y-2.5">
              {/* Compact Rest Timer Bar */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#2C241E] tabular-nums">
                  <Timer className="h-3.5 w-3.5 text-[#A6543A]" />
                  {restSecondsLeft > 0 ? (
                    <span className="text-[#A6543A]">
                      Pauză: {Math.floor(restSecondsLeft / 60)}:{String(restSecondsLeft % 60).padStart(2, '0')}
                    </span>
                  ) : (
                    <span>Pauză serii</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {[60, 75, 90].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setRestSecondsLeft(sec)}
                      className="rounded-lg bg-[#FAF6EC] px-2 py-1 text-[10px] font-bold text-[#4E4136] hover:bg-[#E2D4BA] tabular-nums"
                    >
                      {sec}s
                    </button>
                  ))}
                  {restSecondsLeft > 0 && (
                    <button
                      type="button"
                      onClick={() => setRestSecondsLeft(0)}
                      className="rounded-lg bg-[#2C241E] p-1 text-white"
                      aria-label="Resetează pauza"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Fitronic D6000 Card (strictly Nivel 1–20 — NO percentages!) */}
              {sessionPlan.hasTreadmill && (
                <div className="space-y-2 rounded-2xl border border-[#B8CDD6] bg-[#EDF5F7] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ExerciseGuideThumbButton
                        exerciseId="fitronic_cardio"
                        exerciseName="Mers înclinat Fitronic D6000"
                        onOpen={openVisualGuide}
                        size="sm"
                      />
                      <span className="text-xs font-extrabold text-[#1E4456]">Bandă Fitronic D6000</span>
                    </div>
                    <span className="rounded-full bg-[#3A6F8F] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      Nivel {fitronicLevel} / 20
                    </span>
                  </div>
                  {sessionPlan.treadmillPrescription && (
                    <p className="text-[11px] font-semibold leading-snug text-[#2E576B]">
                      {sessionPlan.treadmillPrescription}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10px] font-bold text-[#456370]">Înclinație (Nivel 1–20)</span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        step={1}
                        value={fitronicLevel}
                        onChange={(e) => setFitronicLevel(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                        className="mt-0.5 w-full rounded-lg border border-[#B8CDD6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E4456] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] font-bold text-[#456370]">Distanță (km)</span>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={fitronicKm}
                        onChange={(e) => setFitronicKm(Math.max(0, Number(e.target.value) || 0))}
                        className="mt-0.5 w-full rounded-lg border border-[#B8CDD6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E4456] tabular-nums"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Exercise Cards with Live Plate Calculator & Double Progression */}
              <div className="space-y-2">
                {loggedExercises.map((ex, exIdx) => {
                  const pres = prescriptions[exIdx];
                  if (!pres) return null;
                  const spec = pres.spec;
                  const isCueOpen = expandedCueId === `${spec.id}-${exIdx}`;
                  const activePlatesVal = ex.sets[0]?.weightKg ?? pres.suggestedPlatesKg;
                  const livePlatePlan = calculatePlateLoading(spec.equipment, activePlatesVal, equipmentConfig);

                  return (
                    <div
                      key={`${spec.id}-${exIdx}`}
                      className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3"
                    >
                      {/* Exercise Header with 1-Tap Visual Illustration Thumb */}
                      <div className="flex items-start justify-between gap-2">
                        <ExerciseGuideThumbButton
                          exerciseId={spec.id}
                          exerciseName={spec.name}
                          onOpen={openVisualGuide}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-snug text-[#2C241E]">
                            {exIdx + 1}. {spec.name}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
                            <span className="rounded bg-[#EFE7D6] px-1.5 py-0.5 text-[#5C4E42]">
                              {spec.benchAngle}
                            </span>
                            <span className="rounded bg-[#EFE7D6] px-1.5 py-0.5 text-[#5C4E42] tabular-nums">
                              {spec.sets}×{spec.repsLabel}
                            </span>
                            <span className="rounded bg-[#EFE7D6] px-1.5 py-0.5 text-[#5C4E42] tabular-nums">
                              Tempo {spec.tempo}
                            </span>
                            <span className="rounded bg-[#EFE7D6] px-1.5 py-0.5 text-[#5C4E42]">
                              {spec.rir}
                            </span>
                            {spec.fitronicLevel && (
                              <span className="rounded bg-[#DCECF2] px-1.5 py-0.5 text-[#244E63]">
                                {spec.fitronicLevel}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedCueId(isCueOpen ? null : `${spec.id}-${exIdx}`)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFE7D6] text-[#5C4E42] hover:bg-[#E2D4BA]"
                          aria-label="Indicații tehnice"
                          title="Indicații tehnice"
                        >
                          {isCueOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
                        </button>
                      </div>

                      {/* Smart Plate Calculator Badge (Exact Home Inventory!) */}
                      {spec.equipment !== 'bodyweight' && spec.equipment !== 'treadmill' && (
                        <div className="rounded-xl bg-[#EFE7D6] px-2.5 py-1.5 text-[10.5px] font-bold text-[#3C3026] tabular-nums">
                          {livePlatePlan.badgeText}
                          {livePlatePlan.tip && (
                            <div className="mt-0.5 text-[10px] font-medium text-[#7A5622]">{livePlatePlan.tip}</div>
                          )}
                        </div>
                      )}

                      {/* Double Progression / Knee-Safety Auto-Regulation Badge */}
                      {pres.progressionBadge && (
                        <div
                          className={`rounded-lg px-2.5 py-1 text-[10.5px] font-bold ${
                            pres.progressionStatus === 'progress_up'
                              ? 'bg-[#DCECE0] text-[#225233]'
                              : pres.progressionStatus === 'ceiling_tempo'
                                ? 'bg-[#F8E9C8] text-[#7D5116]'
                                : pres.progressionStatus === 'knee_hold'
                                  ? 'bg-[#FCE4DF] text-[#8E3529]'
                                  : 'bg-[#ECE5F4] text-[#52436B]'
                          }`}
                        >
                          {pres.progressionBadge}
                        </div>
                      )}

                      {/* Expandable Technical Cue & Kneeling Mat Tip */}
                      {isCueOpen && (
                        <div className="rounded-xl bg-white/80 px-2.5 py-2 text-[11px] leading-relaxed text-[#4E4136]">
                          <p>{spec.cue}</p>
                          {pres.lastSummary && (
                            <p className="mt-1 font-semibold text-[#355E43]">{pres.lastSummary}</p>
                          )}
                          {spec.kneelingMatTip && (
                            <p className="mt-1 font-semibold text-[#8A6228]">
                              Tip saltea: Îndoaie salteaua sub genunchi pentru confort.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Inline Set Rows */}
                      {spec.equipment !== 'treadmill' && (
                        <div className="space-y-1">
                          {ex.sets.map((s, sIdx) => (
                            <div
                              key={s.setNumber}
                              className={`grid items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs ${
                                spec.equipment === 'bodyweight' || spec.equipment === 'fixed-2kg'
                                  ? 'grid-cols-[28px_1fr_32px]'
                                  : 'grid-cols-[28px_1fr_1fr_32px]'
                              } ${s.done ? 'bg-[#E3ECDF]' : 'bg-white'}`}
                            >
                              <span className="text-[10.5px] font-extrabold text-[#6B5B4D] tabular-nums">
                                S{s.setNumber}
                              </span>

                              {spec.equipment !== 'bodyweight' && spec.equipment !== 'fixed-2kg' && (
                                <label className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min={0}
                                    max={spec.equipment === 'two-dumbbells' ? 10 : 20}
                                    step={2}
                                    value={s.weightKg}
                                    onChange={(e) =>
                                      updateSetField(exIdx, sIdx, 'weightKg', Math.max(0, Number(e.target.value) || 0))
                                    }
                                    className="w-full rounded-lg border border-[#D4C4A6] bg-[#FAF6EC] px-2 py-1 text-center text-xs font-bold text-[#2C241E] tabular-nums"
                                  />
                                  <span className="shrink-0 text-[9.5px] font-bold text-[#6B5B4D]">kg</span>
                                </label>
                              )}

                              <label className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={120}
                                  value={s.reps}
                                  onChange={(e) =>
                                    updateSetField(exIdx, sIdx, 'reps', Math.max(1, Number(e.target.value) || 1))
                                  }
                                  className="w-full rounded-lg border border-[#D4C4A6] bg-[#FAF6EC] px-2 py-1 text-center text-xs font-bold text-[#2C241E] tabular-nums"
                                />
                                <span className="shrink-0 text-[9.5px] font-bold text-[#6B5B4D]">rep</span>
                              </label>

                              <button
                                type="button"
                                onClick={() => updateSetField(exIdx, sIdx, 'done', !s.done)}
                                className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                                  s.done
                                    ? 'border-[#355E43] bg-[#355E43] text-white'
                                    : 'border-[#C8B99D] bg-[#FAF6EC] text-transparent hover:border-[#355E43]'
                                }`}
                                aria-label={`Bifează seria ${s.setNumber}`}
                              >
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Knee Safety Toggle + Duration + Save Session */}
              <div className="space-y-2.5 rounded-2xl border border-[#C8AE82] bg-[#EFE7D6] p-3">
                <button
                  type="button"
                  onClick={() => setKneePainFree((v) => !v)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    kneePainFree
                      ? 'border-[#355E43]/40 bg-[#E3ECDF] text-[#224A30]'
                      : 'border-[#B65F36] bg-[#FBE7E1] text-[#8E3529]'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    {kneePainFree
                      ? 'Genunchi 100% confortabili ✓'
                      : 'Disconfort ușor genunchi (menține greutatea data viitoare)'}
                  </span>
                </button>

                <div className="grid grid-cols-[96px_1fr] gap-2">
                  <label className="block">
                    <span className="text-[10px] font-bold text-[#5C4E42]">Durată (min)</span>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={durationMin}
                      onChange={(e) => setDurationMin(Math.max(5, Number(e.target.value) || 45))}
                      className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2C241E] tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-bold text-[#5C4E42]">Notiță scurtă (opțional)</span>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex: tehnică super curată, energie bună..."
                      className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs text-[#2C241E]"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => switchStage('cooldown')}
                    className="rounded-xl border border-[#355E43]/40 bg-[#FAF6EC] px-3 py-2.5 text-xs font-bold text-[#355E43]"
                  >
                    3. Elasticitate →
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSession}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#355E43] py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-[#294B35] active:scale-[0.99]"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    Salvează Sesiunea #{sessionPlan.sessionNumber}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 3: ELASTICITY & COOLDOWN */}
          {openStage === 'cooldown' && (
            <div className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-bold text-[#2C241E]">{sessionPlan.cooldownTitle}</h4>
                <span className="text-[10px] font-bold text-[#355E43] tabular-nums">
                  {cooldownDoneCount}/{sessionPlan.cooldownSteps.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {sessionPlan.cooldownSteps.map((step) => {
                  const checked = Boolean(cooldownChecked[step.id]);
                  return (
                    <div
                      key={step.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2 py-1.5 text-xs ${
                        checked ? 'border-[#355E43]/40 bg-[#E3ECDF]' : 'border-[#E2D6C0] bg-white'
                      }`}
                    >
                      <ExerciseGuideThumbButton
                        exerciseId={step.id}
                        exerciseName={step.label}
                        onOpen={openVisualGuide}
                        size="sm"
                      />
                      <button
                        type="button"
                        onClick={() => setCooldownChecked((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
                        className="flex min-w-0 flex-1 items-start gap-2 text-left"
                      >
                        <div
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            checked ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A]'
                          }`}
                        >
                          {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </div>
                        <div className="min-w-0">
                          <div className={`font-semibold leading-snug ${checked ? 'text-[#285236] line-through' : 'text-[#2C241E]'}`}>
                            {step.label}
                          </div>
                          {step.kneelingMatTip && (
                            <div className="mt-0.5 text-[10px] text-[#7A5E3B]">
                              Îndoaie salteaua sub genunchi pentru confort.
                            </div>
                          )}
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="text-[10px] font-bold text-[#6B5B4D] tabular-nums">{step.durationOrReps}</span>
                        {step.timerSec && (
                          <button
                            type="button"
                            onClick={() => startStepTimer(step)}
                            className="rounded-lg bg-[#EFE7D6] p-1 text-[#355E43] hover:bg-[#DFD2BA]"
                            title="Pornește timer"
                          >
                            <Timer className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleSaveSession}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#355E43] py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-[#294B35]"
              >
                <Check className="h-4 w-4 stroke-[3]" />
                Finalizează & Salvează Sesiunea #{sessionPlan.sessionNumber}
              </button>
            </div>
          )}
        </div>
      )}

      {/* v10.4 Illustrated Visual Guide Modal (100% Exercise Coverage) */}
      <ExerciseGuideModal
        guide={activeVisualGuide?.guide || null}
        displayTitle={activeVisualGuide?.title}
        onClose={() => setActiveVisualGuide(null)}
      />
    </div>
  );
};
