import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Lock,
  MailOpen,
  ScrollText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { addDaysISO, daysBetweenISO } from '../../engine/cityEngine';
import type { TimeCapsuleLetter } from '../../types/cronica';

const SEAL_STYLES: Record<
  TimeCapsuleLetter['sealColor'],
  { label: string; bg: string; ring: string; dark: string }
> = {
  crimson: { label: 'Ceară Roșie', bg: '#9B2C2C', ring: '#C54A4A', dark: '#63171B' },
  gold: { label: 'Ceară Aurie', bg: '#B5802C', ring: '#E3B65B', dark: '#734E14' },
  forest: { label: 'Ceară Alpină', bg: '#2E5B40', ring: '#538E6B', dark: '#1B3A28' },
  royal: { label: 'Ceară Albastră', bg: '#324B6B', ring: '#597CA8', dark: '#1E3047' },
};

const WaxSealEmblem: React.FC<{
  color: TimeCapsuleLetter['sealColor'];
  cracking?: boolean;
  ready?: boolean;
}> = ({ color, cracking, ready }) => {
  const s = SEAL_STYLES[color] || SEAL_STYLES.crimson;
  return (
    <div
      className={`relative flex h-14 w-14 items-center justify-center ${
        cracking ? 'animate-wax-crack' : ready ? 'animate-float-slow' : ''
      }`}
    >
      <svg viewBox="0 0 64 64" className="h-14 w-14 drop-shadow-[0_4px_6px_rgba(30,15,8,0.45)]" aria-hidden="true">
        {/* Irregular organic hand-pressed wax seal silhouette */}
        <path
          d="M32 5 C41 4, 52 9, 56 18 C61 27, 60 40, 54 48 C48 56, 38 60, 28 59 C18 58, 9 52, 6 42 C3 32, 6 20, 13 13 C19 7, 25 6, 32 5 Z"
          fill={s.bg}
          stroke={s.dark}
          strokeWidth="2"
        />
        <circle cx="32" cy="32" r="20" fill="none" stroke={s.ring} strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="32" cy="32" r="15" fill={s.dark} opacity="0.35" />
        {/* Medieval crown/crest inside seal */}
        <path
          d="M23 36 L25 26 L30 30 L32 23 L34 30 L39 26 L41 36 Z"
          fill="#F9E6BC"
          opacity="0.92"
        />
      </svg>
    </div>
  );
};

