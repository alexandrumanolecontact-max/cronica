import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Info,
  Lock,
  Shield,
  ShieldCheck,
  Timer,
  Trophy,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  computeGreenLightStatus,
  getRecentStabilityStreak,
  getTennisKneePhaseConfig,
  GREEN_LIGHT_CRITERIA,
  hasThreeConsecutiveStableSessions,
  ON_COURT_RAMPUP_STAGES,
  resolveTennisKneeState,
  TENNIS_KNEE_PHASES,
  type ManualGreenLightKey,
  type TennisKneePhaseNumber,
} from '../../data/tennisKneePlan';
import { playGentleChime } from '../../lib/chime';
import type { ExerciseVisualGuide } from '../../data/exerciseGuides';
import { ExerciseGuideThumbButton } from './ExerciseGuideModal';

interface TennisKneeViewProps {
  onOpenVisualGuide?: (guide: ExerciseVisualGuide, title?: string) => void;
}

export const TennisKneeView: React.FC<TennisKneeViewProps> = ({ onOpenVisualGuide }) => {
  const { state, todayISO, logTennisKneeDrill, updateTennisKneeState } = useCronica();

  const tk = useMemo(
    () => resolveTennisKneeState(state.profile.tennisKneeState),
    [state.profile.tennisKneeState]
  );

  const greenLight = useMemo(() => computeGreenLightStatus(tk, state.workouts), [tk, state.workouts]);
  const impactGateUnlocked = useMemo(() => hasThreeConsecutiveStableSessions(tk), [tk]);
  const stabilityStreak = useMemo(() => getRecentStabilityStreak(tk), [tk]);

  const [viewingPhase, setViewingPhase] = useState<TennisKneePhaseNumber>(tk.currentPhase);
  const [checkedDrills, setCheckedDrills] = useState<Record<string, boolean>>({});
  const [expandedCueId, setExpandedCueId] = useState<string | null>(null);
  const [sensationStable, setSensationStable] = useState<boolean>(true);
  const [gateNotice, setGateNotice] = useState<string | null>(null);

  // Built-in hold timer (40s / 30s / 20s / 120s)
  const [timerLabel, setTimerLabel] = useState<string | null>(null);
  const [timerSec, setTimerSec] = useState<number>(0);

  useEffect(() => {
    setViewingPhase(tk.currentPhase);
  }, [tk.currentPhase]);

  useEffect(() => {
    if (timerSec <= 0) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          playGentleChime('step');
          setTimerLabel(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerSec]);

  const phaseCfg = useMemo(() => getTennisKneePhaseConfig(viewingPhase), [viewingPhase]);
  const todayEntry = useMemo(
    () => [...tk.recentStabilityLog].reverse().find((e) => e.date === todayISO) || null,
    [tk.recentStabilityLog, todayISO]
  );
  const doneToday = Boolean(todayEntry);

  const handleSelectPhase = (target: TennisKneePhaseNumber) => {
    setViewingPhase(target);
    setCheckedDrills({});
    if (target >= 3 && !impactGateUnlocked) {
      setGateNotice(
        `Previzualizare Faza ${target}: avansarea activă la impact (Faza 3+) se deblochează după 3 sesiuni consecutive „100% stabil” (acum ${Math.min(3, stabilityStreak)}/3).`
      );
      return;
    }
    setGateNotice(null);
    updateTennisKneeState({ currentPhase: target });
  };

  const handleSaveDrillSession = () => {
    logTennisKneeDrill(sensationStable, todayISO);
    playGentleChime('complete');
    // Keep all drills visually checked for today so user clearly sees today is DONE!
    const allChecked: Record<string, boolean> = {};
    phaseCfg.drills.forEach((d) => {
      allChecked[d.id] = true;
    });
    setCheckedDrills(allChecked);
  };

  const toggleManualTest = (key: ManualGreenLightKey) => {
    updateTennisKneeState({
      greenLightTests: {
        ...tk.greenLightTests,
        [key]: !tk.greenLightTests[key],
      },
    });
  };

  return (
    <div className="space-y-3">
      {/* CLEAR DONE-FOR-TODAY BANNER (persists across reloads!) */}
      {doneToday && todayEntry && (
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#355E43]/55 bg-[#E0EFE3] p-3 text-xs text-[#1B4229]">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#355E43] text-white shadow-xs">
            <Check className="h-4 w-4 stroke-[3]" />
          </div>
          <div>
            <div className="font-display text-sm font-bold">Protecția Rotulei pe azi este GATA ✓</div>
            <div className="text-[10.5px] font-medium text-[#2E583D]">
              {todayEntry.stable
                ? 'Genunchi 100% stabil azi — poți sta liniștit până la următoarea sesiune!'
                : 'Înregistrat cu ușor disconfort — faza rămâne protejată până la refacere.'}
            </div>
          </div>
        </div>
      )}

      {/* HERO READINESS & GREEN LIGHT STATUS CARD */}
      <div
        className={`rounded-2xl border-2 p-3.5 shadow-sm ${
          greenLight.isGreenLight
            ? 'border-[#355E43] bg-gradient-to-br from-[#1F3A29] to-[#172B1E] text-[#F6ECE0]'
            : 'border-[#C8AE82]/75 bg-gradient-to-br from-[#2B2017] to-[#201812] text-[#F6ECE0]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F0C97A]">
            <Shield className="h-3.5 w-3.5" /> Protocol Rotulă · Revenire la Tenis
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
              greenLight.isGreenLight
                ? 'bg-[#63B882] text-[#122619]'
                : 'bg-[#D8A754] text-[#1E150D]'
            }`}
          >
            {greenLight.isGreenLight ? <Trophy className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
            {greenLight.badgeText}
          </span>
        </div>

        {/* 3 Compact Metrics */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center tabular-nums">
          <div className="rounded-xl bg-white/8 px-2 py-1.5">
            <div className="text-[9px] uppercase text-[#CBBBA4]">Sesiuni Rotulă</div>
            <div className="font-display text-sm font-bold text-[#FFF5E2]">{tk.completedDrillsCount}</div>
          </div>
          <div className="rounded-xl bg-white/8 px-2 py-1.5">
            <div className="text-[9px] uppercase text-[#CBBBA4]">Lower Pain-Free</div>
            <div className="font-display text-sm font-bold text-[#8CE0B3]">
              {greenLight.lowerPainFreeCount} / 25
            </div>
          </div>
          <div className="rounded-xl bg-white/8 px-2 py-1.5">
            <div className="text-[9px] uppercase text-[#CBBBA4]">Stabil (ult. 3)</div>
            <div className="mt-0.5 flex items-center justify-center gap-1">
              {[0, 1, 2].map((i) => {
                const entry = tk.recentStabilityLog.slice(-3)[i];
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full ${
                      !entry
                        ? 'bg-white/20'
                        : entry.stable
                          ? 'bg-[#7AD198]'
                          : 'bg-[#E07A5F]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4-PHASE SELECTOR WITH SAFETY GATE ON PHASE 3+ */}
      <div className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="grid grid-cols-4 gap-1">
          {TENNIS_KNEE_PHASES.map((p) => {
            const locked = Boolean(p.requiresStabilityGate && !impactGateUnlocked);
            const isViewing = viewingPhase === p.phase;
            const isActive = tk.currentPhase === p.phase;
            return (
              <button
                key={p.phase}
                type="button"
                onClick={() => handleSelectPhase(p.phase)}
                className={`rounded-xl border px-1 py-1.5 text-center transition ${
                  isViewing
                    ? 'border-[#2C241E] bg-[#2C241E] text-[#F5D692]'
                    : 'border-[#E2D6C0] bg-[#EFE7D6] text-[#4E4136] hover:bg-[#E4D6BC]'
                }`}
              >
                <div className="flex items-center justify-center gap-0.5 text-[10px] font-extrabold">
                  <span>Faza {p.phase}</span>
                  {locked && <Lock className="h-2.5 w-2.5 opacity-80" />}
                  {isActive && !locked && <span>•</span>}
                </div>
                <div className="truncate text-[8.5px] opacity-85">{p.shortTitle}</div>
              </button>
            );
          })}
        </div>

        <div className="text-[11px] text-[#5C4E42]">
          <strong className="text-[#2C241E]">
            {phaseCfg.title} ({phaseCfg.weeksLabel}):
          </strong>{' '}
          {phaseCfg.summary}
        </div>

        {gateNotice && (
          <div className="flex items-start gap-1.5 rounded-xl border border-[#C68934]/50 bg-[#FBF1DA] px-2.5 py-2 text-[10.5px] font-semibold text-[#6F4812]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{gateNotice}</span>
          </div>
        )}
      </div>

      {/* ACTIVE HOLD TIMER (if started on Wall Sit / Balance / Shadow Tennis) */}
      {timerSec > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#355E43]/40 bg-[#E4F0E6] px-3 py-2 text-xs text-[#1E462D]">
          <div className="flex min-w-0 items-center gap-2">
            <Timer className="h-4 w-4 shrink-0 animate-pulse text-[#355E43]" />
            <span className="truncate font-bold">{timerLabel}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="font-display text-sm font-bold tabular-nums">
              {Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => {
                setTimerSec(0);
                setTimerLabel(null);
              }}
              className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-[#355E43]"
            >
              Stop
            </button>
          </div>
        </div>
      )}

      {/* 4 DRILLS OF SELECTED PHASE + SENSATION SELECTOR */}
      <div className="space-y-1.5">
        {phaseCfg.drills.map((drill) => {
          const done = Boolean(checkedDrills[drill.id] || (doneToday && viewingPhase === tk.currentPhase));
          const isOpen = expandedCueId === drill.id;
          return (
            <div
              key={drill.id}
              className={`rounded-xl border transition ${
                done ? 'border-[#355E43]/40 bg-[#E3ECDF]' : 'border-[#D8CAB0] bg-[#FAF6EC]'
              }`}
            >
              <div className="flex items-center gap-2 px-2.5 py-2">
                {onOpenVisualGuide && (
                  <ExerciseGuideThumbButton
                    exerciseId={drill.id}
                    exerciseName={drill.name}
                    onOpen={onOpenVisualGuide}
                    size="sm"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setCheckedDrills((prev) => ({ ...prev, [drill.id]: !prev[drill.id] }))}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <div
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      done ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                    }`}
                  >
                    {done && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-bold leading-snug ${
                        done ? 'text-[#264631] line-through opacity-80' : 'text-[#2C241E]'
                      }`}
                    >
                      {drill.order}. {drill.name}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#5C4E42] tabular-nums">{drill.prescription}</div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  {drill.timerSec && (
                    <button
                      type="button"
                      onClick={() => {
                        setTimerLabel(drill.name);
                        setTimerSec(drill.timerSec || 30);
                        playGentleChime('step');
                      }}
                      className="rounded-lg bg-[#EFE7D6] p-1.5 text-[#355E43] hover:bg-[#DFD2BA]"
                      title={`Cronometru ${drill.timerSec}s`}
                    >
                      <Timer className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedCueId(isOpen ? null : drill.id)}
                    className="rounded-lg bg-[#EFE7D6] p-1.5 text-[#5C4E42] hover:bg-[#DFD2BA]"
                    aria-label="Detalii exercițiu"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {isOpen && (
                <div className="border-t border-[#E6DAC4] bg-white/75 px-3 py-2 text-[11px] leading-relaxed text-[#4E4136]">
                  {drill.cue}
                </div>
              )}
            </div>
          );
        })}

        {/* Knee Sensation Selector & Save Drill Session */}
        <div className="space-y-2 rounded-2xl border border-[#C8AE82] bg-[#EFE7D6] p-3">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#5C4E42]">
            Senzație genunchi la finalul blocului
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSensationStable(true)}
              className={`rounded-xl border px-2 py-2 font-bold transition ${
                sensationStable
                  ? 'border-[#355E43] bg-[#355E43] text-white'
                  : 'border-[#D4C4A6] bg-[#FAF6EC] text-[#4E4136]'
              }`}
            >
              100% stabil ✓
            </button>
            <button
              type="button"
              onClick={() => setSensationStable(false)}
              className={`rounded-xl border px-2 py-2 font-bold transition ${
                !sensationStable
                  ? 'border-[#B65F36] bg-[#B65F36] text-white'
                  : 'border-[#D4C4A6] bg-[#FAF6EC] text-[#4E4136]'
              }`}
            >
              Ușor disconfort
            </button>
          </div>
          <button
            type="button"
            onClick={handleSaveDrillSession}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold shadow transition ${
              doneToday
                ? 'border border-[#355E43]/45 bg-[#DFEFE2] text-[#1F4A2F] hover:bg-[#D2E8D6]'
                : 'bg-[#2C241E] text-[#F5D692] hover:bg-[#3E3228]'
            }`}
          >
            <Check className="h-4 w-4 stroke-[3]" />
            {doneToday
              ? `✓ Salvat pe azi (Faza ${tk.currentPhase}) — adaugă un bloc extra`
              : `Salvează Bloc Rotulă — Faza ${tk.currentPhase}`}
          </button>
        </div>
      </div>

      {/* PHASE 4 ON-COURT PROGRESSIVE RAMP-UP CHECKLIST */}
      <div className="space-y-1.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="flex items-center justify-between text-xs font-bold text-[#2C241E]">
          <span className="flex items-center gap-1.5">
            <Award className="h-4 w-4 text-[#B57F2E]" /> Ramp-Up Progresiv pe Teren (Faza 4)
          </span>
          <span className="text-[10px] text-[#6B5B4D] tabular-nums">
            {Object.values(tk.onCourtStage).filter(Boolean).length}/3
          </span>
        </div>
        <div className="space-y-1">
          {ON_COURT_RAMPUP_STAGES.map((stage) => {
            const checked = tk.onCourtStage[stage.key];
            return (
              <button
                key={stage.key}
                type="button"
                onClick={() =>
                  updateTennisKneeState({
                    onCourtStage: { ...tk.onCourtStage, [stage.key]: !checked },
                  })
                }
                className={`flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                  checked ? 'border-[#355E43]/40 bg-[#E3ECDF]' : 'border-[#E2D6C0] bg-white'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    checked ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A]'
                  }`}
                >
                  {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[#2C241E]">
                    <span className="mr-1 rounded bg-[#EFE7D6] px-1.5 py-0.5 text-[9.5px] text-[#5C4E42]">
                      {stage.weeks}
                    </span>
                    {stage.title}
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-[#5C4E42]">{stage.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 OBJECTIVE "LUMINĂ VERDE" RETURN-TO-TENNIS READINESS TESTS */}
      <div className="space-y-2 rounded-2xl border-2 border-[#C8AE82] bg-[#EFE7D6] p-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#2C241E]">
            <CheckCircle2 className="h-4 w-4 text-[#355E43]" /> Cele 5 Teste „Lumină Verde”
          </h4>
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
              greenLight.isGreenLight ? 'bg-[#355E43] text-white' : 'bg-[#FAF6EC] text-[#5C4E42]'
            }`}
          >
            {greenLight.passedCount} / 5
          </span>
        </div>

        <div className="space-y-1.5">
          {GREEN_LIGHT_CRITERIA.map((crit) => {
            const isAuto = Boolean(crit.autoCalculated);
            const passed = isAuto
              ? greenLight.lowerPainFreePassed
              : tk.greenLightTests[crit.id as ManualGreenLightKey];

            return (
              <div
                key={crit.id}
                className={`flex w-full items-start gap-2 rounded-xl border px-2 py-2 text-xs transition ${
                  passed
                    ? 'border-[#355E43]/45 bg-[#DFEFE2]'
                    : 'border-[#D8CAB0] bg-[#FAF6EC] hover:border-[#B69868]'
                }`}
              >
                {onOpenVisualGuide && !isAuto && (
                  <ExerciseGuideThumbButton
                    exerciseId={crit.id}
                    exerciseName={crit.title}
                    onOpen={onOpenVisualGuide}
                    size="sm"
                  />
                )}
                <button
                  type="button"
                  disabled={isAuto}
                  onClick={() => !isAuto && toggleManualTest(crit.id as ManualGreenLightKey)}
                  className={`flex min-w-0 flex-1 items-start gap-2 text-left ${isAuto ? 'cursor-default' : ''}`}
                >
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      passed ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                    }`}
                  >
                    {passed && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-bold leading-snug ${passed ? 'text-[#1F4A2F]' : 'text-[#2C241E]'}`}>
                        {crit.order}. {crit.title}
                      </span>
                      {isAuto && (
                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#355E43] tabular-nums">
                          {greenLight.lowerPainFreeCount}/25
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-[#5C4E42]">{crit.detail}</p>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
