import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  buildDefaultFitnessPlan,
  DAY_LABELS_RO,
  DELOAD_WEEKS,
  FITNESS_PRESETS,
  getYearlyCoachStatus,
  YEARLY_FITNESS_PHASES,
} from '../../engine/fitnessCoachEngine';
import type {
  CustomExerciseSpec,
  CustomFitnessPlan,
  FitnessTemplateId,
} from '../../types/cronica';

const TEMPLATE_OPTIONS: { id: FitnessTemplateId | 'rest'; label: string }[] = [
  { id: 'upper_a', label: 'Upper A (Împins+Tras)' },
  { id: 'lower_a', label: 'Lower A (Picioare+Rotulă)' },
  { id: 'treadmill', label: 'Bandă Înclinată + Spate' },
  { id: 'upper_b', label: 'Upper B (Postură+Brațe)' },
  { id: 'lower_b', label: 'Lower B (Unilateral+Core)' },
  { id: 'active_walk', label: 'Plimbare Activă' },
  { id: 'tennis', label: 'Tenis (Revenire)' },
  { id: 'rest', label: 'Zi de Odihnă' },
];

export const FitnessPlanEditor: React.FC = () => {
  const { state, todayISO, updateProfile } = useCronica();
  const coach = getYearlyCoachStatus(state, todayISO);
  const plan = coach.plan;

  const [editingTplId, setEditingTplId] = useState<FitnessTemplateId>('upper_a');
  const [newExName, setNewExName] = useState('');
  const [newExSets, setNewExSets] = useState(3);
  const [newExReps, setNewExReps] = useState('10–12');
  const [newExKg, setNewExKg] = useState(10);
  const [newExRest, setNewExRest] = useState(90);
  const [newExEquip, setNewExEquip] = useState('Ganteră / Bară Z');

  const savePlan = (next: CustomFitnessPlan) => {
    updateProfile({ fitnessPlan: next });
  };

  const applyPreset = (presetId: CustomFitnessPlan['presetId']) => {
    const next = buildDefaultFitnessPlan(presetId, plan.startDate, plan.templates);
    savePlan(next);
  };

  const updateScheduleDay = (dow: number, target: FitnessTemplateId | 'rest') => {
    savePlan({
      ...plan,
      presetId: 'custom',
      planName: plan.planName.includes('(Personalizat)') ? plan.planName : `${plan.planName} (Personalizat)`,
      weeklySchedule: {
        ...plan.weeklySchedule,
        [dow]: target,
      },
    });
  };

  const updateExerciseField = (
    exId: string,
    patch: Partial<CustomExerciseSpec>
  ) => {
    const tpl = plan.templates[editingTplId];
    if (!tpl) return;
    const updatedTpl = {
      ...tpl,
      exercises: tpl.exercises.map((e) => (e.id === exId ? { ...e, ...patch } : e)),
    };
    savePlan({
      ...plan,
      templates: { ...plan.templates, [editingTplId]: updatedTpl },
    });
  };

  const removeExercise = (exId: string) => {
    const tpl = plan.templates[editingTplId];
    if (!tpl) return;
    savePlan({
      ...plan,
      templates: {
        ...plan.templates,
        [editingTplId]: {
          ...tpl,
          exercises: tpl.exercises.filter((e) => e.id !== exId),
        },
      },
    });
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim()) return;
    const tpl = plan.templates[editingTplId];
    if (!tpl) return;
    const parsedMax = Number(newExReps.split(/[–-]/).pop()?.replace(/\D/g, '')) || 12;
    const ex: CustomExerciseSpec = {
      id: `custom-ex-${Date.now().toString(36)}`,
      name: newExName.trim(),
      sets: Math.max(1, newExSets),
      repsLabel: newExReps.trim() || '10–12',
      repsMax: parsedMax,
      defaultWeightKg: Math.max(0, newExKg),
      restSeconds: Math.max(30, newExRest),
      equipment: newExEquip.trim() || 'Acasă',
      safetyNote: 'Mișcare controlată, fără durere articulară, coloană neutră.',
      stepByStep: 'Exercițiu adăugat de tine în planul personalizat.',
    };
    savePlan({
      ...plan,
      templates: {
        ...plan.templates,
        [editingTplId]: {
          ...tpl,
          exercises: [...tpl.exercises, ex],
        },
      },
    });
    setNewExName('');
  };

  const resetToBiblia2027 = () => {
    savePlan(buildDefaultFitnessPlan('biblia_2027', state.profile.challengeStartDate || todayISO));
  };

  const activeTemplate = plan.templates[editingTplId];

  return (
    <div className="space-y-4">
      {/* 1-YEAR (52-WEEK) PERIODIZATION ROADMAP */}
      <div className="rounded-2xl border border-[#C8AE82] bg-gradient-to-br from-[#FBF4E4] to-[#EFE4CC] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8A5F24]">
              <Sparkles className="h-3.5 w-3.5" /> Planul Tău pe 1 An (52 Săptămâni)
            </div>
            <h4 className="mt-0.5 font-display text-sm font-bold text-[#2C241E]">
              Săptămâna {coach.weekNumber} / 52 · {coach.phase.shortTitle}
            </h4>
          </div>
          <label className="flex items-center gap-1.5 text-[10px] font-bold text-[#5C4E42]">
            <span>Start:</span>
            <input
              type="date"
              value={plan.startDate}
              onChange={(e) => e.target.value && savePlan({ ...plan, startDate: e.target.value })}
              className="rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 text-[11px] font-bold text-[#2C241E] tabular-nums"
            />
          </label>
        </div>

        {/* 52-Week Phase Timeline */}
        <div className="mt-3 space-y-2">
          {YEARLY_FITNESS_PHASES.map((ph) => {
            const isCurrent = ph.id === coach.phase.id;
            const isPast = coach.weekNumber > ph.weekEnd;
            return (
              <div
                key={ph.id}
                className={`rounded-xl border p-2.5 text-xs transition ${
                  isCurrent
                    ? 'border-[#A6543A] bg-white shadow-xs ring-1 ring-[#A6543A]/30'
                    : isPast
                      ? 'border-[#355E43]/40 bg-[#E6EFE4]'
                      : 'border-[#DFD2BA] bg-[#FAF6EC]/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#2C241E]">
                    {isPast && <Check className="mr-1 inline h-3.5 w-3.5 text-[#355E43]" />}
                    {ph.title}
                  </span>
                  <span
                    style={{ backgroundColor: isCurrent ? ph.accent : '#E5D9C2' }}
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      isCurrent ? 'text-white' : 'text-[#5C4E42]'
                    }`}
                  >
                    Săpt. {ph.weekStart}–{ph.weekEnd}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4E4136]">{ph.goal}</p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold text-[#355E43]">
                  <span>Rezultat țintă: {ph.expectedResult}</span>
                  <span>Bandă: {ph.targetIncline}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-[#FAF6EC] px-3 py-2 text-[11px] text-[#524336]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#355E43]" />
          <span>
            <strong>Deload automat articular</strong> în săptămânile {DELOAD_WEEKS.join(', ')} (-15% greutăți ca să
            crești fără accidentări la rotule sau coloană).
          </span>
        </div>
      </div>

      {/* SWITCH PRESET SPLIT ANYTIME */}
      <div className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#2C241E]">
            Schimbă Structura Planului (Oricând)
          </h4>
          <button
            type="button"
            onClick={resetToBiblia2027}
            className="inline-flex items-center gap-1 rounded-lg bg-[#EFE7D6] px-2 py-1 text-[10px] font-bold text-[#5C4E42] hover:bg-[#E2D4BA]"
          >
            <RotateCcw className="h-3 w-3" /> Reset Biblia 2027
          </button>
        </div>

        <div className="space-y-1.5">
          {FITNESS_PRESETS.map((p) => {
            const active = plan.presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`w-full rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#355E43] bg-[#E3ECDF]'
                    : 'border-[#DFD2BA] bg-white hover:border-[#B69868]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#2C241E]">
                  <span>{p.name}</span>
                  {active && (
                    <span className="rounded-full bg-[#355E43] px-2 py-0.5 text-[9px] text-white">ACTIV</span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[#5C4E42]">{p.tagline}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* EDITABLE WEEKLY SCHEDULE (MON–SUN) — ADAPT TO FEB FACULTY TIMETABLE! */}
      <div className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
        <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#2C241E]">
          <Calendar className="h-3.5 w-3.5 text-[#A6543A]" /> Orarul Tău Săptămânal (Editabil)
        </div>
        <p className="text-[11px] text-[#6B5B4D]">
          Schimbă orice zi (ex. când se schimbă orarul de facultate în februarie) — Antrenorul din tab-ul „Azi” se
          adaptează instant!
        </p>
        <div className="space-y-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((dow) => (
            <div
              key={dow}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#E5DAC5] bg-white px-3 py-1.5"
            >
              <span className="w-20 text-xs font-bold text-[#2C241E]">{DAY_LABELS_RO[dow]}</span>
              <select
                value={plan.weeklySchedule[dow] || 'rest'}
                onChange={(e) => updateScheduleDay(dow, e.target.value as FitnessTemplateId | 'rest')}
                className="flex-1 rounded-lg border border-[#D4C4A6] bg-[#FAF6EC] px-2.5 py-1.5 text-xs font-semibold text-[#2C241E]"
              >
                {TEMPLATE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* EDITABLE EXERCISES PER WORKOUT TEMPLATE */}
      <div className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
        <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#2C241E]">
          <Edit3 className="h-3.5 w-3.5 text-[#A6543A]" /> Personalizează Exercițiile
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(['upper_a', 'lower_a', 'upper_b', 'lower_b'] as FitnessTemplateId[]).map((tid) => (
            <button
              key={tid}
              type="button"
              onClick={() => setEditingTplId(tid)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                editingTplId === tid ? 'bg-[#2C241E] text-[#FFF4DE]' : 'bg-[#EFE7D6] text-[#5C4E42]'
              }`}
            >
              {plan.templates[tid]?.title.split('—')[0].trim() || tid}
            </button>
          ))}
        </div>

        {activeTemplate && (
          <div className="space-y-2">
            {activeTemplate.exercises.map((ex) => (
              <div
                key={ex.id}
                className="space-y-1.5 rounded-xl border border-[#DFD2BA] bg-white p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={ex.name}
                    onChange={(e) => updateExerciseField(ex.id, { name: e.target.value })}
                    className="flex-1 rounded-lg border border-transparent px-1 py-0.5 font-bold text-[#2C241E] focus:border-[#C8AE82] focus:bg-[#FAF6EC]"
                  />
                  <button
                    type="button"
                    onClick={() => removeExercise(ex.id)}
                    className="rounded p-1 text-[#A49482] hover:text-[#9A3A29]"
                    aria-label="Elimină exercițiu"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                  <label>
                    <span className="text-[#6B5B4D]">Serii</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={ex.sets}
                      onChange={(e) => updateExerciseField(ex.id, { sets: Math.max(1, Number(e.target.value) || 3) })}
                      className="mt-0.5 w-full rounded-md border border-[#D4C4A6] bg-[#FAF6EC] px-1.5 py-1 font-bold tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-[#6B5B4D]">Rep.</span>
                    <input
                      type="text"
                      value={ex.repsLabel}
                      onChange={(e) => {
                        const txt = e.target.value;
                        const max = Number(txt.split(/[–-]/).pop()?.replace(/\D/g, '')) || ex.repsMax;
                        updateExerciseField(ex.id, { repsLabel: txt, repsMax: max });
                      }}
                      className="mt-0.5 w-full rounded-md border border-[#D4C4A6] bg-[#FAF6EC] px-1.5 py-1 font-bold tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-[#6B5B4D]">Kg start</span>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      value={ex.defaultWeightKg}
                      onChange={(e) =>
                        updateExerciseField(ex.id, { defaultWeightKg: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="mt-0.5 w-full rounded-md border border-[#D4C4A6] bg-[#FAF6EC] px-1.5 py-1 font-bold tabular-nums"
                    />
                  </label>
                  <label>
                    <span className="text-[#6B5B4D]">Pauză (s)</span>
                    <input
                      type="number"
                      step={15}
                      min={30}
                      max={240}
                      value={ex.restSeconds}
                      onChange={(e) =>
                        updateExerciseField(ex.id, { restSeconds: Math.max(30, Number(e.target.value) || 90) })
                      }
                      className="mt-0.5 w-full rounded-md border border-[#D4C4A6] bg-[#FAF6EC] px-1.5 py-1 font-bold tabular-nums"
                    />
                  </label>
                </div>
              </div>
            ))}

            {/* Add New Custom Exercise */}
            <form onSubmit={handleAddExercise} className="space-y-2 rounded-xl border border-dashed border-[#C6B698] bg-[#EFE7D6] p-2.5">
              <div className="text-[11px] font-bold text-[#2C241E]">+ Adaugă Exercițiu Nou în {activeTemplate.title.split('—')[0].trim()}</div>
              <input
                type="text"
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                placeholder="ex. Tracțiuni la bară / Flotări la paralele / Ridicări frontale..."
                className="w-full rounded-lg border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs"
              />
              <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={newExSets}
                  onChange={(e) => setNewExSets(Number(e.target.value) || 3)}
                  placeholder="Serii"
                  className="rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 font-bold tabular-nums"
                />
                <input
                  type="text"
                  value={newExReps}
                  onChange={(e) => setNewExReps(e.target.value)}
                  placeholder="10–12"
                  className="rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 font-bold"
                />
                <input
                  type="number"
                  min={0}
                  value={newExKg}
                  onChange={(e) => setNewExKg(Number(e.target.value) || 0)}
                  placeholder="kg"
                  className="rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 font-bold tabular-nums"
                />
                <input
                  type="number"
                  step={15}
                  value={newExRest}
                  onChange={(e) => setNewExRest(Number(e.target.value) || 90)}
                  placeholder="90s"
                  className="rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 font-bold tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newExEquip}
                  onChange={(e) => setNewExEquip(e.target.value)}
                  placeholder="Echipament"
                  className="flex-1 rounded-lg border border-[#D4C4A6] bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#355E43] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Adaugă
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
