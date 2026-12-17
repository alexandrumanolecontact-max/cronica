import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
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
} from 'lucide-react';
import { Area, AreaChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import { BACK_ROUTINE_EXERCISES, WORKOUT_TEMPLATES } from '../../data/biblia2027';
import { computeBarracksAnalytics } from '../../engine/barracksAnalytics';
import {
  computeSmartExerciseTargets,
  getYearlyCoachStatus,
} from '../../engine/fitnessCoachEngine';
import { playGentleChime } from '../../lib/chime';
import type { CustomWorkoutTemplate, FitnessTemplateId, LoggedExercise } from '../../types/cronica';
import { FitnessPlanEditor } from '../barracks/FitnessPlanEditor';
import { LiveBackRoutineCoach } from '../barracks/LiveBackRoutineCoach';

const LIVE_WORKOUT_KEY = 'cronica_live_workout_started_at';

export const BarracksModule: React.FC = () => {
  const { state, city, todayISO, addWorkout, deleteWorkout, toggleHabit, todayLog } = useCronica();
  const [tab, setTab] = useState<'workout' | 'plan' | 'skills' | 'back' | 'history' | 'guide'>('workout');

  const analytics = useMemo(() => computeBarracksAnalytics(state), [state]);
  const coach = useMemo(() => getYearlyCoachStatus(state, todayISO), [state, todayISO]);
  const [selectedExChartId, setSelectedExChartId] = useState<string>(
    () => analytics.exercisePrs[0]?.exerciseId || 'db_one_arm_row'
  );

  // All templates come from the user's editable fitness plan (starts as Biblia 2027!)
  const planTemplates = useMemo<CustomWorkoutTemplate[]>(() => {
    const order: FitnessTemplateId[] = ['upper_a', 'lower_a', 'treadmill', 'upper_b', 'lower_b', 'active_walk', 'tennis'];
    return order
      .map((id) => coach.plan.templates[id])
      .filter((t): t is CustomWorkoutTemplate => Boolean(t));
  }, [coach.plan.templates]);

  // Auto-pick today's prescribed workout from the user's 1-year schedule!
  const defaultTemplateId = useMemo<FitnessTemplateId>(() => {
    return coach.todayScheduled === 'rest' ? 'active_walk' : coach.todayScheduled;
  }, [coach.todayScheduled]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<FitnessTemplateId>(defaultTemplateId);
  const template = useMemo(
    () => coach.plan.templates[selectedTemplateId] || planTemplates[0],
    [coach.plan.templates, selectedTemplateId, planTemplates]
  );

  const smartTargets = useMemo(
    () => computeSmartExerciseTargets(template, state.workouts, coach.phase, coach.isDeloadWeek),
    [template, state.workouts, coach.phase, coach.isDeloadWeek]
  );

  // Build editable sets pre-filled with smart coach weights, progression & phase/deload rules!
  const buildInitialExercises = (): LoggedExercise[] => {
    return smartTargets.map((t) => ({
      exerciseId: t.exercise.id,
      name: t.exercise.name,
      targetSets: t.prescribedSets,
      targetReps: t.exercise.repsLabel,
      readyToProgress: t.readyToProgress,
      sets: Array.from({ length: t.prescribedSets }, (_, i) => ({
        setNumber: i + 1,
        weightKg: t.suggestedWeightKg,
        reps: t.exercise.repsMax,
        done: false,
      })),
    }));
  };

  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>(() => buildInitialExercises());
  const [expandedExId, setExpandedExId] = useState<string | null>(null);
  const [durationMin, setDurationMin] = useState(template.durationMin);
  const [treadmillKm, setTreadmillKm] = useState(3.2);
  const [treadmillIncline, setTreadmillIncline] = useState(7.5);
  const [kneePainFree, setKneePainFree] = useState(true);
  const [notes, setNotes] = useState('');

  // Live Workout Stopwatch (persisted across tab switches!)
  const [liveStartedAt, setLiveStartedAt] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(LIVE_WORKOUT_KEY);
      return saved ? Number(saved) || null : null;
    } catch {
      return null;
    }
  });
  const [liveElapsedSec, setLiveElapsedSec] = useState(0);

  // Built-in Rest Timer (60s / 90s / 120s) with gentle audio chime!
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);

  // Daily 10-min Back Routine state
  const [backChecked, setBackChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setLoggedExercises(buildInitialExercises());
    setDurationMin(template.durationMin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template.id, template.exercises.length, coach.weekNumber]);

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

  const liveVolumeKg = useMemo(() => {
    return loggedExercises.reduce((total, ex) => {
      return (
        total +
        ex.sets.reduce((sSum, s) => {
          if (!s.done) return sSum;
          // Bodyweight exercises count ~20kg effective load for tracking engagement
          const effectiveKg = s.weightKg > 0 ? s.weightKg : 15;
          return sSum + effectiveKg * s.reps;
        }, 0)
      );
    }, 0);
  }, [loggedExercises]);

  const updateSetField = (exIdx: number, setIdx: number, field: 'weightKg' | 'reps' | 'done', value: number | boolean) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const spec = template.exercises.find((e) => e.id === ex.exerciseId);
        const sets = ex.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s));
        const allDoneTopReps =
          spec && sets.every((s) => s.done && s.reps >= spec.repsMax);
        return { ...ex, sets, readyToProgress: Boolean(allDoneTopReps) };
      })
    );
    if (field === 'done' && value === true) {
      const target = smartTargets[exIdx];
      setRestSecondsLeft(target?.prescribedRestSec ?? 90);
    }
  };

  const handleSaveWorkout = () => {
    const cleanedExercises = loggedExercises.map((ex) => {
      // If user hits Save quickly without checking individual sets, treat filled sets as done
      const anyChecked = ex.sets.some((s) => s.done);
      return anyChecked
        ? ex
        : { ...ex, sets: ex.sets.map((s) => ({ ...s, done: true })) };
    });

    const finalVolume = template.isCardio
      ? 0
      : cleanedExercises.reduce(
          (sum, ex) =>
            sum + ex.sets.reduce((ss, s) => ss + (s.done ? (s.weightKg > 0 ? s.weightKg : 15) * s.reps : 0), 0),
          0
        );

    const computedDuration =
      liveElapsedSec >= 60 ? Math.max(1, Math.round(liveElapsedSec / 60)) : durationMin;

    addWorkout({
      date: todayISO,
      templateId: template.id,
      title: template.title,
      durationMin: computedDuration,
      totalVolumeKg: Math.round(finalVolume),
      treadmillKm: template.isCardio ? treadmillKm : 0,
      treadmillIncline: template.id === 'treadmill' ? treadmillIncline : 0,
      kneePainFree,
      exercises: cleanedExercises,
      notes,
    });
    stopLiveWorkout();
    playGentleChime('complete');
    setNotes('');
    setTab('history');
  };

  const handleFinishBackRoutine = () => {
    if (!todayLog.habits.back_routine) {
      toggleHabit('back_routine', todayISO);
    }
    const allChecked: Record<string, boolean> = {};
    BACK_ROUTINE_EXERCISES.forEach((b) => {
      allChecked[b.id] = true;
    });
    setBackChecked(allChecked);
  };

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

  return (
    <div className="space-y-3">
      {/* Clean 5-Tab Bar (Ghid accessible from Plan/Azi) */}
      <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {[
          { id: 'workout', label: 'Azi' },
          { id: 'plan', label: 'Plan' },
          { id: 'back', label: 'Spate' },
          { id: 'skills', label: 'PR' },
          { id: 'history', label: 'Istoric' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-1.5 py-2 text-[11px] font-bold transition ${
              tab === t.id ? 'bg-[#2C241E] text-[#F6ECE0]' : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* NEW v6.0 — 1-YEAR PERIODIZED PLAN & FULL CUSTOMIZER */}
      {tab === 'plan' && <FitnessPlanEditor />}

      {/* NEW v3.0 SKILL TREE, EXERCISE PROGRESSION & PR TAB */}
      {tab === 'skills' && (
        <div className="space-y-3">
          {/* Return to Tennis & Key Physical Stats */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-bold text-[#2C241E]">
                <ShieldCheck className="h-4 w-4 text-[#355E43]" /> Revenire la Tenis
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
              <span><strong>{city.stats.backRoutineDays}z</strong> spate</span>
              <span><strong>{city.stats.totalKmWalked} km</strong> mers</span>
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
                  Tras/Împins: {analytics.pullToPushRatio}× {analytics.pullToPushRatio >= 1.1 ? '✓ Postură' : '(țintă >1.1×)'}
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
                  <div className="mt-0.5 text-[10px] text-[#6B5B4D]">{br.subtitle}</div>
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

          {/* Individual Exercise Progression Chart (Weight & Est. 1RM) */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#2C241E]">Evoluție per Exercițiu (kg & 1RM estimat)</div>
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
                  <div className="mt-3 rounded-xl border border-dashed border-[#D4C4A6] bg-[#F5EFE2] p-4 text-center text-xs text-[#6B5B4D]">
                    Nicio sesiune înregistrată încă pentru acest exercițiu. Loghează 2+ antrenamente ca să vezi curba de
                    progresie a greutății și a 1RM-ului estimat!
                  </div>
                );
              }
              return (
                <div className="mt-3 space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                    <div className="rounded-xl bg-[#EFE7D6] p-2">
                      <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">PR Greutate</div>
                      <div className="font-display font-bold text-[#8E3F24] tabular-nums">
                        {exPr.maxWeightKg} kg × {exPr.bestReps}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#EFE7D6] p-2">
                      <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">1RM Estimat</div>
                      <div className="font-display font-bold text-[#355E43] tabular-nums">{exPr.bestEst1Rm} kg</div>
                    </div>
                    <div className="rounded-xl bg-[#EFE7D6] p-2">
                      <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Sesiuni</div>
                      <div className="font-display font-bold text-[#2C241E] tabular-nums">{exPr.sessionsCount}</div>
                    </div>
                  </div>

                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={exPr.history}>
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                        <YAxis tick={{ fontSize: 10, fill: '#6B5B4D' }} width={32} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#2C241E',
                            border: 'none',
                            borderRadius: '10px',
                            color: '#F6F1E5',
                            fontSize: '11px',
                          }}
                        />
                        <Line type="monotone" dataKey="maxWeightKg" name="Greutate (kg)" stroke="#A6543A" strokeWidth={2.5} dot={{ r: 3.5 }} />
                        <Line type="monotone" dataKey="est1Rm" name="1RM est. (kg)" stroke="#355E43" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Muscle Group Volume Distribution */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <h4 className="mb-2 text-xs font-bold text-[#2C241E]">Distribuție Volum pe Grupe Musculare</h4>
            <div className="space-y-2">
              {analytics.muscleDistribution.map((m) => (
                <div key={m.group}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#3C3026]">{m.group}</span>
                    <span className="font-bold text-[#6B5B4D] tabular-nums">
                      {m.volumeKg.toLocaleString('ro-RO')} kg ({m.percent}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E5DAC5]">
                    <div
                      style={{ width: `${Math.max(2, m.percent)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#A6543A] to-[#C99644]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* All PR Badges Table */}
          {analytics.exercisePrs.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="flex items-center gap-1.5 px-1 font-display text-xs font-bold uppercase text-[#5C4E42]">
                <Trophy className="h-3.5 w-3.5 text-[#B57F2E]" /> Recorduri Personale (PR Badges)
              </h4>
              {analytics.exercisePrs.map((pr) => (
                <button
                  key={pr.exerciseId}
                  type="button"
                  onClick={() => setSelectedExChartId(pr.exerciseId)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2 text-left text-xs hover:border-[#B57F2E]"
                >
                  <div>
                    <div className="font-bold text-[#2C241E]">{pr.name}</div>
                    <div className="text-[10px] text-[#6B5B4D]">
                      {pr.group} · {pr.bestDate}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="rounded-full bg-[#F7E6C2] px-2 py-0.5 text-[11px] font-extrabold text-[#7D5118]">
                      PR {pr.maxWeightKg}kg × {pr.bestReps}
                    </span>
                    {pr.bestEst1Rm > 0 && (
                      <div className="mt-0.5 text-[10px] text-[#355E43]">1RM ~{pr.bestEst1Rm} kg</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'workout' && (
        <div className="space-y-2.5">
          {/* SLEEK COMPACT COACH + LIVE STOPWATCH CARD */}
          <div className="rounded-2xl border border-[#C8AE82]/70 bg-gradient-to-r from-[#2B2017] to-[#231B14] p-3 text-[#F6ECE0] shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#F0C97A]">
                <Sparkles className="h-3.5 w-3.5" /> Săpt. {coach.weekNumber}/52 · {coach.phase.shortTitle}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTab('guide')}
                  className="rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#E7DAC6] hover:bg-white/20"
                >
                  Ghid
                </button>
                <button
                  type="button"
                  onClick={() => setTab('plan')}
                  className="rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#F5D692] hover:bg-white/20"
                >
                  Plan
                </button>
              </div>
            </div>

            {/* Live Workout Stopwatch Control */}
            <div className="mt-2.5">
              {liveStartedAt ? (
                <div className="flex w-full items-center justify-between gap-2 rounded-xl bg-black/30 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#7AD198]" />
                    <span className="text-[11px] font-semibold text-[#D6C6B0]">Live:</span>
                    <span className="font-display text-base font-bold text-[#F5D692] tabular-nums">
                      {Math.floor(liveElapsedSec / 60)}:{String(liveElapsedSec % 60).padStart(2, '0')}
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
                <button
                  type="button"
                  onClick={() => {
                    if (coach.todayScheduled !== 'rest') {
                      setSelectedTemplateId(coach.todayScheduled);
                    }
                    startLiveWorkout();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D8A754] py-2 text-xs font-extrabold text-[#1E150D] shadow transition hover:bg-[#E4B86A] active:scale-[0.99]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Pornește ({coach.todayTemplate ? coach.todayTemplate.title.split('—')[0].trim() : 'Plimbare'})
                </button>
              )}
            </div>
          </div>

          {/* Workout Template Selector (reads from editable plan!) */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {planTemplates.map((tpl) => {
              const isPrescribedToday = coach.todayScheduled === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`shrink-0 rounded-xl border px-3 py-2 text-left transition ${
                    selectedTemplateId === tpl.id
                      ? 'border-[#A6543A] bg-[#A6543A] text-[#FFF8EF]'
                      : 'border-[#D8CAB0] bg-[#FAF6EC] text-[#3C3026] hover:border-[#A6543A]/60'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase opacity-80">
                    <span>{tpl.dayLabel}</span>
                    {isPrescribedToday && <span className="rounded bg-black/20 px-1 text-[8px]">AZI</span>}
                  </div>
                  <div className="text-xs font-bold">{tpl.title.split('—')[0].trim()}</div>
                </button>
              );
            })}
          </div>

          {/* Active Workout Card Header + Rest Timer */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-bold text-[#2C241E]">{template.title}</h4>
                <p className="mt-0.5 text-xs text-[#6B5B4D]">{template.focus}</p>
              </div>
              {/* Rest Timer Pill */}
              <div className="flex items-center gap-1.5">
                {restSecondsLeft > 0 ? (
                  <button
                    type="button"
                    onClick={() => setRestSecondsLeft(0)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#A6543A] px-3 py-1.5 text-xs font-bold text-white tabular-nums"
                  >
                    <Timer className="h-3.5 w-3.5 animate-pulse" />
                    Pauză: {Math.floor(restSecondsLeft / 60)}:{String(restSecondsLeft % 60).padStart(2, '0')}
                    <RotateCcw className="h-3 w-3 opacity-80" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    {[60, 90, 120].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setRestSecondsLeft(sec)}
                        className="rounded-lg border border-[#D4C4A6] bg-[#EFE7D6] px-2 py-1 text-[11px] font-semibold text-[#524438] hover:bg-[#E2D4BA]"
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cardio vs Strength Logger */}
            {template.isCardio ? (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <label className="block">
                  <span className="text-[11px] font-semibold text-[#5C4E42]">Durată (min)</span>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold text-[#5C4E42]">Distanță (km)</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={treadmillKm}
                    onChange={(e) => setTreadmillKm(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                  />
                </label>
                {template.id === 'treadmill' && (
                  <label className="col-span-2 block sm:col-span-1">
                    <span className="text-[11px] font-semibold text-[#5C4E42]">Înclinație (%)</span>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={15}
                      value={treadmillIncline}
                      onChange={(e) => setTreadmillIncline(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {loggedExercises.map((ex, exIdx) => {
                  const spec = template.exercises[exIdx];
                  const targetMeta = smartTargets[exIdx];
                  const isExpanded = expandedExId === ex.exerciseId;
                  return (
                    <div
                      key={ex.exerciseId}
                      className="rounded-xl border border-[#DED2BC] bg-[#F5EFE2] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-[#2C241E]">{ex.name}</span>
                            {targetMeta?.coachBadge ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-white">
                                <TrendingUp className="h-3 w-3" /> {targetMeta.coachBadge}
                              </span>
                            ) : (
                              ex.readyToProgress && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-white">
                                  <TrendingUp className="h-3 w-3" /> +1–2 kg recomandat
                                </span>
                              )
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#6B5B4D]">
                            Țintă: <strong>{ex.targetSets} × {ex.targetReps}</strong> · {spec?.equipment}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedExId(isExpanded ? null : ex.exerciseId)}
                          className="flex shrink-0 items-center gap-1 rounded-lg bg-[#E6DAC4] px-2 py-1 text-[11px] font-semibold text-[#4A3D32]"
                        >
                          <Info className="h-3.5 w-3.5" />
                          {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </div>

                      {isExpanded && spec && (
                        <div className="mt-2 rounded-lg border border-[#D4C4A6] bg-[#FAF6EC] p-2.5 text-xs leading-relaxed text-[#4E4136]">
                          <div className="font-bold text-[#9A4C32]">Notă genunchi/spate: {spec.safetyNote}</div>
                          <p className="mt-1">{spec.stepByStep}</p>
                        </div>
                      )}

                      {/* Set Rows */}
                      <div className="mt-2.5 space-y-1.5">
                        {ex.sets.map((s, setIdx) => (
                          <div
                            key={s.setNumber}
                            className={`grid grid-cols-[44px_1fr_1fr_42px] items-center gap-2 rounded-lg px-2 py-1.5 ${
                              s.done ? 'bg-[#DCE8D8]' : 'bg-white/75'
                            }`}
                          >
                            <span className="text-xs font-bold text-[#6B5B4D]">S{s.setNumber}</span>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                value={s.weightKg}
                                onChange={(e) => updateSetField(exIdx, setIdx, 'weightKg', Number(e.target.value) || 0)}
                                className="w-full rounded-md border border-[#D4C4A6] bg-white px-2 py-1 text-xs font-bold text-[#2C241E] tabular-nums"
                                aria-label="Greutate kg"
                              />
                              <span className="text-[10px] text-[#6B5B4D]">kg</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                value={s.reps}
                                onChange={(e) => updateSetField(exIdx, setIdx, 'reps', Number(e.target.value) || 0)}
                                className="w-full rounded-md border border-[#D4C4A6] bg-white px-2 py-1 text-xs font-bold text-[#2C241E] tabular-nums"
                                aria-label="Repetări"
                              />
                              <span className="text-[10px] text-[#6B5B4D]">rep</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => updateSetField(exIdx, setIdx, 'done', !s.done)}
                              className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                                s.done
                                  ? 'border-[#355E43] bg-[#355E43] text-white'
                                  : 'border-[#C4B497] bg-white text-[#7A6B5C]'
                              }`}
                              aria-label="Bifează seria"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Knee Check, Notes & Save CTA */}
            <div className="mt-3.5 space-y-2.5 border-t border-[#E2D6C0] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#2C241E]">
                  <input
                    type="checkbox"
                    checked={kneePainFree}
                    onChange={(e) => setKneePainFree(e.target.checked)}
                    className="h-4 w-4 accent-[#355E43]"
                  />
                  Zero durere în rotule / genunchi stabili
                </label>
                {!template.isCardio && (
                  <span className="text-xs font-bold text-[#8A5434] tabular-nums">
                    Volum bifat: {liveVolumeKg.toLocaleString('ro-RO')} kg
                  </span>
                )}
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notiță opțională (ex. formă curată, crescut greutatea la ramat)..."
                className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
              />

              <button
                type="button"
                onClick={handleSaveWorkout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A6543A] px-4 py-3 text-sm font-bold text-[#FFF9F0] shadow-md transition hover:bg-[#8E452E] active:scale-[0.99]"
              >
                <Dumbbell className="h-4 w-4" />
                Salvează Antrenamentul (+35 Piatră)
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'back' && (
        <div className="space-y-3">
          {/* Interactive Step-by-Step Guided 10-Minute Back Routine Player */}
          <LiveBackRoutineCoach
            alreadyDoneToday={Boolean(todayLog.habits.back_routine)}
            onComplete={handleFinishBackRoutine}
          />

          <div className="rounded-2xl border border-[#355E43]/40 bg-[#E8EFE5] p-3.5 text-xs text-[#264230]">
            <strong>Rutina zilnică de 10 minute pentru spate & postură (Capitolul 5):</strong> Se face în fiecare
            dimineață imediat după 500 ml apă — deblochează coloana și elimină durerile de spate.
          </div>

          {BACK_ROUTINE_EXERCISES.map((ex) => {
            const done = Boolean(backChecked[ex.id]);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setBackChecked((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  done ? 'border-[#355E43] bg-[#E3ECDF]' : 'border-[#D8CAB0] bg-[#FAF6EC]'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    done ? 'bg-[#355E43] text-white' : 'bg-[#E5D9C2] text-[#4E4136]'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : ex.order}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#2C241E]">{ex.name}</span>
                    <span className="rounded-full bg-[#EFE7D6] px-2 py-0.5 text-[11px] font-bold text-[#6E563B]">
                      {ex.reps}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C4E42]">{ex.cue}</p>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleFinishBackRoutine}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-sm transition ${
              todayLog.habits.back_routine
                ? 'bg-[#355E43] text-white'
                : 'bg-[#2C241E] text-[#F6ECE0] hover:bg-[#3F342C]'
            }`}
          >
            <Play className="h-4 w-4" />
            {todayLog.habits.back_routine
              ? 'Rutina de spate bifată azi ✓'
              : 'Finalizează Rutina de 10 min (+14 Piatră)'}
          </button>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3.5">
          {volumeChartData.length >= 2 && (
            <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
                <Activity className="h-4 w-4 text-[#A6543A]" /> Evoluție Volum Ridicat (kg / sesiune)
              </div>
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeChartData}>
                    <defs>
                      <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#A6543A" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#A6543A" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#6B5B4D' }} width={40} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#2C241E',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#F6F1E5',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="vol" stroke="#A6543A" strokeWidth={2} fill="url(#volGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {state.workouts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBEA3] bg-[#FAF6EC] p-6 text-center text-xs text-[#6B5B4D]">
              Nu ai încă antrenamente înregistrate. Pornește primul antrenament Upper A / Lower A / Bandă și
              ridică Cazarma din Valea Cetății!
            </div>
          ) : (
            <div className="space-y-2">
              {state.workouts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#2C241E]">
                      <span>{w.title}</span>
                      {w.prBrokenNames && w.prBrokenNames.length > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D8A754] px-2 py-0.5 text-[10px] font-extrabold text-[#1E150D]">
                          <Trophy className="h-3 w-3" /> PR!
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#6B5B4D] tabular-nums">
                      <span>{w.date}</span>
                      <span>· {w.durationMin} min</span>
                      {w.totalVolumeKg > 0 && <span>· {w.totalVolumeKg.toLocaleString('ro-RO')} kg</span>}
                      {w.treadmillKm ? <span>· {w.treadmillKm} km</span> : null}
                      {w.kneePainFree && <span className="font-semibold text-[#355E43]">· Genunchi OK</span>}
                    </div>
                    {w.notes && <p className="mt-1 text-xs italic text-[#5C4E42]">„{w.notes}”</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteWorkout(w.id)}
                    className="rounded-lg p-1.5 text-[#9C7D6B] hover:bg-[#EFE2D8] hover:text-[#9A3A29]"
                    aria-label="Șterge antrenament"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'guide' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#C69A52]/50 bg-[#F7EDD8] p-3 text-xs leading-relaxed text-[#4C3A21]">
            <Award className="mr-1.5 inline h-4 w-4 text-[#A97A38]" />
            <strong>Regula de progresie (Cap. 4.4):</strong> Când atingi limita superioară a repetărilor la toate
            seriile cu formă curată (ex. 3×10), data viitoare crești cu <strong>1–2 kg</strong>. Pauză: 90–120s la
            exercițiile mari, 60s la izolare.
          </div>
          {WORKOUT_TEMPLATES.filter((t) => !t.isCardio).map((tpl) => (
            <div key={tpl.id} className="space-y-1.5">
              <h5 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                {tpl.dayLabel} — {tpl.title}
              </h5>
              {tpl.exercises.map((ex) => (
                <div key={ex.id} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2C241E]">{ex.name}</span>
                    <span className="text-[11px] font-bold text-[#8A5434]">
                      {ex.sets} × {ex.repsLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-[#355E43]">{ex.safetyNote}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C4E42]">{ex.stepByStep}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
