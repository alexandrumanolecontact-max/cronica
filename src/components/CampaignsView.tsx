import React, { useMemo, useState } from 'react';
import { Award, Check, Flag, Plus, Sparkles, Trash2, Trophy } from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { computeLegendaryCampaigns } from '../engine/campaignsEngine';
import type { CustomCampaign } from '../types/cronica';

export const CampaignsView: React.FC = () => {
  const {
    state,
    city,
    addCustomCampaign,
    toggleCustomCampaignMilestone,
    deleteCustomCampaign,
  } = useCronica();

  const legendary = useMemo(() => computeLegendaryCampaigns(state, city), [state, city]);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [horizonDays, setHorizonDays] = useState(60);
  const [domain, setDomain] = useState<CustomCampaign['domain']>('guild');
  const [stepsText, setStepsText] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const rawLines = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const milestones = (rawLines.length > 0 ? rawLines : ['Etapa 1 — Start', 'Etapa 2 — Ritm', 'Etapa 3 — Finalizare']).map(
      (label, i) => ({
        id: `ms-${Date.now().toString(36)}-${i}`,
        label,
        done: false,
      })
    );
    addCustomCampaign({ title: title.trim(), horizonDays, domain, milestones });
    setTitle('');
    setStepsText('');
    setShowCreate(false);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#C8AE82] bg-gradient-to-br from-[#2B221B] to-[#3A2C20] p-3.5 text-[#F6ECE0]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#E5B863]">
              <Flag className="h-3.5 w-3.5" /> Campanii Legendare (30–120 Zile)
            </div>
            <p className="mt-1 text-xs text-[#DFD1BC]">
              Obiective mari calculate din datele tale reale. Fiecare campanie finalizată ridică un{' '}
              <strong className="text-[#F5D692]">Monument Unic permanent</strong> pe harta văii!
            </p>
          </div>
        </div>
      </div>

      {/* The 3 Legendary Campaigns */}
      <div className="space-y-3">
        {legendary.map((camp) => (
          <div
            key={camp.id}
            className={`rounded-2xl border p-3.5 transition ${
              camp.completed
                ? 'border-[#C69A52] bg-gradient-to-br from-[#FBF2DC] to-[#EFE0BE]'
                : 'border-[#D8CAB0] bg-[#FAF6EC]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#EFE7D6] px-2 py-0.5 text-[10px] font-bold text-[#7A5B2C]">
                    {camp.horizonLabel}
                  </span>
                  {camp.completed && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-white">
                      <Trophy className="h-3 w-3" /> Finalizată!
                    </span>
                  )}
                </div>
                <h4 className="mt-1 font-display text-sm font-bold text-[#2C241E]">{camp.title}</h4>
                <p className="text-[11px] text-[#5C4E42]">{camp.subtitle}</p>
              </div>
              <span className="shrink-0 font-display text-lg font-bold text-[#8A5D20] tabular-nums">
                {camp.overallPercent}%
              </span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E3D8C2]">
              <div
                style={{ width: `${Math.max(3, camp.overallPercent)}%` }}
                className={`h-full rounded-full transition-all duration-500 ${
                  camp.completed ? 'bg-[#355E43]' : 'bg-gradient-to-r from-[#B57F2E] to-[#355E43]'
                }`}
              />
            </div>

            {/* Real Sub-Steps */}
            <div className="mt-3 space-y-1.5">
              {camp.steps.map((s, idx) => (
                <div key={idx} className="rounded-xl bg-[#EFE7D6]/75 px-2.5 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-medium ${s.done ? 'text-[#264631] line-through' : 'text-[#2C241E]'}`}>
                      {s.done ? '✓ ' : '· '}
                      {s.label}
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-[#6E5332] tabular-nums">{s.currentText}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Unique Map Monument Reward */}
            <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-[#D4C19F] bg-[#F7EDD8] px-2.5 py-1.5 text-[11px] font-semibold text-[#66491E]">
              <Award className="h-3.5 w-3.5 shrink-0 text-[#B57F2E]" />
              <span>
                Recompensă: <strong>{camp.rewardMonumentName}</strong> — {camp.rewardNote}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Campaigns Section */}
      <div className="space-y-2.5 border-t border-[#DED2BC] pt-3">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
            Campaniile Tale Personalizate ({state.customCampaigns.length})
          </h4>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#2C241E] px-2.5 py-1.5 text-xs font-bold text-[#F6ECE0]"
          >
            <Plus className="h-3.5 w-3.5" /> Campanie Nouă
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex. Lansare Site Portofoliu Foto / 5 Cărți în 90 Zile"
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-semibold"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={horizonDays}
                onChange={(e) => setHorizonDays(Number(e.target.value))}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value={30}>30 zile</option>
                <option value={60}>60 zile</option>
                <option value={90}>90 zile</option>
              </select>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as CustomCampaign['domain'])}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="guild">Ghildă & Bani</option>
                <option value="barracks">Cazarmă & Sport</option>
                <option value="library">Bibliotecă & Studiu</option>
                <option value="apothecary">Apotecar & Sănătate</option>
                <option value="clocktower">Somn & Detox</option>
                <option value="citadel">Citadelă (General)</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder="Pașii campaniei (câte unul pe linie)..."
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs"
            />
            <button type="submit" className="w-full rounded-xl bg-[#355E43] py-2 text-xs font-bold text-white">
              Pornește Campania
            </button>
          </form>
        )}

        {state.customCampaigns.map((c) => {
          const doneCnt = c.milestones.filter((m) => m.done).length;
          const pct = Math.round((doneCnt / Math.max(1, c.milestones.length)) * 100);
          return (
            <div key={c.id} className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#B57F2E]" />
                    <span className="font-display text-xs font-bold text-[#2C241E]">{c.title}</span>
                    <span className="text-[10px] font-bold text-[#7A6A5A]">({c.horizonDays}z · {pct}%)</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCustomCampaign(c.id)}
                  className="p-1 text-[#A49482] hover:text-[#9A3A29]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 space-y-1">
                {c.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleCustomCampaignMilestone(c.id, m.id)}
                    className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs hover:bg-[#EFE7D6]"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        m.done ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                      }`}
                    >
                      {m.done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span className={m.done ? 'text-[#264631] line-through' : 'text-[#2C241E]'}>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
