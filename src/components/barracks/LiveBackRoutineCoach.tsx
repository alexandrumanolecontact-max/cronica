import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, SkipForward, Sparkles } from 'lucide-react';
import { BACK_ROUTINE_EXERCISES } from '../../data/biblia2027';
import { playGentleChime } from '../../lib/chime';

interface LiveBackRoutineCoachProps {
  alreadyDoneToday: boolean;
  onComplete: () => void;
}

const STEP_DURATIONS_SEC = [90, 120, 90, 150, 120]; // Total = 570s (~9.5-10 min!)

/**
 * Interactive Guided 10-Minute Back & Posture Routine Player:
 * Walks the user step-by-step through Cat-Cow → Open Books → Glute Bridge → Bird-Dog → Wall Angels
 * with live countdown, posture cues, gentle chime, and automatic habit completion.
 */
export const LiveBackRoutineCoach: React.FC<LiveBackRoutineCoachProps> = ({
  alreadyDoneToday,
  onComplete,
}) => {
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(STEP_DURATIONS_SEC[0]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!active || paused || finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        // Advance to next exercise!
        if (stepIdx < BACK_ROUTINE_EXERCISES.length - 1) {
          playGentleChime('step');
          const nextIdx = stepIdx + 1;
          setStepIdx(nextIdx);
          return STEP_DURATIONS_SEC[nextIdx] || 90;
        }
        // Finished entire 10-minute routine!
        playGentleChime('complete');
        setFinished(true);
        setActive(false);
        onComplete();
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [active, paused, finished, stepIdx, onComplete]);

  const startGuide = () => {
    setStepIdx(0);
    setSecondsLeft(STEP_DURATIONS_SEC[0]);
    setPaused(false);
    setFinished(false);
    setActive(true);
    playGentleChime('step');
  };

  const skipStep = () => {
    if (stepIdx < BACK_ROUTINE_EXERCISES.length - 1) {
      const next = stepIdx + 1;
      setStepIdx(next);
      setSecondsLeft(STEP_DURATIONS_SEC[next] || 90);
      playGentleChime('step');
    } else {
      playGentleChime('complete');
      setFinished(true);
      setActive(false);
      onComplete();
    }
  };

  const currentEx = BACK_ROUTINE_EXERCISES[stepIdx];
  const stepTotal = STEP_DURATIONS_SEC[stepIdx] || 90;
  const pct = Math.round(((stepTotal - secondsLeft) / stepTotal) * 100);
  const mm = Math.floor(secondsLeft / 60);
  const ss = String(secondsLeft % 60).padStart(2, '0');

  if (!active && !finished) {
    return (
      <div className="rounded-2xl border-2 border-[#355E43]/45 bg-gradient-to-br from-[#23372A] to-[#1D2C22] p-4 text-[#F6ECE0] shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9BE0B3]">
              <Sparkles className="h-3.5 w-3.5" /> Ghid Live Pas cu Pas (10 Minute)
            </div>
            <h4 className="mt-0.5 font-display text-sm font-bold text-[#FFF8EA]">
              Antrenorul de Spate & Postură
            </h4>
            <p className="mt-1 text-xs text-[#D3E2D8]">
              Te trece automat prin toate cele 5 exerciții cu cronometru, indicații de postură și sunet discret la
              schimbare — nu mai numeri în cap!
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={startGuide}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4E9668] py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#3F8057] active:scale-[0.99]"
        >
          <Play className="h-4 w-4 fill-current" />
          {alreadyDoneToday ? 'Repetă Ghidul Live (10 min)' : 'Pornește Ghidul Live — 10 Min Spate'}
        </button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="rounded-2xl border-2 border-[#355E43] bg-[#E3EFE4] p-4 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#355E43] text-white">
          <Check className="h-5 w-5 stroke-[3]" />
        </div>
        <h4 className="mt-2 font-display text-sm font-bold text-[#1F3F2A]">
          Coloana mobilizată! Rutina de 10 min finalizată!
        </h4>
        <p className="mt-1 text-xs text-[#375A43]">
          Obiceiul de spate a fost bifat automat azi (+14 Piatră pentru Cazarmă).
        </p>
        <button
          type="button"
          onClick={startGuide}
          className="mt-2.5 inline-flex items-center gap-1 rounded-xl bg-[#355E43] px-3 py-1.5 text-xs font-bold text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Pornește din nou
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-[#68B082] bg-[#1F2F25] p-4 text-[#F6ECE0] shadow-lg">
      {/* Progress Dots */}
      <div className="flex gap-1">
        {BACK_ROUTINE_EXERCISES.map((ex, i) => (
          <div
            key={ex.id}
            className={`h-1.5 flex-1 rounded-full transition-all ${
              i < stepIdx ? 'bg-[#7AD198]' : i === stepIdx ? 'bg-[#F0CC83]' : 'bg-white/15'
            }`}
          />
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BE0B3]">
          Pasul {stepIdx + 1} / {BACK_ROUTINE_EXERCISES.length} · {currentEx.reps}
        </span>
        <span className="font-display text-2xl font-bold text-[#F5D692] tabular-nums">
          {mm}:{ss}
        </span>
      </div>

      <h4 className="mt-1 font-display text-base font-bold text-white">{currentEx.name}</h4>
      <p className="mt-1.5 rounded-xl bg-white/8 p-2.5 text-xs leading-relaxed text-[#E3ECE6]">
        {currentEx.cue}
      </p>

      {/* Step progress bar */}
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
        <div
          style={{ width: `${Math.max(4, pct)}%` }}
          className="h-full rounded-full bg-gradient-to-r from-[#7AD198] to-[#F0CC83] transition-all duration-500"
        />
      </div>

      {/* Controls */}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/14 py-2 text-xs font-bold text-white hover:bg-white/20"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {paused ? 'Continuă' : 'Pauză'}
        </button>
        <button
          type="button"
          onClick={skipStep}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4E9668] py-2 text-xs font-bold text-white hover:bg-[#3F8057]"
        >
          <SkipForward className="h-3.5 w-3.5" />
          {stepIdx < BACK_ROUTINE_EXERCISES.length - 1 ? 'Următorul' : 'Finalizează'}
        </button>
        <button
          type="button"
          onClick={() => setActive(false)}
          className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-[#D1C3B0] hover:bg-white/20"
        >
          Stop
        </button>
      </div>
    </div>
  );
};
