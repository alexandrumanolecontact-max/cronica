import React, { useMemo, useState } from 'react';
import { Award, Check, ChevronRight, Dumbbell, Flame, Sparkles, Wind } from 'lucide-react';
import {
  ANNUAL_EVALUATION_CYCLE,
  DELOAD_CYCLES,
  getSessionPlan2027,
  MACRO_PHASES_2027,
  SESSION_TYPE_META,
  TOTAL_SESSIONS_2027,
} from '../../data/workoutPlan2027';
import { calculatePlateLoading, type EquipmentConfig } from '../../engine/plateCalculator';
import type { ExerciseVisualGuide } from '../../data/exerciseGuides';
import { ExerciseGuideThumbButton } from './ExerciseGuideModal';

interface YearMap2027ViewProps {
  currentSessionNumber: number;
  completedSessionNumbers: number[];
  equipmentConfig: EquipmentConfig;
  onSelectSession: (sessionNumber: number) => void;
  onOpenVisualGuide?: (guide: ExerciseVisualGuide, title?: string) => void;
}

export const YearMap2027View: React.FC<YearMap2027ViewProps> = ({
  currentSessionNumber,
  completedSessionNumbers,
  equipmentConfig,
  onSelectSession,
  onOpenVisualGuide,
}) => {
  const initialPhase = useMemo(
    () => (MACRO_PHASES_2027.find((p) => currentSessionNumber >= p.sessionRange[0] && currentSessionNumber <= p.sessionRange[1])?.phase ?? 1),
    [currentSessionNumber]
  );

  const [selectedPhase, setSelectedPhase] = useState<1 | 2 | 3 | 4>(initialPhase);
  const [previewSessionNum, setPreviewSessionNum] = useState<number>(currentSessionNumber);

  const completedSet = useMemo(() => new Set(completedSessionNumbers), [completedSessionNumbers]);
  const phaseInfo = MACRO_PHASES_2027.find((p) => p.phase === selectedPhase) || MACRO_PHASES_2027[0];
  const previewPlan = useMemo(() => getSessionPlan2027(previewSessionNum), [previewSessionNum]);

  const cyclesInPhase = useMemo(() => {
    const [cStart, cEnd] = phaseInfo.cycleRange;
    const list: { cycle: number; isDeload: boolean; isEval: boolean; sessions: number[] }[] = [];
    for (let c = cStart; c <= cEnd; c++) {
      const first = (c - 1) * 5 + 1;
      list.push({
        cycle: c,
        isDeload: (DELOAD_CYCLES as readonly number[]).includes(c),
        isEval: c === ANNUAL_EVALUATION_CYCLE,
        sessions: [first, first + 1, first + 2, first + 3, first + 4],
      });
    }
    return list;
  }, [phaseInfo]);

  const totalPct = Math.round((completedSet.size / TOTAL_SESSIONS_2027) * 100);

  return (
    <div className="space-y-3">
      {/* Annual Progress Summary Strip */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-display font-bold text-[#2C241E]">Planul Anual Flexibil (260 antrenamente)</span>
          <span className="font-extrabold text-[#355E43] tabular-nums">
            {completedSet.size} / {TOTAL_SESSIONS_2027} ({totalPct}%)
          </span>
        </div>
        <p className="mt-1 text-[10.5px] leading-snug text-[#5C4E42]">
          Privire de ansamblu (nu depinde de zilele săptămânii): 52 cicluri × 5 tipuri (A–E). Zilele în care iei pauză sau lipsești se înregistrează automat ca pauză, iar tu continui mereu exact de unde ai rămas.
        </p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#DDD0B6]">
          <div
            style={{ width: `${Math.max(2, totalPct)}%` }}
            className="h-full rounded-full bg-gradient-to-r from-[#A6543A] via-[#C68E3F] to-[#355E43]"
          />
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1">
          {MACRO_PHASES_2027.map((p) => {
            const doneInPhase = completedSessionNumbers.filter(
              (n) => n >= p.sessionRange[0] && n <= p.sessionRange[1]
            ).length;
            return (
              <button
                key={p.phase}
                type="button"
                onClick={() => {
                  setSelectedPhase(p.phase);
                  if (previewSessionNum < p.sessionRange[0] || previewSessionNum > p.sessionRange[1]) {
                    setPreviewSessionNum(p.sessionRange[0]);
                  }
                }}
                className={`rounded-xl border px-1.5 py-1.5 text-center transition ${
                  selectedPhase === p.phase
                    ? 'border-[#2C241E] bg-[#2C241E] text-[#F5D692]'
                    : 'border-[#D4C4A6] bg-[#FAF6EC] text-[#4E4136] hover:bg-[#E7DBC5]'
                }`}
              >
                <div className="text-[10px] font-extrabold">Faza {p.phase}</div>
                <div className="truncate text-[9px] opacity-85">{p.shortName}</div>
                <div className="mt-0.5 text-[9px] font-bold tabular-nums opacity-80">{doneInPhase}/65</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Phase Header */}
      <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-[#2C241E]">
          <span>
            Faza {phaseInfo.phase}: {phaseInfo.shortName} (S{phaseInfo.sessionRange[0]}–{phaseInfo.sessionRange[1]})
          </span>
          <span className="rounded-full bg-[#EFE7D6] px-2 py-0.5 text-[10px] text-[#5C4E42]">
            {phaseInfo.defaultTempo} · {phaseInfo.defaultRir}
          </span>
        </div>
        <p className="mt-0.5 text-[10.5px] text-[#5C4E42]">{phaseInfo.summary}</p>
      </div>

      {/* 13 Cycles Grid (A B C D E) */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-[54px_repeat(5,1fr)] items-center gap-1 px-1 text-center text-[9px] font-bold uppercase text-[#7A6A5A]">
          <span className="text-left">Ciclu</span>
          {(['A', 'B', 'C', 'D', 'E'] as const).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <div className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
          {cyclesInPhase.map((row) => (
            <div
              key={row.cycle}
              className={`grid grid-cols-[54px_repeat(5,1fr)] items-center gap-1 rounded-xl border p-1 ${
                row.isEval
                  ? 'border-[#C68934] bg-[#FBF2DC]'
                  : row.isDeload
                    ? 'border-[#8C75A6]/45 bg-[#F2EDF7]'
                    : 'border-[#E2D6C0] bg-[#FAF6EC]'
              }`}
            >
              <div className="pl-1">
                <div className="text-[10px] font-extrabold text-[#2C241E] tabular-nums">C{row.cycle}</div>
                {row.isDeload && <div className="text-[8px] font-bold uppercase text-[#664A88]">Deload</div>}
                {row.isEval && <div className="text-[8px] font-bold uppercase text-[#9A6318]">Eval</div>}
              </div>

              {row.sessions.map((sNum) => {
                const done = completedSet.has(sNum);
                const isCurrent = sNum === currentSessionNumber;
                const isPreview = sNum === previewSessionNum;
                return (
                  <button
                    key={sNum}
                    type="button"
                    onClick={() => setPreviewSessionNum(sNum)}
                    className={`flex h-8 flex-col items-center justify-center rounded-lg text-[10px] font-bold transition tabular-nums ${
                      isPreview
                        ? 'bg-[#2C241E] text-[#F5D692] ring-2 ring-[#D8A754]'
                        : done
                          ? 'bg-[#355E43] text-white'
                          : isCurrent
                            ? 'border-2 border-[#C68934] bg-[#F7E7C2] text-[#2C241E]'
                            : 'bg-white/80 text-[#4E4136] hover:bg-[#EFE7D6]'
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : `#${sNum}`}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Inline Preview Card for Clicked Session (#1..#260) */}
      <div className="space-y-2 rounded-2xl border-2 border-[#C8AE82] bg-[#EFE7D6] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#8A6228]">
              <span>
                Sesiunea #{previewPlan.sessionNumber} · Ciclul {previewPlan.cycleNumber} · Ziua {previewPlan.sessionType}
              </span>
              {previewPlan.isDeload && (
                <span className="rounded-full bg-[#695A82] px-1.5 py-0.2 text-[8.5px] text-white">DELOAD</span>
              )}
              {previewPlan.isAnnualEvaluation && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#B57F2E] px-1.5 py-0.2 text-[8.5px] text-white">
                  <Award className="h-2.5 w-2.5" /> EVALUARE
                </span>
              )}
            </div>
            <h4 className="font-display text-sm font-bold text-[#2C241E]">{previewPlan.title}</h4>
          </div>
          <button
            type="button"
            onClick={() => onSelectSession(previewPlan.sessionNumber)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#2C241E] px-3 py-1.5 text-[11px] font-bold text-[#F5D692] transition hover:bg-[#3E3228]"
          >
            Deschide #{previewPlan.sessionNumber} <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-[#5C4E42]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EC] px-2 py-0.5">
            <Flame className="h-3 w-3 text-[#C66331]" /> Încălzire {previewPlan.warmupMin}m
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EC] px-2 py-0.5">
            <Dumbbell className="h-3 w-3 text-[#A6543A]" /> {previewPlan.exercises.length} exerciții
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EC] px-2 py-0.5">
            <Wind className="h-3 w-3 text-[#355E43]" /> Elasticitate {previewPlan.cooldownMin}m
          </span>
          <span
            style={{ backgroundColor: SESSION_TYPE_META[previewPlan.sessionType].accent }}
            className="rounded-full px-2 py-0.5 text-white"
          >
            {previewPlan.shortTitle}
          </span>
        </div>

        {previewPlan.treadmillPrescription && (
          <div className="rounded-xl bg-[#E4F0F4] px-2.5 py-1.5 text-[11px] font-semibold text-[#244E63]">
            <Sparkles className="mr-1 inline h-3 w-3" /> Fitronic D6000: {previewPlan.treadmillPrescription}
          </div>
        )}

        <div className="space-y-1">
          {previewPlan.exercises.map((ex, i) => {
            const plates = calculatePlateLoading(ex.equipment, ex.startPlatesKg, equipmentConfig);
            return (
              <div
                key={`${ex.id}-${i}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF6EC] px-2 py-1.5 text-[11px]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {onOpenVisualGuide && (
                    <ExerciseGuideThumbButton
                      exerciseId={ex.id}
                      exerciseName={ex.name}
                      onOpen={onOpenVisualGuide}
                      size="sm"
                    />
                  )}
                  <span className="font-semibold leading-snug text-[#2C241E]">
                    {i + 1}. {ex.name}
                  </span>
                </div>
                <span className="shrink-0 text-[10px] font-bold text-[#6B5B4D] tabular-nums">
                  {ex.sets}×{ex.repsLabel} · {ex.benchAngle}
                  {ex.equipment !== 'bodyweight' && ex.equipment !== 'treadmill' ? ` · ${plates.platesKg}kg` : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
