import React, { useEffect, useState } from 'react';
import { Activity, Check, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import type { DailyLog } from '../../types/cronica';

const QUICK_DAY_TAGS = [
  'productiv',
  'sală bună',
  'cu iubita',
  'facultate',
  'foto',
  'fără stres',
  'somn bun',
  'obosit',
  'plimbare',
  'focus maxim',
];

interface DailyTelemetryCardProps {
  selectedDate: string;
  log: DailyLog;
}

export const DailyTelemetryCard: React.FC<DailyTelemetryCardProps> = ({ selectedDate, log }) => {
  const { updateDailyLog, logActivityEvent } = useCronica();
  const [expanded, setExpanded] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Local form mirrors log for smooth slider & numeric input without spamming IndexedDB per keystroke
  const [energy, setEnergy] = useState<number>(log.energyScore ?? 7);
  const [mood, setMood] = useState<number>(log.moodScore ?? 7);
  const [stress, setStress] = useState<number>(log.stressScore ?? 4);
  const [backPain, setBackPain] = useState<number>(log.backPainScore ?? 2);
  const [kneeComfort, setKneeComfort] = useState<number>(log.kneeComfortScore ?? 8);
  const [digestion, setDigestion] = useState<number>(log.digestionScore ?? 8);
  const [stepsCount, setStepsCount] = useState<string>(log.stepsCount ? String(log.stepsCount) : '');
  const [screenTimeMin, setScreenTimeMin] = useState<string>(
    log.screenTimeMin !== undefined ? String(log.screenTimeMin) : ''
  );
  const [sunlightMin, setSunlightMin] = useState<string>(
    log.sunlightMin !== undefined ? String(log.sunlightMin) : ''
  );
  const [caloriesEst, setCaloriesEst] = useState<string>(log.caloriesEst ? String(log.caloriesEst) : '');
  const [proteinGrams, setProteinGrams] = useState<string>(log.proteinGrams ? String(log.proteinGrams) : '');
  const [satFatGrams, setSatFatGrams] = useState<string>(
    log.saturatedFatGrams !== undefined ? String(log.saturatedFatGrams) : ''
  );
  const [caffeineCups, setCaffeineCups] = useState<string>(
    log.caffeineCups !== undefined ? String(log.caffeineCups) : ''
  );
  const [locationTag, setLocationTag] = useState<string>(log.locationTag || '');
  const [dayTags, setDayTags] = useState<string[]>(log.dayTags || []);

  useEffect(() => {
    setEnergy(log.energyScore ?? 7);
    setMood(log.moodScore ?? 7);
    setStress(log.stressScore ?? 4);
    setBackPain(log.backPainScore ?? 2);
    setKneeComfort(log.kneeComfortScore ?? 8);
    setDigestion(log.digestionScore ?? 8);
    setStepsCount(log.stepsCount ? String(log.stepsCount) : '');
    setScreenTimeMin(log.screenTimeMin !== undefined ? String(log.screenTimeMin) : '');
    setSunlightMin(log.sunlightMin !== undefined ? String(log.sunlightMin) : '');
    setCaloriesEst(log.caloriesEst ? String(log.caloriesEst) : '');
    setProteinGrams(log.proteinGrams ? String(log.proteinGrams) : '');
    setSatFatGrams(log.saturatedFatGrams !== undefined ? String(log.saturatedFatGrams) : '');
    setCaffeineCups(log.caffeineCups !== undefined ? String(log.caffeineCups) : '');
    setLocationTag(log.locationTag || '');
    setDayTags(log.dayTags || []);
    setSavedNotice(false);
  }, [selectedDate, log.updatedAt]);

  const toggleTag = (tag: string) => {
    setDayTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const stepsNum = stepsCount ? Math.max(0, Math.round(Number(stepsCount))) : undefined;
    const screenNum = screenTimeMin !== '' ? Math.max(0, Math.round(Number(screenTimeMin))) : undefined;
    const sunNum = sunlightMin !== '' ? Math.max(0, Math.round(Number(sunlightMin))) : undefined;
    const kcalNum = caloriesEst ? Math.max(0, Math.round(Number(caloriesEst))) : undefined;
    const protNum = proteinGrams ? Math.max(0, Math.round(Number(proteinGrams))) : undefined;
    const satNum = satFatGrams !== '' ? Math.max(0, Number(satFatGrams)) : undefined;
    const caffNum = caffeineCups !== '' ? Math.max(0, Math.round(Number(caffeineCups))) : undefined;

    updateDailyLog(
      {
        energyScore: energy,
        moodScore: mood,
        stressScore: stress,
        backPainScore: backPain,
        kneeComfortScore: kneeComfort,
        digestionScore: digestion,
        stepsCount: stepsNum,
        stepsKm: stepsNum ? Number((stepsNum * 0.00075).toFixed(1)) : log.stepsKm,
        screenTimeMin: screenNum,
        sunlightMin: sunNum,
        caloriesEst: kcalNum,
        proteinGrams: protNum,
        saturatedFatGrams: satNum,
        caffeineCups: caffNum,
        locationTag: locationTag.trim() || undefined,
        dayTags,
      },
      selectedDate
    );

    logActivityEvent({
      category: 'telemetry',
      action: 'daily_telemetry_saved',
      label: `Telemetrie zilnică: Energie ${energy}/10 · Spate ${backPain}/10 · Stres ${stress}/10`,
      date: selectedDate,
      valueNum: energy,
      unit: '/10',
      xpDelta: 10,
      meta: {
        mood,
        stress,
        backPain,
        kneeComfort,
        digestion,
        ...(stepsNum !== undefined ? { steps: stepsNum } : {}),
        ...(screenNum !== undefined ? { screenMin: screenNum } : {}),
      },
    });

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const hasSavedTelemetry =
    log.moodScore !== undefined ||
    log.backPainScore !== undefined ||
    log.stressScore !== undefined ||
    log.stepsCount !== undefined ||
    log.screenTimeMin !== undefined;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D4B883] bg-[#F5EDDC]">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left transition hover:bg-[#EFE3CA]"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
            <Activity className="h-4 w-4 text-[#B57F2E]" />
            <span>Check-in Telemetrie & Stare (15s)</span>
            {hasSavedTelemetry && (
              <span className="rounded-full bg-[#355E43] px-1.5 py-0.5 text-[9px] font-bold text-white">
                Bifat ✓
              </span>
            )}
          </div>
          <div className="mt-0.5 truncate text-[10.5px] text-[#6B5B4D] tabular-nums">
            {hasSavedTelemetry
              ? `Energie ${log.energyScore ?? '—'} · Spate ${log.backPainScore ?? '—'} · Genunchi ${log.kneeComfortScore ?? '—'} · Stres ${log.stressScore ?? '—'}${log.stepsCount ? ` · ${log.stepsCount.toLocaleString('ro-RO')} pași` : ''}`
              : 'Moral, stres, durere spate, genunchi, digestie, pași & telefon → intră în graficele lunare!'}
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[#6B5B4D]" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#6B5B4D]" />
        )}
      </button>

      {expanded && (
        <form onSubmit={handleSave} className="space-y-3 border-t border-[#DFD2BA] bg-[#FAF6EC] p-3.5">
          {/* 6 Quantified-Self Sliders */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              { label: 'Energie', val: energy, set: setEnergy, min: 1, max: 10, hint: '10 = plin de viață', accent: '#C48A2B' },
              { label: 'Moral / Stare', val: mood, set: setMood, min: 1, max: 10, hint: '10 = super bine', accent: '#355E43' },
              { label: 'Stres (↓ mai bine)', val: stress, set: setStress, min: 1, max: 10, hint: '1 = zen total', accent: '#A63A2B' },
              { label: 'Durere Spate (↓)', val: backPain, set: setBackPain, min: 0, max: 10, hint: '0 = zero durere!', accent: '#D46A34' },
              { label: 'Confort Genunchi', val: kneeComfort, set: setKneeComfort, min: 1, max: 10, hint: '10 = rotule 100% stabile', accent: '#486B82' },
              { label: 'Confort Digestiv', val: digestion, set: setDigestion, min: 1, max: 10, hint: '10 = zero balonare', accent: '#6E8F43' },
            ].map((s) => (
              <label key={s.label} className="block rounded-xl border border-[#E5DAC5] bg-white p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#2C241E]">
                  <span>{s.label}</span>
                  <span style={{ color: s.accent }} className="font-display text-xs tabular-nums">
                    {s.val}/{s.max}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="mt-1 w-full accent-[#B57F2E]"
                />
                <div className="text-[9.5px] text-[#7D6C5A]">{s.hint}</div>
              </label>
            ))}
          </div>

          {/* Numeric Daily Metrics (Steps, Screen Time, Sunlight, Caffeine) */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Pași reali</span>
              <input
                type="number"
                min={0}
                max={60000}
                step={250}
                value={stepsCount}
                onChange={(e) => setStepsCount(e.target.value)}
                placeholder="ex. 8500"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Telefon (min)</span>
              <input
                type="number"
                min={0}
                max={900}
                step={10}
                value={screenTimeMin}
                onChange={(e) => setScreenTimeMin(e.target.value)}
                placeholder="ex. 90"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Afară (min)</span>
              <input
                type="number"
                min={0}
                max={600}
                step={5}
                value={sunlightMin}
                onChange={(e) => setSunlightMin(e.target.value)}
                placeholder="ex. 30"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Cafea/Ceai</span>
              <input
                type="number"
                min={0}
                max={12}
                value={caffeineCups}
                onChange={(e) => setCaffeineCups(e.target.value)}
                placeholder="ex. 2"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
          </div>

          {/* Optional Nutrition Macros & Location */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Kcal est.</span>
              <input
                type="number"
                min={0}
                max={6000}
                step={50}
                value={caloriesEst}
                onChange={(e) => setCaloriesEst(e.target.value)}
                placeholder="2050"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Proteină (g)</span>
              <input
                type="number"
                min={0}
                max={350}
                value={proteinGrams}
                onChange={(e) => setProteinGrams(e.target.value)}
                placeholder="155"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Gr. sat. (g)</span>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={satFatGrams}
                onChange={(e) => setSatFatGrams(e.target.value)}
                placeholder="<15"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-bold text-[#5C4E42]">Locație</span>
              <input
                type="text"
                value={locationTag}
                onChange={(e) => setLocationTag(e.target.value)}
                placeholder="Iași — Acasă"
                className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-semibold"
              />
            </label>
          </div>

          {/* 1-Tap Day Tags for Future Correlation Analytics */}
          <div>
            <div className="mb-1 text-[10px] font-bold uppercase text-[#6B5B4D]">
              Etichete rapide ale zilei (pentru corelații & statistici viitoare)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_DAY_TAGS.map((tag) => {
                const active = dayTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                      active
                        ? 'bg-[#355E43] text-white'
                        : 'border border-[#D4C4A6] bg-white text-[#5C4E42] hover:bg-[#EFE7D6]'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B57F2E] py-2.5 text-xs font-bold text-white transition hover:bg-[#996820] active:scale-[0.99]"
          >
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" /> Telemetrie salvată în Baza de Date (+10 XP)!
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Salvează Telemetria Zilei ({selectedDate})
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};
