import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Camera,
  Check,
  Coins,
  Filter,
  GitBranch,
  Home,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import { PHOTO_4WEEK_PLAN } from '../../data/biblia2027';
import type { DeepWorkSession, FinancialEntry, OutreachContact } from '../../types/cronica';

const STATUS_LABELS: Record<OutreachContact['status'], { label: string; color: string }> = {
  de_contactat: { label: 'De contactat', color: '#7D6E5D' },
  contactat: { label: 'Contactat', color: '#446072' },
  discutie: { label: 'În discuție', color: '#B57F2E' },
  oferta: { label: 'Ofertă trimisă', color: '#9C5B2D' },
  rezervat: { label: 'Rezervat ✓', color: '#355E43' },
  refuzat: { label: 'Fără răspuns', color: '#8C4646' },
};

export const GuildModule: React.FC = () => {
  const {
    state,
    city,
    todayISO,
    addDeepWorkSession,
    togglePhotoPlanItem,
    addOutreachContact,
    updateOutreachStatus,
    deleteOutreachContact,
    addFinancialEntry,
    deleteFinancialEntry,
  } = useCronica();

  const [tab, setTab] = useState<'deepwork' | 'plan' | 'outreach' | 'treasury'>('deepwork');

  // Deep Work Live Timer
  const [presetMin, setPresetMin] = useState<number>(15);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [running, setRunning] = useState(false);
  const [dwCategory, setDwCategory] = useState<DeepWorkSession['category']>('fotografie');
  const [dwGoal, setDwGoal] = useState('');

  // Outreach CRM Form
  const [contactName, setContactName] = useState('');
  const [contactType, setContactType] = useState<OutreachContact['contactType']>('fotografie');
  const [contactLocation, setContactLocation] = useState('Iași');
  const [contactVal, setContactVal] = useState(1500);

  // Treasury Form
  const [finType, setFinType] = useState<FinancialEntry['type']>('venit_foto');
  const [finAmount, setFinAmount] = useState('');
  const [finDesc, setFinDesc] = useState('');
  const [finInvoice, setFinInvoice] = useState('');

  // Mini-ERP Financials & Outreach Conversion Funnel + 3-Branch Guild Skill Tree
  const erp = useMemo(() => {
    const revFoto = state.financialEntries.filter((f) => f.type === 'venit_foto').reduce((s, f) => s + f.amountRon, 0);
    const revQa = state.financialEntries.filter((f) => f.type === 'venit_qa').reduce((s, f) => s + f.amountRon, 0);
    const revOther = state.financialEntries.filter((f) => f.type === 'venit_altul').reduce((s, f) => s + f.amountRon, 0);
    const expEquip = state.financialEntries
      .filter((f) => f.type === 'cheltuiala_echipament')
      .reduce((s, f) => s + f.amountRon, 0);
    const expOther = state.financialEntries
      .filter((f) => f.type === 'cheltuiala_altul')
      .reduce((s, f) => s + f.amountRon, 0);
    const totalRev = revFoto + revQa + revOther;
    const totalExp = expEquip + expOther;
    const netProfit = totalRev - totalExp;

    // Outreach conversion funnel
    const sent = state.outreachContacts.filter((c) => c.status !== 'de_contactat');
    const discussions = sent.filter((c) => ['discutie', 'oferta', 'rezervat'].includes(c.status));
    const booked = sent.filter((c) => c.status === 'rezervat');
    const convRate = sent.length > 0 ? Number(((booked.length / sent.length) * 100).toFixed(1)) : 0;
    const replyRate = sent.length > 0 ? Number(((discussions.length / sent.length) * 100).toFixed(1)) : 0;
    const pipelineVal = sent
      .filter((c) => c.status === 'discutie' || c.status === 'oferta')
      .reduce((s, c) => s + (c.estimatedValueRon || 0), 0);
    const bookedVal = booked.reduce((s, c) => s + (c.estimatedValueRon || 0), 0);

    // 3-Branch Guild Skill Tree
    const fotoXp =
      state.deepWorkSessions.filter((d) => d.category === 'fotografie').reduce((s, d) => s + d.durationMin, 0) +
      Math.round(revFoto * 0.05);
    const qaXp =
      state.deepWorkSessions.filter((d) => d.category === 'qa').reduce((s, d) => s + d.durationMin, 0) +
      state.outreachContacts.filter((c) => c.contactType === 'qa').length * 25 +
      Math.round(revQa * 0.05);
    const salesXp = sent.length * 18 + booked.length * 120 + Math.round(city.stats.houseSavingsRon * 0.02);

    const toSkill = (xp: number) => {
      const lv = Math.min(10, Math.floor(xp / 180) + 1);
      const pct = lv >= 10 ? 100 : Math.round(((xp % 180) / 180) * 100);
      return { lv, pct };
    };

    return {
      revFoto,
      revQa,
      revOther,
      expEquip,
      expOther,
      totalRev,
      totalExp,
      netProfit,
      chartData: [
        { name: 'Foto', ron: revFoto },
        { name: 'QA/IT', ron: revQa },
        { name: 'Altele', ron: revOther },
        { name: 'Chelt.', ron: totalExp },
      ],
      sentCount: sent.length,
      discCount: discussions.length,
      bookedCount: booked.length,
      replyRate,
      convRate,
      pipelineVal,
      bookedVal,
      skills: [
        { id: 'foto', name: 'Fotografie Iași', accent: '#B57F2E', ...toSkill(fotoXp) },
        { id: 'qa', name: 'QA Automation', accent: '#446072', ...toSkill(qaXp) },
        { id: 'sales', name: 'Vânzări & ERP', accent: '#355E43', ...toSkill(salesXp) },
      ],
    };
  }, [state.financialEntries, state.outreachContacts, state.deepWorkSessions, city.stats.houseSavingsRon]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (m: number) => {
    setRunning(false);
    setPresetMin(m);
    setSecondsLeft(m * 60);
  };

  const handleCompleteDeepWork = (overrideMin?: number) => {
    const elapsedMin = overrideMin ?? Math.max(5, Math.round((presetMin * 60 - secondsLeft) / 60) || presetMin);
    addDeepWorkSession({
      date: todayISO,
      category: dwCategory,
      durationMin: elapsedMin,
      goal: dwGoal.trim() || `Sesiune focus (${dwCategory})`,
      completed: true,
    });
    setRunning(false);
    setSecondsLeft(presetMin * 60);
    setDwGoal('');
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) return;
    addOutreachContact({
      name: contactName.trim(),
      contactType,
      location: contactLocation.trim() || 'Iași',
      status: 'contactat',
      estimatedValueRon: contactVal || 0,
      contactedAt: todayISO,
    });
    setContactName('');
  };

  const handleAddFinancial = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(finAmount);
    if (!amt || amt <= 0) return;
    addFinancialEntry({
      date: todayISO,
      type: finType,
      amountRon: amt,
      description: finDesc.trim() || 'Intrare Trezorerie',
      invoiceRef: finInvoice.trim() || undefined,
    });
    setFinAmount('');
    setFinDesc('');
    setFinInvoice('');
  };

  const housePct = Math.min(
    100,
    Math.round((city.stats.houseSavingsRon / Math.max(1, state.profile.houseFundGoalRon)) * 100)
  );

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      {/* Guild KPI Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Deep Work</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#2C241E] tabular-nums">
            {city.stats.totalDeepWorkHours}h
          </div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Contacte Iași</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#B57F2E] tabular-nums">
            {city.stats.totalOutreachSent}
          </div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Profit Net</div>
          <div
            className={`mt-0.5 font-display text-base font-bold tabular-nums ${
              erp.netProfit >= 0 ? 'text-[#355E43]' : 'text-[#9A3324]'
            }`}
          >
            {erp.netProfit.toLocaleString('ro-RO')} <span className="text-[10px]">RON</span>
          </div>
        </div>
      </div>

      {/* 3-Branch Guild Skill Tree */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C4E42]">
          <GitBranch className="h-3.5 w-3.5 text-[#B57F2E]" /> Skill Tree — Ghildă
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {erp.skills.map((sk) => (
            <div key={sk.id} className="rounded-xl bg-[#EFE7D6] p-2 text-center">
              <div className="truncate text-[10px] font-bold text-[#2C241E]">{sk.name}</div>
              <div className="mt-0.5 font-display text-xs font-bold tabular-nums" style={{ color: sk.accent }}>
                Lv {sk.lv}
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#D9CCB4]">
                <div style={{ width: `${Math.max(6, sk.pct)}%`, backgroundColor: sk.accent }} className="h-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#E6DAC4] p-1">
        {[
          { id: 'deepwork', label: 'Deep Work' },
          { id: 'plan', label: 'Plan 4 Săpt.' },
          { id: 'outreach', label: `Contacte (${state.outreachContacts.length})` },
          { id: 'treasury', label: 'Trezorerie' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
              tab === t.id ? 'bg-[#2C241E] text-[#F6ECE0]' : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'deepwork' && (
        <div className="space-y-3.5">
          {/* Anti-Procrastination Rule Banner */}
          <div className="rounded-2xl border border-[#C69A52]/55 bg-[#F7EDD8] p-3 text-xs leading-relaxed text-[#4C3A21]">
            <strong>Antidot „n-am chef” (Cap. 7):</strong> Motivația apare DUPĂ primele 10 minute de acțiune.
            Scoate telefonul din cameră, pornește timerul de <strong>15 minute</strong> și începe prima sarcină mică!
          </div>

          {/* Interactive Focus Timer Card */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#2C241E] p-4 text-center text-[#F6ECE0]">
            <div className="flex justify-center gap-1.5">
              {[
                { m: 15, label: '15m Start' },
                { m: 45, label: '45m Sprint' },
                { m: 90, label: '90m Bloc Complet' },
              ].map((p) => (
                <button
                  key={p.m}
                  type="button"
                  onClick={() => selectPreset(p.m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    presetMin === p.m
                      ? 'bg-[#C99644] text-[#1E1610]'
                      : 'bg-[#3D332B] text-[#D7C7B2] hover:bg-[#4B3F35]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="my-4 font-display text-5xl font-bold tracking-wider text-[#F7DFAC] tabular-nums">
              {minsDisplay}:{secsDisplay}
            </div>

            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={dwCategory}
                onChange={(e) => setDwCategory(e.target.value as DeepWorkSession['category'])}
                className="rounded-xl border border-[#5B4D40] bg-[#3B3129] px-3 py-2 text-xs font-semibold text-[#F6ECE0]"
              >
                <option value="fotografie">Fotografie & Evenimente Iași</option>
                <option value="qa">QA Automation (Aplicații / Proiect)</option>
                <option value="business">Idei Business & Venit</option>
                <option value="facultate">Facultate Construcții</option>
                <option value="altele">Altele</option>
              </select>
              <input
                type="text"
                value={dwGoal}
                onChange={(e) => setDwGoal(e.target.value)}
                placeholder="Un singur obiectiv clar pt. sesiune..."
                className="rounded-xl border border-[#5B4D40] bg-[#3B3129] px-3 py-2 text-xs text-[#F6ECE0] placeholder:text-[#A59684]"
              />
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C99644] px-5 py-2.5 text-sm font-bold text-[#1F1711] transition hover:bg-[#DBA752]"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pauză' : 'Pornește'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(presetMin * 60);
                }}
                className="rounded-xl bg-[#3D332B] p-2.5 text-[#D7C7B2] hover:bg-[#4B3F35]"
                aria-label="Resetează timer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleCompleteDeepWork(presetMin)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#355E43] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#2B4E37]"
              >
                <Check className="h-4 w-4" /> Loghează {presetMin}m
              </button>
            </div>
          </div>

          {/* Recent Deep Work Sessions */}
          {state.deepWorkSessions.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="px-1 font-display text-xs font-bold uppercase text-[#5C4E42]">Sesiuni Recente</h4>
              {state.deepWorkSessions.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#2C241E]">{s.goal}</div>
                    <div className="text-[11px] text-[#6B5B4D]">
                      {s.date} · <span className="uppercase">{s.category}</span>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F2E3C4] px-2.5 py-0.5 font-bold text-[#7A531E] tabular-nums">
                    {s.durationMin} min
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'plan' && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-3 text-xs text-[#4E4136]">
            <Camera className="mr-1.5 inline h-4 w-4 text-[#B57F2E]" />
            <strong>Prioritatea 1 (Fotografie Iași cu prietenul tău) + Prioritatea 2 (QA Automation):</strong>{' '}
            Agenda exactă pe 4 săptămâni ca să transformi cele 90 min zilnice în contracte reale.
          </div>
          {PHOTO_4WEEK_PLAN.map((step) => {
            const done = Boolean(state.profile.photoPlanChecklist[step.id]);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => togglePhotoPlanItem(step.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  done ? 'border-[#355E43]/45 bg-[#E3ECDF]' : 'border-[#D8CAB0] bg-[#FAF6EC]'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    done ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#9A6826]">{step.week}</div>
                  <div className={`text-xs font-semibold ${done ? 'text-[#264631] line-through' : 'text-[#2C241E]'}`}>
                    {step.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'outreach' && (
        <div className="space-y-3.5">
          {/* Live Outreach Conversion Funnel */}
          <div className="rounded-2xl border border-[#C8AE82] bg-[#FAF6EC] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#2C241E]">
              <span className="flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-[#B57F2E]" /> Pâlnia de Conversie Outreach
              </span>
              <span className="rounded-full bg-[#E3ECDF] px-2 py-0.5 text-[11px] font-extrabold text-[#264631] tabular-nums">
                {erp.convRate}% conversie
              </span>
            </div>
            <p className="mt-1 text-xs text-[#4E4136]">
              Din <strong>{erp.sentCount} mesaje</strong> ai avut <strong>{erp.discCount} discuții/oferte</strong> (
              {erp.replyRate}%) și <strong>{erp.bookedCount} contracte rezervate</strong>.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-[#EFE7D6] px-2.5 py-1.5">
                <span className="text-[#6B5B4D]">Pipeline activ:</span>{' '}
                <strong className="text-[#8A5D20] tabular-nums">{erp.pipelineVal.toLocaleString('ro-RO')} RON</strong>
              </div>
              <div className="rounded-xl bg-[#E3ECDF] px-2.5 py-1.5">
                <span className="text-[#355E43]">Semnat:</span>{' '}
                <strong className="text-[#264631] tabular-nums">{erp.bookedVal.toLocaleString('ro-RO')} RON</strong>
              </div>
            </div>
          </div>

          <form onSubmit={handleAddContact} className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
              <Send className="h-3.5 w-3.5 text-[#B57F2E]" /> Adaugă Contact / Propunere (Țintă: 50 contacte Iași)
            </div>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="ex. Restaurant Panoramic / Organizator Evenimente / Rol QA Remote"
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={contactType}
                onChange={(e) => setContactType(e.target.value as OutreachContact['contactType'])}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs text-[#2C241E]"
              >
                <option value="fotografie">Fotografie</option>
                <option value="qa">QA Automation</option>
                <option value="parteneriat">Parteneriat</option>
              </select>
              <input
                type="text"
                value={contactLocation}
                onChange={(e) => setContactLocation(e.target.value)}
                placeholder="Iași"
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs text-[#2C241E]"
              />
              <input
                type="number"
                min={0}
                step={100}
                value={contactVal}
                onChange={(e) => setContactVal(Number(e.target.value) || 0)}
                placeholder="RON est."
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold text-[#2C241E] tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B57F2E] py-2 text-xs font-bold text-white hover:bg-[#9B6B24]"
            >
              <Plus className="h-3.5 w-3.5" /> Înregistrează Contact (+12 Aur)
            </button>
          </form>

          {state.outreachContacts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBEA3] bg-[#FAF6EC] p-5 text-center text-xs text-[#6B5B4D]">
              Lista ta de contacte locale din Iași și aplicații QA e goală. Adaugă primele 5 contacte chiar săptămâna asta!
            </div>
          ) : (
            <div className="space-y-2">
              {state.outreachContacts.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#2C241E]">{c.name}</div>
                      <div className="text-[11px] text-[#6B5B4D]">
                        {c.contactType === 'fotografie' ? 'Fotografie' : c.contactType === 'qa' ? 'QA' : 'Parteneriat'} ·{' '}
                        {c.location}
                        {c.estimatedValueRon > 0 && ` · ~${c.estimatedValueRon.toLocaleString('ro-RO')} RON`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteOutreachContact(c.id)}
                      className="rounded p-1 text-[#9C8B7A] hover:text-[#9A3A29]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(Object.keys(STATUS_LABELS) as OutreachContact['status'][]).map((st) => {
                      const info = STATUS_LABELS[st];
                      const active = c.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateOutreachStatus(c.id, st)}
                          style={active ? { backgroundColor: info.color, color: '#fff' } : undefined}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                            active ? '' : 'bg-[#EFE7D6] text-[#5C4E42] hover:bg-[#E2D4BA]'
                          }`}
                        >
                          {info.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'treasury' && (
        <div className="space-y-3.5">
          {/* House Furnishing Fund Progress */}
          <div className="rounded-2xl border border-[#C69A52]/60 bg-gradient-to-br from-[#F7EDD8] to-[#EFE1C2] p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Home className="h-5 w-5 text-[#8A5D20]" />
                <div>
                  <div className="font-display text-sm font-bold text-[#2C241E]">Fond Mobilă & Casă Nouă</div>
                  <div className="text-[11px] text-[#6B5334] tabular-nums">
                    {city.stats.houseSavingsRon.toLocaleString('ro-RO')} /{' '}
                    {state.profile.houseFundGoalRon.toLocaleString('ro-RO')} RON
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-[#2C241E] px-2.5 py-1 text-xs font-bold text-[#F5D996] tabular-nums">
                {housePct}%
              </span>
            </div>
            <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#DFCCA7]">
              <div
                style={{ width: `${Math.max(2, housePct)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#B57F2E] to-[#355E43]"
              />
            </div>
          </div>

          {/* Mini-ERP Summary & Chart */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5">
              <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Încasări</div>
              <div className="font-display text-sm font-bold text-[#355E43] tabular-nums">
                +{erp.totalRev.toLocaleString('ro-RO')}
              </div>
            </div>
            <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5">
              <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Cheltuieli</div>
              <div className="font-display text-sm font-bold text-[#9A3324] tabular-nums">
                -{erp.totalExp.toLocaleString('ro-RO')}
              </div>
            </div>
            <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5">
              <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Profit Net</div>
              <div className="font-display text-sm font-bold text-[#2C241E] tabular-nums">
                {erp.netProfit.toLocaleString('ro-RO')}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
            <div className="mb-1.5 text-[11px] font-bold text-[#5C4E42]">Mini-ERP pe Categorii (RON)</div>
            <div className="h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={erp.chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#6B5B4D' }} width={42} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#2C241E',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#F6F1E5',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="ron" fill="#B57F2E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <form onSubmit={handleAddFinancial} className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
              <Coins className="h-4 w-4 text-[#B57F2E]" /> Înregistrează Factură / Cheltuială / Economii
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={finType}
                onChange={(e) => setFinType(e.target.value as FinancialEntry['type'])}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs font-semibold text-[#2C241E]"
              >
                <option value="venit_foto">Încasare Fotografie (+)</option>
                <option value="venit_qa">Încasare QA / IT (+)</option>
                <option value="venit_altul">Alt Venit / Proiect (+)</option>
                <option value="cheltuiala_echipament">Cheltuială Echipament (-)</option>
                <option value="cheltuiala_altul">Altă Cheltuială (-)</option>
                <option value="economii_casa">Economii Fond Casă</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={finAmount}
                onChange={(e) => setFinAmount(e.target.value)}
                placeholder="Sumă (RON)"
                className="rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E] tabular-nums"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={finDesc}
                onChange={(e) => setFinDesc(e.target.value)}
                placeholder="Descriere (ex. Obiectiv 85mm / Avans botez)..."
                className="col-span-2 rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
              />
              <input
                type="text"
                value={finInvoice}
                onChange={(e) => setFinInvoice(e.target.value)}
                placeholder="Ref/Fact."
                className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs text-[#2C241E]"
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#355E43] py-2 text-xs font-bold text-white">
              Adaugă în Mini-ERP
            </button>
          </form>

          <div className="space-y-1.5">
            {state.financialEntries.map((f) => {
              const isExpense = f.type === 'cheltuiala_echipament' || f.type === 'cheltuiala_altul';
              return (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#2C241E]">
                      {f.description} {f.invoiceRef ? <span className="text-[10px] text-[#7A6A5A]">({f.invoiceRef})</span> : null}
                    </div>
                    <div className="text-[11px] text-[#6B5B4D]">
                      {f.date} ·{' '}
                      {f.type === 'economii_casa' ? (
                        <span className="font-semibold text-[#8A5D20]">Fond Casă</span>
                      ) : isExpense ? (
                        <span className="font-semibold text-[#9A3324]">
                          {f.type === 'cheltuiala_echipament' ? 'Echipament' : 'Cheltuială'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#355E43]">
                          <Briefcase className="h-3 w-3" /> {f.type.replace('venit_', 'Venit ')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-bold tabular-nums ${isExpense ? 'text-[#9A3324]' : 'text-[#2C241E]'}`}
                    >
                      {isExpense ? '-' : '+'}
                      {f.amountRon.toLocaleString('ro-RO')} RON
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteFinancialEntry(f.id)}
                      className="p-1 text-[#9C8B7A] hover:text-[#9A3A29]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
