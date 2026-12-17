import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  Play,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { DAILY_HABITS, MODULAR_DAY_ARCHITECTURE, PREP_CHECKLIST_ITEMS } from '../../data/biblia2027';
import { addDaysISO, isDaySuccessful } from '../../engine/cityEngine';
import { getYearlyCoachStatus } from '../../engine/fitnessCoachEngine';
import { playGentleChime } from '../../lib/chime';
import type { BuildingId } from '../../types/cronica';
import { CampaignsView } from '../CampaignsView';
import { DailyTelemetryCard } from '../citadel/DailyTelemetryCard';

export const CitadelModule: React.FC<{ onNavigateBuilding?: (id: BuildingId) => void }> = ({
  onNavigateBuilding,
}) => {
  const {
    state,
    city,
    todayISO,
    todayLog,
    getLogForDate,
    toggleHabit,
    setPlanMode,
    addWater,
    togglePrepChecklist,
  } = useCronica();

  const [activeTab, setActiveTab] = useState<'checklist' | 'campaigns' | 'challenge' | 'orar' | 'pregatire'>('checklist');
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // 5-Minute Anti-Inertia Starter Timer ("N-am chef? Doar 5 minute!")
  const [fiveMinLeft, setFiveMinLeft] = useState(0);
  const [fiveMinDone, setFiveMinDone] = useState(false);

  useEffect(() => {
    if (fiveMinLeft <= 0) return;
    const id = window.setInterval(() => {
      setFiveMinLeft((s) => {
        if (s <= 1) {
          playGentleChime('complete');
          setFiveMinDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [fiveMinLeft]);

  const fitnessCoach = useMemo(() => getYearlyCoachStatus(state, todayISO), [state, todayISO]);

  // Smart Time-Aware "What Should I Do RIGHT NOW?" Coach
  const liveCoachRecommendation = useMemo(() => {
    const h = new Date().getHours();
    if (!todayLog.habits.water_morning && h < 11) {
      return {
        title: 'Bea 500 ml apă + 10 min Spate',
        detail: 'Ancora de dimineață trezește digestia, coloana și energia fără telefon!',
        ctaLabel: 'Pornește Ghidul 10m Spate',
        target: 'barracks' as BuildingId,
        microTask: '5 minute: bea 500 ml apă și fă primele 10 repetări de Cat-Cow.',
      };
    }
    if (!todayLog.habits.back_routine && h < 14) {
      return {
        title: 'Rutina de 10 minute pentru spate',
        detail: 'Îți ține coloana fără dureri și îți pregătește postura pentru toată ziua.',
        ctaLabel: 'Pornește Ghidul Live',
        target: 'barracks' as BuildingId,
        microTask: '5 minute: Cat-Cow + Open Books + Glute Bridge pe covor.',
      };
    }
    if (!todayLog.habits.deep_work && h >= 9 && h < 19) {
      return {
        title: 'Bloc de Deep Work (Fotografie / QA / Carieră)',
        detail: 'Motivația vine după primele 10 minute. Pornește cronometrul în Ghildă fără telefon lângă tine!',
        ctaLabel: 'Deschide Ghilda (Timer)',
        target: 'guild' as BuildingId,
        microTask: '5 minute: trimite UN SINGUR mesaj la o locație foto din Iași sau 1 aplicație QA.',
      };
    }
    if (!todayLog.habits.workout_cardio && h >= 10 && h < 20 && fitnessCoach.todayTemplate) {
      return {
        title: `Antrenamentul de azi: ${fitnessCoach.todayTemplate.title.split('—')[0].trim()}`,
        detail: `Săpt. ${fitnessCoach.weekNumber}/52 (${fitnessCoach.phase.shortTitle}) · ~${fitnessCoach.todayTemplate.durationMin} min. Termină înainte de 19:30!`,
        ctaLabel: 'Deschide Antrenorul Live',
        target: 'barracks' as BuildingId,
        microTask: '5 minute: pune-ți echipamentul și fă 1 serie ușoară de încălzire.',
      };
    }
    if (todayLog.waterMl < 2500 && h < 20) {
      return {
        title: `Mai ai ${((2500 - todayLog.waterMl) / 1000).toFixed(1)} L de apă până la 20:00`,
        detail: 'Hidratarea constantă protejează tranzitul intestinal și te ajută la fibrele solubile.',
        ctaLabel: 'Deschide Fântâna',
        target: 'apothecary' as BuildingId,
        microTask: '5 minute: bea un pahar mare de 500 ml chiar acum și bifează masa următoare.',
      };
    }
    if (!todayLog.habits.reading_15min) {
      return {
        title: '15–20 min Lectură cu Cronometru',
        detail: 'Ancora de seară: lasă telefonul departe de pat și deschide cartea fizică.',
        ctaLabel: 'Pornește Timer Lectură',
        target: 'library' as BuildingId,
        microTask: '5 minute: deschide cartea și citește doar 3 pagini cu timer-ul pornit.',
      };
    }
    return {
      title: 'Zi câștigată! Pregătește un somn de 8 ore',
      detail: 'Ai bifat ancorele principale de azi. Verifică ora de culcare în Turnul cu Ceas.',
      ctaLabel: 'Turnul cu Ceas',
      target: 'clocktower' as BuildingId,
      microTask: '5 minute: spală-te pe față & dinți, pune crema și pregătește apa pe mâine dimineață.',
    };
  }, [todayLog, fitnessCoach]);

  const log = getLogForDate(selectedDate);
  const completedCount = DAILY_HABITS.filter((h) => log.habits[h.id]).length;
  const dayOk = isDaySuccessful(log);
  const targetMin = log.planMode === 'B' ? 3 : 6;

  // 30-day challenge calendar cells starting at profile.challengeStartDate
  const challengeDays = useMemo(() => {
    const start = state.profile.challengeStartDate;
    return Array.from({ length: 30 }, (_, idx) => {
      const date = addDaysISO(start, idx);
      const dLog = state.dailyLogs[date];
      const count = dLog ? DAILY_HABITS.filter((h) => dLog.habits[h.id]).length : 0;
      const success = isDaySuccessful(dLog);
      return {
        dayNum: idx + 1,
        date,
        count,
        success,
        planMode: dLog?.planMode,
        isToday: date === todayISO,
        isFuture: date > todayISO,
      };
    });
  }, [state.profile.challengeStartDate, state.dailyLogs, todayISO]);

  const segments: { key: 'dimineata' | 'zi' | 'seara'; label: string; time: string }[] = [
    { key: 'dimineata', label: 'Ancora de Dimineață', time: '06:00 – 07:30' },
    { key: 'zi', label: 'Blocurile Zilei', time: '07:30 – 20:00' },
    { key: 'seara', label: 'Ancora de Seară', time: '21:30 – 22:30' },
  ];

  const prepDoneCount = PREP_CHECKLIST_ITEMS.filter((p) => state.profile.prepChecklist[p.id]).length;

  return (
    <div className="space-y-4">
      {/* Citadel Sub-Navigation */}
      <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {[
          { id: 'checklist', label: 'Azi (11)' },
          { id: 'campaigns', label: 'Campanii' },
          { id: 'challenge', label: '30 Zile' },
          { id: 'orar', label: 'Orar' },
          { id: 'pregatire', label: `Start` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`rounded-lg px-1.5 py-2 text-[11px] font-bold transition ${
              activeTab === tab.id
                ? 'bg-[#2C241E] text-[#F6ECE0] shadow-sm'
                : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'campaigns' && <CampaignsView />}

      {activeTab === 'checklist' && (
        <div className="space-y-3.5">
          {/* ACTIVE "CE FAC CHIAR ACUM?" COACH + 5-MINUTE ANTI-INERTIA STARTER */}
          {selectedDate === todayISO && (
            <div className="rounded-2xl border-2 border-[#C8AE82] bg-gradient-to-br from-[#2B2016] via-[#34261B] to-[#231B14] p-3.5 text-[#F6ECE0] shadow-md">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F2CA7A]">
                  <Zap className="h-3.5 w-3.5" /> Ce faci chiar acum
                </span>
                <span className="text-[10px] font-semibold text-[#CBB89E]">Antrenor Live</span>
              </div>
              <h4 className="mt-1 font-display text-sm font-bold text-[#FFF6E6]">
                {liveCoachRecommendation.title}
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-[#E5D7C2]">
                {liveCoachRecommendation.detail}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-2">
                {onNavigateBuilding && (
                  <button
                    type="button"
                    onClick={() => onNavigateBuilding(liveCoachRecommendation.target)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D8A754] px-3 py-2 text-xs font-extrabold text-[#1E150D] transition hover:bg-[#E5B869]"
                  >
                    {liveCoachRecommendation.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {fiveMinLeft > 0 ? (
                  <button
                    type="button"
                    onClick={() => setFiveMinLeft(0)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#355E43] px-3 py-2 text-xs font-bold text-white tabular-nums"
                  >
                    <Clock className="h-3.5 w-3.5 animate-pulse" />
                    {Math.floor(fiveMinLeft / 60)}:{String(fiveMinLeft % 60).padStart(2, '0')} · Oprește
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFiveMinDone(false);
                      setFiveMinLeft(5 * 60);
                      playGentleChime('step');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-[#FFF4DE] hover:bg-white/20"
                    title="Regula celor 5 minute: învinge inerția!"
                  >
                    <Play className="h-3 w-3 fill-current" /> N-am chef (5m)
                  </button>
                )}
              </div>

              {(fiveMinLeft > 0 || fiveMinDone) && (
                <div className="mt-2 rounded-xl bg-black/30 px-3 py-2 text-[11px] text-[#E9DBC5]">
                  {fiveMinDone ? (
                    <strong className="text-[#8CE0B3]">
                      ✓ Ai trecut pragul de 5 minute! Inerția a dispărut — continuă cât simți sau oprește-te mândru!
                    </strong>
                  ) : (
                    <span>
                      <strong>Micro-misiune (5 min):</strong> {liveCoachRecommendation.microTask}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Date Selector & Plan A/B Switch */}
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => addDaysISO(d, -1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4C4A6] bg-[#F7F2E7] text-[#3E3228] hover:bg-[#E7DBC5]"
                  aria-label="Ziua anterioară"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="px-2 text-center">
                  <div className="text-xs font-bold text-[#2C241E] tabular-nums">
                    {selectedDate === todayISO ? 'Astăzi' : selectedDate}
                  </div>
                  <div className="text-[10px] text-[#6B5B4D] tabular-nums">{selectedDate}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
                  disabled={selectedDate >= todayISO}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4C4A6] bg-[#F7F2E7] text-[#3E3228] hover:bg-[#E7DBC5] disabled:opacity-40"
                  aria-label="Ziua următoare"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Plan A / Plan B Toggle */}
              <div className="flex items-center rounded-xl border border-[#D4C4A6] bg-[#F7F2E7] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPlanMode('A', selectedDate)}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    log.planMode === 'A'
                      ? 'bg-[#355E43] text-[#F6F1E5]'
                      : 'text-[#5C4E42] hover:text-[#2C241E]'
                  }`}
                >
                  Plan A
                </button>
                <button
                  type="button"
                  onClick={() => setPlanMode('B', selectedDate)}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    log.planMode === 'B'
                      ? 'bg-[#A97A38] text-[#FFF9EE]'
                      : 'text-[#5C4E42] hover:text-[#2C241E]'
                  }`}
                >
                  Plan B (Zi grea)
                </button>
              </div>
            </div>

            {log.planMode === 'B' && (
              <p className="mt-2.5 rounded-xl bg-[#E8D8BC]/80 px-3 py-2 text-xs leading-relaxed text-[#4E3C26]">
                <strong>Regula Planului B activă:</strong> Într-o zi ruptă de oboseală nu rupi lanțul. Fă minimul
                (15 min spate + 20 min mers, 2 pagini citite, 20 min Deep Work) — bifează 3+ obiceiuri și ziua e câștigată!
              </p>
            )}

            {/* Daily Completion Progress Bar */}
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#3C3026]">
                Progres zilnic: <strong className="tabular-nums">{completedCount} / 11</strong> obiceiuri
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  dayOk ? 'bg-[#355E43] text-[#F4EFE4]' : 'bg-[#DFD2BA] text-[#5C4E42]'
                }`}
              >
                {dayOk ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Zi reușită!
                  </>
                ) : (
                  `Minim ${targetMin} pt. streak`
                )}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#DDD0B6]">
              <div
                style={{ width: `${Math.round((completedCount / 11) * 100)}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  dayOk ? 'bg-[#355E43]' : 'bg-[#B67E36]'
                }`}
              />
            </div>

            {/* Quick Hydration Tap Bar */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#CFC1A4] bg-[#F7F2E7] px-3 py-2">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-[#3A6F8F]" />
                <div>
                  <div className="text-xs font-bold text-[#2C241E] tabular-nums">
                    Apă: {(log.waterMl / 1000).toFixed(2)} / 2.75 L
                  </div>
                  <div className="text-[10px] text-[#6B5B4D]">Esențial pt. fibre & tranzit</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addWater(250, selectedDate)}
                  className="rounded-lg bg-[#3D6B82] px-2.5 py-1.5 text-xs font-bold text-white transition active:scale-95"
                >
                  +250 ml
                </button>
                <button
                  type="button"
                  onClick={() => addWater(500, selectedDate)}
                  className="rounded-lg bg-[#2C5266] px-2.5 py-1.5 text-xs font-bold text-white transition active:scale-95"
                >
                  +500 ml
                </button>
              </div>
            </div>
          </div>

          {/* 11 Habits Grouped by Day Segment */}
          {segments.map((seg) => {
            const list = DAILY_HABITS.filter((h) => h.segment === seg.key);
            return (
              <div key={seg.key} className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                    {seg.label}
                  </h4>
                  <span className="text-[11px] text-[#7A6A5A] tabular-nums">{seg.time}</span>
                </div>
                <div className="space-y-1.5">
                  {list.map((habit) => {
                    const checked = Boolean(log.habits[habit.id]);
                    const resBadge =
                      habit.resource === 'wood'
                        ? 'Lemn'
                        : habit.resource === 'stone'
                          ? 'Piatră'
                          : habit.resource === 'gold'
                            ? 'Aur'
                            : 'Perg.';
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => toggleHabit(habit.id, selectedDate)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                          checked
                            ? 'border-[#355E43]/45 bg-[#E3ECDF]'
                            : 'border-[#D8CAB0] bg-[#FAF6EC] hover:border-[#B69868]'
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            checked
                              ? 'border-[#355E43] bg-[#355E43] text-white'
                              : 'border-[#B6A58A] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm font-medium leading-snug ${
                              checked ? 'text-[#264631] line-through opacity-85' : 'text-[#2C241E]'
                            }`}
                          >
                            {habit.order}. {habit.title}
                          </div>
                          {log.planMode === 'B' && (
                            <div className="mt-0.5 text-[11px] font-medium text-[#8C6126]">{habit.planB}</div>
                          )}
                        </div>
                        <span className="shrink-0 rounded-md bg-[#E8DEC8] px-1.5 py-0.5 text-[10px] font-bold text-[#6A553B] tabular-nums">
                          +{habit.rewardAmount} {resBadge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* v7.0 Quantified-Self Daily Telemetry Check-in (15s) */}
          <DailyTelemetryCard selectedDate={selectedDate} log={log} />
        </div>
      )}

      {activeTab === 'challenge' && (
        <div className="space-y-3.5">
          {/* Streak & Never Twice In A Row Banner */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A5629]">
                <Flame className="h-4 w-4 text-[#C66331]" /> Streak Curent
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-[#2C241E] tabular-nums">
                {city.currentStreak} zile
              </div>
              <div className="text-[11px] text-[#6B5B4D]">Record: {city.bestStreak} zile</div>
            </div>
            <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#355E43]">
                <Shield className="h-4 w-4 text-[#355E43]" /> Challenge 30 Zile
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-[#2C241E] tabular-nums">
                {city.stats.challengeDaysCompleted} / 30
              </div>
              <div className="text-[11px] text-[#6B5B4D]">Start: {state.profile.challengeStartDate}</div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-[#2C241E]">
                Tabla Challenge-ului (30 Zile)
              </h4>
              <span className="text-[11px] text-[#6B5B4D]">Apasă pe o zi pt. editare</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {challengeDays.map((d) => (
                <button
                  key={d.dayNum}
                  type="button"
                  disabled={d.isFuture}
                  onClick={() => {
                    setSelectedDate(d.date);
                    setActiveTab('checklist');
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2 text-center transition ${
                    d.success
                      ? 'border-[#355E43] bg-[#355E43] text-[#F6F1E5]'
                      : d.isToday
                        ? 'border-[#C68934] bg-[#F6E6C6] text-[#2C241E] ring-2 ring-[#C68934]/40'
                        : d.isFuture
                          ? 'border-[#E3D8C2] bg-[#F2ECE0] text-[#A29482] opacity-65'
                          : 'border-[#D8CAB0] bg-[#EFE7D6] text-[#5C4E42]'
                  }`}
                >
                  <span className="text-[10px] font-bold opacity-80">Z{d.dayNum}</span>
                  <span className="mt-0.5 text-xs font-bold tabular-nums">
                    {d.success ? (d.planMode === 'B' ? 'B✓' : '✓') : d.count > 0 ? `${d.count}/11` : '·'}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 rounded-xl bg-[#EFE7D6] p-2.5 text-xs leading-relaxed text-[#524438]">
              <strong>Regula de fier „Niciodată de două ori la rând”:</strong> Dacă intervine o urgență și ratezi o zi,
              nu arunci challenge-ul la gunoi — revii imediat a doua zi cu Plan A sau Plan B.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'orar' && (
        <div className="space-y-2.5">
          <div className="rounded-xl bg-[#EFE7D6] p-3 text-xs leading-relaxed text-[#4F4236]">
            <strong>Sistem modular (Facultate 12–16h/săpt.):</strong> Două ancore fixe (dimineața & seara) și trei
            blocuri mobile la mijlocul zilei — rezistă și când se schimbă orarul în februarie.
          </div>
          {MODULAR_DAY_ARCHITECTURE.map((seg) => (
            <div
              key={seg.id}
              className={`rounded-xl border p-3 ${
                seg.type === 'anchor'
                  ? 'border-[#B68B4C]/60 bg-[#F7EDD8]'
                  : seg.type === 'meal'
                    ? 'border-[#355E43]/35 bg-[#EEF4EB]'
                    : 'border-[#D8CAB0] bg-[#FAF6EC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#2C241E]">{seg.name}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-0.5 text-[11px] font-semibold text-[#5C4E42] tabular-nums">
                  <Clock className="h-3 w-3" /> {seg.timeRange}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5C4E42]">{seg.details}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'pregatire' && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-[#C69A52]/50 bg-[#F7EDD8] p-3 text-xs text-[#4C3A21]">
            <div className="flex items-center gap-1.5 font-bold">
              <Sparkles className="h-4 w-4 text-[#A97A38]" /> Checklist de pregătire înainte de Ziua 1
            </div>
            <p className="mt-1">
              Pregătește mediul din seara de dinainte ca să elimini frecarea în dimineața Zilei 1 ({state.profile.challengeStartDate}).
            </p>
          </div>
          {PREP_CHECKLIST_ITEMS.map((item) => {
            const done = Boolean(state.profile.prepChecklist[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => togglePrepChecklist(item.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                  done
                    ? 'border-[#355E43]/45 bg-[#E3ECDF]'
                    : 'border-[#D8CAB0] bg-[#FAF6EC] hover:border-[#B69868]'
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
                  <div className={`text-sm font-bold ${done ? 'text-[#264631] line-through' : 'text-[#2C241E]'}`}>
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[#5C4E42]">{item.detail}</div>
                </div>
              </button>
            );
          })}
          <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-3 text-xs text-[#5C4E42]">
            <Calendar className="mr-1.5 inline h-3.5 w-3.5" />
            Poți modifica data de start a challenge-ului oricând din <strong>Setări</strong> (ex. poți porni chiar azi!).
          </div>
        </div>
      )}
    </div>
  );
};