export const TimeCapsulesView: React.FC = () => {
  const { state, city, todayISO, addTimeCapsule, unsealTimeCapsule, deleteTimeCapsule } = useCronica();

  const [title, setTitle] = useState('');
  const [unlockDate, setUnlockDate] = useState(() => addDaysISO(todayISO, 180));
  const [sealColor, setSealColor] = useState<TimeCapsuleLetter['sealColor']>('crimson');
  const [body, setBody] = useState('');

  // Track which capsule is actively playing the wax-seal crack animation!
  const [crackingId, setCrackingId] = useState<string | null>(null);
  const [justOpenedId, setJustOpenedId] = useState<string | null>(null);

  const capsules = state.timeCapsules || [];

  const { readyList, sealedList, openedList } = useMemo(() => {
    const ready: TimeCapsuleLetter[] = [];
    const sealed: TimeCapsuleLetter[] = [];
    const opened: TimeCapsuleLetter[] = [];
    for (const c of capsules) {
      if (c.openedAt) opened.push(c);
      else if (c.unlockDate <= todayISO) ready.push(c);
      else sealed.push(c);
    }
    return { readyList: ready, sealedList: sealed, openedList: opened };
  }, [capsules, todayISO]);

  const handleSealLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addTimeCapsule({
      title: title.trim(),
      unlockDate: unlockDate || addDaysISO(todayISO, 30),
      body: body.trim(),
      sealColor,
    });
    setTitle('');
    setBody('');
  };

  const handleBreakSeal = (id: string) => {
    if (crackingId) return;
    setCrackingId(id);
    window.setTimeout(() => {
      unsealTimeCapsule(id);
      setCrackingId(null);
      setJustOpenedId(id);
    }, 820);
  };

  const createInstantDemoLetter = () => {
    addTimeCapsule({
      title: 'Scrisoare de Test — Desigilare Instant',
      unlockDate: todayISO,
      sealColor: 'gold',
      body: `Salut, eu cel din viitor! Aceasta este o scrisoare demonstrativă sigilată cu ceară ca să simți exact momentul în care rupi sigiliul după 6 luni sau 1 an. Când o scrii pe cea reală pe 4 ianuarie 2027, trece aici exact de ce ai pornit această schimbare și cum te simți!`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Intro Banner */}
      <div className="rounded-2xl border border-[#C8AE82] bg-gradient-to-br from-[#EFE3CC] to-[#E6D4B2] p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#8C3B2B]">
              <ScrollText className="h-3.5 w-3.5" /> Capsule ale Timpului
            </div>
            <h3 className="mt-0.5 font-display text-sm font-bold text-[#2C241E]">
              Scrisori Sigilate cu Ceară către Viitor
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#524336]">
              Scrie azi un mesaj sincer către tine peste 30 de zile, 6 luni sau 1 an. Plicul rămâne{' '}
              <strong>sigilat cu ceară</strong> până la data aleasă și păstrează amprenta orașului tău de azi ca să
              compari <em>„Tu atunci vs. Tu acum”</em>!
            </p>
          </div>
        </div>
      </div>

      {/* 1. READY TO UNSEAL (Golden Glowing Envelopes!) */}
      {readyList.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A6A2C]">
            <Sparkles className="h-4 w-4 text-[#D49A3A]" /> Gata de Desigilat ({readyList.length})
          </div>
          {readyList.map((c) => {
            const isCracking = crackingId === c.id;
            return (
              <div
                key={c.id}
                className="relative overflow-hidden rounded-2xl border-2 border-[#D49A3A] bg-gradient-to-br from-[#FBF2DC] via-[#F5E7C6] to-[#EAD7AF] p-4 shadow-md"
              >
                {/* Decorative envelope flap lines */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-10 opacity-30"
                  style={{
                    background:
                      'linear-gradient(155deg, transparent 49%, #B58E52 49.5%, #B58E52 50.5%, transparent 51%), linear-gradient(205deg, transparent 49%, #B58E52 49.5%, #B58E52 50.5%, transparent 51%)',
                  }}
                />
                <div className="relative flex items-center gap-3.5">
                  <WaxSealEmblem color={c.sealColor} cracking={isCracking} ready />
                  <div className="min-w-0 flex-1">
                    <span className="rounded-full bg-[#355E43] px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                      Deblocată · {c.unlockDate}
                    </span>
                    <h4 className="mt-1 font-display text-sm font-bold text-[#2C241E]">{c.title}</h4>
                    <div className="text-[11px] text-[#6B5B4D] tabular-nums">
                      Scrisă pe {c.writtenAt} · Atunci: TH {c.snapshot.townHallLevel} · {c.snapshot.weightKg} kg
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isCracking}
                    onClick={() => handleBreakSeal(c.id)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#8C2D25] px-4 py-2.5 text-xs font-bold text-[#FFF5E2] shadow transition hover:bg-[#73231C] active:scale-95 disabled:opacity-70"
                  >
                    <MailOpen className="h-4 w-4" />
                    {isCracking ? 'Se rupe sigiliul de ceară...' : 'Rupe Sigiliul de Ceară'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTimeCapsule(c.id)}
                    className="rounded-xl p-2 text-[#8C7B68] hover:text-[#9A3A29]"
                    aria-label="Șterge scrisoarea"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. COMPOSE NEW SEALED LETTER */}
      <form
        onSubmit={handleSealLetter}
        className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2C241E]">Sigilează o Scrisoare Nouă</span>
          {capsules.length === 0 && (
            <button
              type="button"
              onClick={createInstantDemoLetter}
              className="rounded-lg bg-[#E2D4BA] px-2 py-1 text-[10px] font-bold text-[#4E4136] hover:bg-[#D5C3A2]"
            >
              + Testează desigilarea
            </button>
          )}
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ex. De ce pornesc schimbarea pe 4 ianuarie 2027..."
          className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-semibold text-[#2C241E]"
        />

        {/* Quick Unlock Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#6B5B4D]">
            <span>Data Desigilării</span>
            <input
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              className="rounded-lg border border-[#D4C4A6] bg-white px-2 py-0.5 text-[11px] font-bold text-[#2C241E] tabular-nums"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { label: '+30 zile', date: addDaysISO(todayISO, 30) },
              { label: '4 Iul 2027 (6 Luni)', date: '2027-07-04' },
              { label: '31 Dec 2027', date: '2027-12-31' },
              { label: '+1 An', date: addDaysISO(todayISO, 365) },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setUnlockDate(p.date)}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  unlockDate === p.date
                    ? 'bg-[#2C241E] text-[#F5D692]'
                    : 'bg-[#FAF6EC] text-[#5C4E42] hover:bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Wax Seal Color Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase text-[#6B5B4D]">Sigiliu:</span>
          {(Object.keys(SEAL_STYLES) as TimeCapsuleLetter['sealColor'][]).map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setSealColor(col)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                sealColor === col
                  ? 'border-[#2C241E] bg-white text-[#2C241E] shadow-2xs'
                  : 'border-transparent bg-[#E6DAC4] text-[#5C4E42]'
              }`}
            >
              <span
                style={{ backgroundColor: SEAL_STYLES[col].bg }}
                className="h-2.5 w-2.5 rounded-full"
              />
              {SEAL_STYLES[col].label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Dragă eu din viitor, azi simt că... Îmi promit că... Unde sper să fim când rupi acest sigiliu..."
          className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 font-serif-editorial text-sm leading-relaxed text-[#2C241E]"
        />

        {/* Auto-Captured Today Snapshot Preview */}
        <div className="rounded-xl bg-[#FAF6EC] px-3 py-2 text-[10px] text-[#6B5B4D] tabular-nums">
          <strong>Amprenta salvată pe plic:</strong> TH {city.townHallLevel} ({city.townHallTitle}) ·{' '}
          {city.stats.latestWeightKg} kg · Streak {city.currentStreak}z · {city.stats.totalPagesRead} pagini citite
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#8C2D25] py-2.5 text-xs font-bold text-[#FFF5E2] shadow-xs transition hover:bg-[#73231C]"
        >
          <Lock className="h-3.5 w-3.5" /> Aplică Sigiliul de Ceară ({unlockDate})
        </button>
      </form>

      {/* 3. LOCKED / WAITING SEALED LETTERS */}
      {sealedList.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
            Sigilate în Așteptare ({sealedList.length})
          </div>
          {sealedList.map((c) => {
            const daysLeft = Math.max(1, daysBetweenISO(todayISO, c.unlockDate));
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-2xl border border-[#D4C3A3] bg-[#F5EFE0] p-3.5"
              >
                <WaxSealEmblem color={c.sealColor} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#8C3B2B] tabular-nums">
                    <Lock className="h-3 w-3" /> Se desigilează peste {daysLeft}{' '}
                    {daysLeft === 1 ? 'zi' : 'zile'}
                  </div>
                  <h4 className="truncate font-display text-sm font-bold text-[#2C241E]">{c.title}</h4>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#6B5B4D] tabular-nums">
                    <span className="inline-flex items-center gap-0.5">
                      <Calendar className="h-3 w-3" /> {c.writtenAt} → {c.unlockDate}
                    </span>
                    <span>
                      · Plic: TH {c.snapshot.townHallLevel}, {c.snapshot.weightKg} kg
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTimeCapsule(c.id)}
                  className="p-1 text-[#A49482] hover:text-[#9A3A29]"
                  aria-label="Șterge scrisoarea"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. OPENED LETTERS ARCHIVE ("Tu Atunci vs. Tu Acum") */}
      {openedList.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#355E43]">
            <CheckCircle2 className="h-4 w-4" /> Arhiva Scrisorilor Desigilate ({openedList.length})
          </div>
          {openedList.map((c) => {
            const weightDelta = Number((city.stats.latestWeightKg - c.snapshot.weightKg).toFixed(1));
            const thDelta = city.townHallLevel - c.snapshot.townHallLevel;
            return (
              <article
                key={c.id}
                className={`rounded-2xl border border-[#C8AE82] bg-[#FBF6E9] p-4 shadow-2xs ${
                  justOpenedId === c.id ? 'animate-parchment-unfold ring-2 ring-[#D8A754]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-[#E3D5BC] pb-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[#8A6228] tabular-nums">
                      Scrisă pe {c.writtenAt} · Desigilată pe {(c.openedAt || todayISO).slice(0, 10)}
                    </div>
                    <h4 className="mt-0.5 font-display text-sm font-bold text-[#2C241E]">{c.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTimeCapsule(c.id)}
                    className="p-1 text-[#A49482] hover:text-[#9A3A29]"
                    aria-label="Șterge scrisoarea"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Letter Body */}
                <p className="mt-3 whitespace-pre-wrap font-serif-editorial text-[15px] leading-relaxed text-[#332920]">
                  {c.body}
                </p>

                {/* Then vs Now Comparison Strip */}
                <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EFE6D4] p-2.5 text-center text-[10px] tabular-nums">
                  <div>
                    <div className="font-bold uppercase text-[#6B5B4D]">Orașul</div>
                    <div className="mt-0.5 font-bold text-[#2C241E]">
                      TH {c.snapshot.townHallLevel} → TH {city.townHallLevel}
                      {thDelta > 0 && <span className="ml-1 text-[#355E43]">(+{thDelta})</span>}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold uppercase text-[#6B5B4D]">Greutate</div>
                    <div className="mt-0.5 font-bold text-[#2C241E]">
                      {c.snapshot.weightKg} → {city.stats.latestWeightKg} kg
                      {weightDelta !== 0 && (
                        <span className={`ml-1 ${weightDelta < 0 ? 'text-[#355E43]' : 'text-[#8A5434]'}`}>
                          ({weightDelta > 0 ? `+${weightDelta}` : weightDelta})
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold uppercase text-[#6B5B4D]">Pagini Citite</div>
                    <div className="mt-0.5 font-bold text-[#2C241E]">
                      {c.snapshot.totalPagesRead} → {city.stats.totalPagesRead}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
