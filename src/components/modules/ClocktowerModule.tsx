import React, { useMemo, useState } from 'react';
import { Check, Moon, PhoneOff, Sparkles, Star, Sun } from 'lucide-react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';

function calcDurationHours(bed: string, wake: string): number {
  const [bh, bm] = bed.split(':').map(Number);
  const [wh, wm] = wake.split(':').map(Number);
  if (Number.isNaN(bh) || Number.isNaN(wh)) return 8;
  let start = bh * 60 + (bm || 0);
  let end = wh * 60 + (wm || 0);
  if (end <= start) end += 24 * 60;
  return Number(((end - start) / 60).toFixed(1));
}

function shiftTimeStr(hhmm: string, deltaMin: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h || 6) * 60 + (m || 0) + deltaMin) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export const ClocktowerModule: React.FC = () => {
  const { state, city, todayISO, todayLog, updateDailyLog, toggleHabit, updateProfile } = useCronica();

  const targetWake = state.profile.targetWakeTime || '06:30';
  const sleepPlan = useMemo(() => {
    const bedtimeTarget = shiftTimeStr(targetWake, -8 * 60);
    const readingTime = shiftTimeStr(bedtimeTarget, -30);
    const phoneAwayTime = shiftTimeStr(bedtimeTarget, -45);
    const lastMealTime = shiftTimeStr(bedtimeTarget, -150);
    return { bedtimeTarget, readingTime, phoneAwayTime, lastMealTime };
  }, [targetWake]);

  const [bedtime, setBedtime] = useState(todayLog.sleepBedtime || sleepPlan.bedtimeTarget);
  const [waketime, setWaketime] = useState(todayLog.sleepWaketime || targetWake);
  const [quality, setQuality] = useState(todayLog.sleepQuality || 4);
  const [energy, setEnergy] = useState(todayLog.energyScore || 7);
  const [socialFreeHrs, setSocialFreeHrs] = useState(todayLog.socialMediaFreeHours || 3);

  const previewHours = calcDurationHours(bedtime, waketime);

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    updateDailyLog(
      {
        sleepBedtime: bedtime,
        sleepWaketime: waketime,
        sleepHours: previewHours,
        sleepQuality: quality,
        energyScore: energy,
        socialMediaFreeHours: socialFreeHrs,
      },
      todayISO
    );
  };

  const sleepChartData = useMemo(() => {
    return Object.values(state.dailyLogs)
      .filter((l) => l.sleepHours && l.sleepHours > 0)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((l) => ({
        date: l.date.slice(5),
        ore: l.sleepHours,
        energie: l.energyScore || 0,
      }));
  }, [state.dailyLogs]);

  return (
    <div className="space-y-4">
      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Medie Somn</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#2C241E] tabular-nums">
            {city.stats.avgSleepHours > 0 ? `${city.stats.avgSleepHours}h` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Țintă Somn</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#695A82] tabular-nums">8–9h</div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Energie Azi</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#355E43] tabular-nums">
            {todayLog.energyScore ? `${todayLog.energyScore}/10` : '—'}
          </div>
        </div>
      </div>

      {/* INTERACTIVE SLEEP LADDER & TONIGHT'S WIND-DOWN COACH */}
      <div className="rounded-2xl border-2 border-[#695A82]/45 bg-gradient-to-br from-[#231D2D] to-[#1A1624] p-3.5 text-[#F6ECE0] shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#CBB8E6]">
              Scara de Somn · Programul Tău de Diseară
            </div>
            <div className="mt-0.5 text-xs text-[#DFD4EE]">
              Alege treapta de trezire (coboară cu 30m la fiecare 3–4 zile):
            </div>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {['07:30', '07:00', '06:30', '06:00'].map((wk) => (
            <button
              key={wk}
              type="button"
              onClick={() => {
                updateProfile({ targetWakeTime: wk });
                setWaketime(wk);
                setBedtime(shiftTimeStr(wk, -8 * 60));
              }}
              className={`rounded-xl py-1.5 text-xs font-bold tabular-nums transition ${
                targetWake === wk
                  ? 'bg-[#D8A754] text-[#1D150D]'
                  : 'bg-white/10 text-[#E5DAF5] hover:bg-white/20'
              }`}
            >
              {wk}
            </button>
          ))}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
          <div className="rounded-xl bg-white/8 px-2.5 py-2">
            <div className="text-[9px] uppercase text-[#BDAED4]">Ultima masă (-2.5h)</div>
            <div className="font-display text-sm font-bold text-[#F5D692]">{sleepPlan.lastMealTime}</div>
          </div>
          <div className="rounded-xl bg-white/8 px-2.5 py-2">
            <div className="text-[9px] uppercase text-[#BDAED4]">Telefon în altă cameră</div>
            <div className="font-display text-sm font-bold text-[#F4B48C]">{sleepPlan.phoneAwayTime}</div>
          </div>
          <div className="rounded-xl bg-white/8 px-2.5 py-2">
            <div className="text-[9px] uppercase text-[#BDAED4]">Îngrijire + 15m Citit</div>
            <div className="font-display text-sm font-bold text-[#9ECAE6]">{sleepPlan.readingTime}</div>
          </div>
          <div className="rounded-xl bg-white/8 px-2.5 py-2">
            <div className="text-[9px] uppercase text-[#BDAED4]">Somn (8h → {targetWake})</div>
            <div className="font-display text-sm font-bold text-[#8CE0B3]">{sleepPlan.bedtimeTarget}</div>
          </div>
        </div>
      </div>

      {/* Sleep & Energy Logger */}
      <form onSubmit={handleSaveSleep} className="space-y-3 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
        <div className="flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-[#2C241E]">
            <Moon className="h-4 w-4 text-[#695A82]" /> Jurnal Somn & Energie ({todayISO})
          </h4>
          <span className="rounded-full bg-[#ECE5F4] px-2.5 py-0.5 text-xs font-bold text-[#52436B] tabular-nums">
            {previewHours} ore
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-[11px] font-semibold text-[#5C4E42]">Ora culcare</span>
            <input
              type="time"
              value={bedtime}
              onChange={(e) => setBedtime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-[#5C4E42]">Ora trezire</span>
            <input
              type="time"
              value={waketime}
              onChange={(e) => setWaketime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
            />
          </label>
        </div>

        {/* Sleep Quality Stars */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#5C4E42]">Calitatea somnului:</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQuality(n)}
                className="p-1"
                aria-label={`${n} stele`}
              >
                <Star
                  className={`h-5 w-5 ${
                    n <= quality ? 'fill-[#D49B42] text-[#B37E29]' : 'text-[#CFC2AC]'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Energy Slider 1-10 */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#5C4E42]">Energie dimineața (1–10):</span>
            <strong className="text-[#2C241E] tabular-nums">{energy} / 10</strong>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={energy}
            onChange={(e) => setEnergy(Number(e.target.value))}
            className="mt-1 w-full accent-[#695A82]"
          />
        </div>

        {/* Social Media Free Hours */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#5C4E42]">Ore fără social media (blocuri focus):</span>
            <strong className="text-[#355E43] tabular-nums">{socialFreeHrs} ore</strong>
          </div>
          <input
            type="range"
            min={0}
            max={16}
            step={0.5}
            value={socialFreeHrs}
            onChange={(e) => setSocialFreeHrs(Number(e.target.value))}
            className="mt-1 w-full accent-[#355E43]"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-[#5E5075] py-2.5 text-xs font-bold text-white transition hover:bg-[#4D4062]"
        >
          Salvează Somnul & Energia
        </button>
      </form>

      {/* Digital Detox & Evening Care Anchors */}
      <div className="space-y-2">
        <h4 className="px-1 font-display text-xs font-bold uppercase text-[#5C4E42]">
          Ancore Detox & Îngrijire Azi
        </h4>
        {[
          {
            id: 'airplane_morning' as const,
            title: 'Mod Avion până la 07:30 + lumină naturală',
            icon: Sun,
          },
          {
            id: 'phone_away_evening' as const,
            title: 'Telefon la încărcat în altă cameră la 21:30',
            icon: PhoneOff,
          },
          {
            id: 'evening_skincare' as const,
            title: 'Spălat pe față, dinți & cremă hidratantă (21:35)',
            icon: Sparkles,
          },
        ].map((item) => {
          const Icon = item.icon;
          const done = Boolean(todayLog.habits[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleHabit(item.id, todayISO)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                done ? 'border-[#355E43]/45 bg-[#E3ECDF]' : 'border-[#D8CAB0] bg-[#FAF6EC]'
              }`}
            >
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                  done ? 'border-[#355E43] bg-[#355E43] text-white' : 'border-[#B6A58A] bg-white'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : <Icon className="h-3.5 w-3.5 text-[#695A82]" />}
              </div>
              <span className={`text-xs font-semibold ${done ? 'text-[#264631] line-through' : 'text-[#2C241E]'}`}>
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sleep Chart */}
      {sleepChartData.length >= 2 && (
        <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
          <div className="mb-2 text-xs font-bold text-[#2C241E]">Ultimele nopți (Țintă: 8 ore)</div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepChartData}>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#6B5B4D' }} width={28} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2C241E',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#F6F1E5',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine y={8} stroke="#355E43" strokeDasharray="3 3" />
                <Bar dataKey="ore" fill="#695A82" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Sleep Transition Protocol (Chapter 6) */}
      <div className="rounded-2xl border border-[#C69A52]/50 bg-[#F7EDD8] p-3.5 text-xs leading-relaxed text-[#4C3A21]">
        <strong>Protocol de tranziție a somnului:</strong> Dacă acum te culci la 01:00–02:00, nu forța 06:00 din prima
        zi! Începe la 07:30 și coboară culcarea + trezirea cu câte <strong>30 minute la fiecare 3–4 zile</strong> până te
        stabilizezi natural la 22:00–06:00 (8 ore reale).
      </div>
    </div>
  );
};
