import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  Camera,
  Castle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Clock,
  Coffee,
  Coins,
  Droplets,
  Dumbbell,
  Edit3,
  Flame,
  MapPin,
  Moon,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import type { BuildingId } from '../../types/cronica';
import { DAILY_HABITS } from '../../data/biblia2027';
import { addDaysISO, computeCityState, getDayOfWeekRo, isDaySuccessful } from '../../engine/cityEngine';
import { resolveDailyNutritionSummary } from '../../engine/nutritionEngine';
import { CronicaPhoto } from '../CronicaPhoto';
import { getExperienceMeta } from './TavernaView';

const MONTHS_RO = [
  'Ianuarie',
  'Februarie',
  'Martie',
  'Aprilie',
  'Mai',
  'Iunie',
  'Iulie',
  'August',
  'Septembrie',
  'Octombrie',
  'Noiembrie',
  'Decembrie',
];

const WEEKDAYS_RO = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

function formatFullDateRo(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dow = getDayOfWeekRo(iso);
  return `${WEEKDAYS_RO[dow - 1] || ''}, ${d} ${MONTHS_RO[m - 1] || ''} ${y}`;
}

function formatHourMinute(occurredAt: string, fallbackHour: number): string {
  try {
    const dt = new Date(occurredAt);
    if (!Number.isNaN(dt.getTime())) {
      return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
    }
  } catch {
    // fallback below
  }
  return `${String(fallbackHour).padStart(2, '0')}:00`;
}

interface DayCellMeta {
  habitCount: number;
  habitOk: boolean;
  hasLog: boolean;
  workout: boolean;
  read: boolean;
  deepWork: boolean;
  photo: boolean;
  travel: boolean;
  exp: boolean;
  other: boolean;
}

export const TimeMachineView: React.FC<{ onNavigateBuilding?: (id: BuildingId) => void }> = ({
  onNavigateBuilding,
}) => {
  const { state, todayISO, addWater, setWaterMl, toggleHabit, setActiveDate } = useCronica();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [monthCursor, setMonthCursor] = useState(todayISO.slice(0, 7)); // YYYY-MM
  const [searchQuery, setSearchQuery] = useState('');
  const [showUncompletedHabits, setShowUncompletedHabits] = useState(true);
  const [showTimelineEvents, setShowTimelineEvents] = useState(false);

  const canEditDate = selectedDate <= todayISO;

  const openDateInModule = (target: BuildingId) => {
    if (!canEditDate) return;
    setActiveDate(selectedDate);
    onNavigateBuilding?.(target);
  };

  // Collect all dates that have ANY recorded life event
  const activeDatesMap = useMemo(() => {
    const map = new Map<string, DayCellMeta>();
    const touch = (d: string) => {
      if (!map.has(d)) {
        map.set(d, {
          habitCount: 0,
          habitOk: false,
          hasLog: false,
          workout: false,
          read: false,
          deepWork: false,
          photo: false,
          travel: false,
          exp: false,
          other: false,
        });
      }
      return map.get(d)!;
    };

    Object.values(state.dailyLogs).forEach((l) => {
      const rec = touch(l.date);
      const count = DAILY_HABITS.filter((h) => l.habits[h.id]).length;
      rec.habitCount = count;
      rec.hasLog = count > 0 || l.waterMl > 0 || Boolean(l.sleepHours) || Boolean(l.notes);
      if (isDaySuccessful(l)) rec.habitOk = true;
    });
    state.workouts.forEach((w) => {
      touch(w.date).workout = true;
    });
    state.readingSessions.forEach((r) => {
      touch(r.date).read = true;
    });
    state.deepWorkSessions.forEach((dw) => {
      touch(dw.date).deepWork = true;
    });
    state.financialEntries.forEach((f) => {
      touch(f.date).other = true;
    });
    state.measurements.forEach((m) => {
      touch(m.date).other = true;
    });
    state.memories.forEach((m) => {
      touch(m.date).photo = true;
    });
    state.travelEntries.forEach((t) => {
      touch(t.date).travel = true;
    });
    (state.experiences || []).forEach((e) => {
      touch(e.date).exp = true;
    });
    (state.activityEvents || []).forEach((ev) => {
      touch(ev.date).other = true;
    });
    return map;
  }, [state]);

  // Monthly summary metrics for the currently displayed monthCursor
  const monthSummary = useMemo(() => {
    const prefix = `${monthCursor}-`;
    const logs = Object.values(state.dailyLogs).filter((l) => l.date.startsWith(prefix));
    const successDays = logs.filter((l) => isDaySuccessful(l)).length;
    const workoutsCount = state.workouts.filter((w) => w.date.startsWith(prefix)).length;
    const pagesRead = state.readingSessions
      .filter((r) => r.date.startsWith(prefix))
      .reduce((acc, r) => acc + r.pagesRead, 0);
    const deepWorkMin = state.deepWorkSessions
      .filter((dw) => dw.date.startsWith(prefix))
      .reduce((acc, dw) => acc + dw.durationMin, 0);
    const waterDays = logs.filter((l) => l.waterMl > 0);
    const avgWaterL =
      waterDays.length > 0
        ? waterDays.reduce((acc, l) => acc + l.waterMl, 0) / waterDays.length / 1000
        : 0;
    return {
      successDays,
      loggedDays: logs.length,
      workoutsCount,
      pagesRead,
      deepWorkHours: Number((deepWorkMin / 60).toFixed(1)),
      avgWaterL: Number(avgWaterL.toFixed(1)),
    };
  }, [state, monthCursor]);

  // Global search across ALL domains returning matching dated capsules
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: { date: string; badge: string; text: string }[] = [];

    for (const l of Object.values(state.dailyLogs)) {
      const tags = (l.dayTags || []).join(' ');
      if (
        l.date.includes(q) ||
        (l.notes || '').toLowerCase().includes(q) ||
        (l.locationTag || '').toLowerCase().includes(q) ||
        tags.toLowerCase().includes(q)
      ) {
        const cnt = DAILY_HABITS.filter((h) => l.habits[h.id]).length;
        hits.push({
          date: l.date,
          badge: 'Zi',
          text: `${cnt}/11 obiceiuri${l.locationTag ? ` · ${l.locationTag}` : ''}${l.notes ? ` · ${l.notes.slice(0, 42)}` : ''}`,
        });
      }
    }
    for (const m of state.memories) {
      if (
        m.date.includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q)
      ) {
        hits.push({ date: m.date, badge: 'Amintire', text: `${m.title} (${m.location})` });
      }
    }
    for (const w of state.workouts) {
      if (
        w.date.includes(q) ||
        w.title.toLowerCase().includes(q) ||
        (w.notes || '').toLowerCase().includes(q)
      ) {
        hits.push({ date: w.date, badge: 'Sală', text: `${w.title} · ${w.totalVolumeKg} kg` });
      }
    }
    for (const r of state.readingSessions) {
      if (
        r.date.includes(q) ||
        r.bookTitle.toLowerCase().includes(q) ||
        (r.note || '').toLowerCase().includes(q)
      ) {
        hits.push({ date: r.date, badge: 'Lectură', text: `${r.bookTitle} (+${r.pagesRead}p)` });
      }
    }
    for (const dw of state.deepWorkSessions) {
      if (dw.date.includes(q) || dw.goal.toLowerCase().includes(q) || dw.category.toLowerCase().includes(q)) {
        hits.push({ date: dw.date, badge: 'Deep Work', text: `${dw.goal} (${dw.durationMin}m)` });
      }
    }
    for (const t of state.travelEntries) {
      if (
        t.date.includes(q) ||
        t.placeName.toLowerCase().includes(q) ||
        (t.city || '').toLowerCase().includes(q)
      ) {
        hits.push({ date: t.date, badge: 'Călătorie', text: `${t.placeName} (${t.distanceKm} km)` });
      }
    }
    for (const exp of state.experiences || []) {
      if (
        exp.date.includes(q) ||
        exp.title.toLowerCase().includes(q) ||
        (exp.withWhom || '').toLowerCase().includes(q) ||
        (exp.location || '').toLowerCase().includes(q) ||
        (exp.notes || '').toLowerCase().includes(q)
      ) {
        hits.push({ date: exp.date, badge: 'Tavernă', text: `${exp.title} (${exp.rating}★)` });
      }
    }

    return hits.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  }, [searchQuery, state]);

  // Calendar grid for monthCursor
  const calendarGrid = useMemo(() => {
    const [y, m] = monthCursor.split('-').map(Number);
    const firstDayISO = `${y}-${String(m).padStart(2, '0')}-01`;
    const firstDow = getDayOfWeekRo(firstDayISO); // 1=Lun .. 7=Dum
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells: (string | null)[] = [];
    for (let i = 1; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return { year: y, monthName: MONTHS_RO[m - 1] || '', cells };
  }, [monthCursor]);

  const shiftMonth = (delta: number) => {
    const [y, m] = monthCursor.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonthCursor(`${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`);
  };

  const jumpToDate = (d: string) => {
    setSelectedDate(d);
    setMonthCursor(d.slice(0, 7));
  };

  const jumpRandomDay = () => {
    const keys = Array.from(activeDatesMap.keys());
    if (keys.length === 0) return;
    const pick = keys[Math.floor(Math.random() * keys.length)];
    jumpToDate(pick);
  };

  // Full Day Capsule computed for selectedDate
  const capsule = useMemo(() => {
    const log = state.dailyLogs[selectedDate];
    const dayWorkouts = state.workouts.filter((w) => w.date === selectedDate);
    const dayReading = state.readingSessions.filter((r) => r.date === selectedDate);
    const dayDeepWork = state.deepWorkSessions.filter((d) => d.date === selectedDate);
    const dayFinances = state.financialEntries.filter((f) => f.date === selectedDate);
    const dayMemories = state.memories.filter((m) => m.date === selectedDate);
    const dayTravel = state.travelEntries.filter((t) => t.date === selectedDate);
    const dayExperiences = (state.experiences || []).filter((e) => e.date === selectedDate);
    const dayMeasurement = state.measurements.find((m) => m.date === selectedDate);
    const dayEvents = (state.activityEvents || [])
      .filter((ev) => ev.date === selectedDate)
      .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

    const citySnapshot = computeCityState(state, selectedDate, true);
    const habitsDone = log ? DAILY_HABITS.filter((h) => log.habits[h.id]) : [];
    const habitsMissed = log ? DAILY_HABITS.filter((h) => !log.habits[h.id]) : DAILY_HABITS;
    const daySuccess = Boolean(log && isDaySuccessful(log));
    const habitPercent = Math.round((habitsDone.length / DAILY_HABITS.length) * 100);

    const dayNutrition = resolveDailyNutritionSummary(log, selectedDate);

    const hasTelemetry = Boolean(
      log &&
        (typeof log.moodScore === 'number' ||
          typeof log.stressScore === 'number' ||
          typeof log.backPainScore === 'number' ||
          typeof log.kneeComfortScore === 'number' ||
          typeof log.digestionScore === 'number' ||
          typeof log.stepsCount === 'number' ||
          typeof log.screenTimeMin === 'number' ||
          typeof log.sunlightMin === 'number' ||
          typeof log.caloriesEst === 'number' ||
          typeof log.proteinGrams === 'number' ||
          typeof log.saturatedFatGrams === 'number' ||
          typeof log.caffeineCups === 'number' ||
          Boolean(log.locationTag) ||
          (log.dayTags && log.dayTags.length > 0) ||
          Boolean(log.notes))
    );

    const isRestDayLogged = Boolean(
      (state.profile.workoutProgramState?.restDaysLogged || []).includes(selectedDate) &&
        !dayWorkouts.some((w) => w.templateId !== 'back_only')
    );

    const hasAnyActivity = Boolean(
      log ||
        dayWorkouts.length > 0 ||
        isRestDayLogged ||
        dayReading.length > 0 ||
        dayDeepWork.length > 0 ||
        dayFinances.length > 0 ||
        dayMemories.length > 0 ||
        dayTravel.length > 0 ||
        dayExperiences.length > 0 ||
        dayMeasurement ||
        dayEvents.length > 0
    );

    return {
      log,
      dayWorkouts,
      isRestDayLogged,
      dayReading,
      dayDeepWork,
      dayFinances,
      dayMemories,
      dayTravel,
      dayExperiences,
      dayMeasurement,
      dayEvents,
      dayNutrition,
      citySnapshot,
      habitsDone,
      habitsMissed,
      daySuccess,
      habitPercent,
      hasTelemetry,
      hasAnyActivity,
    };
  }, [state, selectedDate]);

  return (
    <div className="space-y-3.5">
      {/* Global Search Across Every Life Domain */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8A7A68]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Caută în istoric (dată, carte, exercițiu, notiță, oraș, poză)..."
            className="w-full rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] py-2 pl-8 pr-3 text-xs text-[#2C241E]"
          />
        </div>

        {searchResults.length > 0 && (
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2">
            {searchResults.map((hit, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  jumpToDate(hit.date);
                  setSearchQuery('');
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[#EFE7D6]"
              >
                <span className="truncate font-semibold text-[#2C241E]">
                  <span className="mr-1.5 rounded bg-[#E6DAC4] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#5C4E42]">
                    {hit.badge}
                  </span>
                  {hit.text}
                </span>
                <span className="shrink-0 text-[10px] font-bold text-[#7A6A5A] tabular-nums">{hit.date}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Calendar Grid + Monthly Summary Strip */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFE7D6] text-[#3E3228] hover:bg-[#E2D4BA]"
              aria-label="Luna anterioară"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-display text-xs font-bold text-[#2C241E]">
              {calendarGrid.monthName} {calendarGrid.year}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFE7D6] text-[#3E3228] hover:bg-[#E2D4BA]"
              aria-label="Luna următoare"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => jumpToDate(todayISO)}
              className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                selectedDate === todayISO
                  ? 'bg-[#2C241E] text-[#F5D692]'
                  : 'bg-[#EFE7D6] text-[#4E4136] hover:bg-[#E2D4BA]'
              }`}
            >
              Azi
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && jumpToDate(e.target.value)}
              className="rounded-lg border border-[#D4C4A6] bg-white px-1.5 py-1 text-[10px] font-bold text-[#2C241E] tabular-nums"
              aria-label="Alege data exactă"
            />
            <button
              type="button"
              onClick={() => jumpToDate(addDaysISO(todayISO, -365))}
              className="rounded-lg bg-[#EFE7D6] px-2 py-1 text-[10px] font-bold text-[#4E4136] hover:bg-[#E2D4BA]"
              title="Ce făceam azi acum exact 1 an"
            >
              -1 An
            </button>
            <button
              type="button"
              onClick={jumpRandomDay}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFE7D6] text-[#4E4136] hover:bg-[#E2D4BA]"
              title="Zi aleatorie din arhivă"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Monthly Totals Strip */}
        <div className="mb-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-[#EFE7D6] p-2 text-center">
          <div>
            <div className="text-[8.5px] font-bold uppercase text-[#6B5B4D]">Zile Reușite</div>
            <div className="text-xs font-extrabold text-[#2E583D] tabular-nums">{monthSummary.successDays}</div>
          </div>
          <div>
            <div className="text-[8.5px] font-bold uppercase text-[#6B5B4D]">Sală</div>
            <div className="text-xs font-extrabold text-[#A6543A] tabular-nums">{monthSummary.workoutsCount}</div>
          </div>
          <div>
            <div className="text-[8.5px] font-bold uppercase text-[#6B5B4D]">Pagini</div>
            <div className="text-xs font-extrabold text-[#3D596B] tabular-nums">{monthSummary.pagesRead}</div>
          </div>
          <div>
            <div className="text-[8.5px] font-bold uppercase text-[#6B5B4D]">Focus</div>
            <div className="text-xs font-extrabold text-[#9A6A22] tabular-nums">{monthSummary.deepWorkHours}h</div>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-bold uppercase text-[#8A7A68]">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {calendarGrid.cells.map((iso, idx) => {
            if (!iso) return <div key={`empty-${idx}`} />;
            const meta = activeDatesMap.get(iso);
            const isSel = iso === selectedDate;
            const isToday = iso === todayISO;

            // Heat-tinted background based on day completion
            let cellTone = 'text-[#8C7E6E] hover:bg-[#F2ECE0]';
            if (isSel) {
              cellTone = 'bg-[#2C241E] text-[#F6ECE0] shadow-sm ring-2 ring-[#D8A754]';
            } else if (isToday) {
              cellTone = 'border border-[#C68934] bg-[#F7E8C8] text-[#2C241E]';
            } else if (meta?.habitOk && meta.habitCount >= 8) {
              cellTone = 'bg-[#D6EAD9] text-[#1F422B] hover:bg-[#C6E1CA]';
            } else if (meta?.habitOk) {
              cellTone = 'bg-[#E5F0E3] text-[#294D35] hover:bg-[#D5E7D2]';
            } else if (meta) {
              cellTone = 'bg-[#F0E6D2] text-[#2C241E] hover:bg-[#E4D5B8]';
            }

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDate(iso)}
                className={`flex flex-col items-center justify-center rounded-lg py-1 text-[11px] font-bold transition tabular-nums ${cellTone}`}
                title={
                  meta
                    ? `${iso}: ${meta.habitCount}/11 obiceiuri${meta.workout ? ' · Sală' : ''}${meta.read ? ' · Lectură' : ''}`
                    : iso
                }
              >
                <span>{Number(iso.slice(8))}</span>
                <div className="mt-0.5 flex h-1.5 items-center gap-0.5">
                  {meta?.habitOk && <span className="h-1 w-1 rounded-full bg-[#355E43]" />}
                  {meta?.workout && <span className="h-1 w-1 rounded-full bg-[#A6543A]" />}
                  {meta?.read && <span className="h-1 w-1 rounded-full bg-[#446072]" />}
                  {meta?.deepWork && <span className="h-1 w-1 rounded-full bg-[#C48A2D]" />}
                  {(meta?.photo || meta?.travel) && <span className="h-1 w-1 rounded-full bg-[#E0A948]" />}
                  {meta?.exp && <span className="h-1 w-1 rounded-full bg-[#7E5291]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Crisp Dot Legend */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-[#E6DAC4] pt-2 text-[9.5px] font-semibold text-[#6B5B4D]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#355E43]" /> Zi reușită
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#A6543A]" /> Sală
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#446072]" /> Lectură
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#C48A2D]" /> Deep Work
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#7E5291]" /> Tavernă
          </span>
        </div>
      </div>

      {/* FULL-DAY REPORT ("Ce am îndeplinit în ziua X?") */}
      <div className="space-y-2.5 rounded-2xl border-2 border-[#C8AE82] bg-[#EFE7D6] p-3.5">
        {/* Day Header with ← Prev / Next → Flip Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8CAB0] pb-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => jumpToDate(addDaysISO(selectedDate, -1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF6EC] text-[#3E3228] hover:bg-[#E2D4BA]"
              aria-label="Ziua anterioară"
              title="Ziua anterioară"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wider text-[#8A6228]">
                <Calendar className="h-3 w-3" /> Raportul Zilei
                {capsule.daySuccess ? (
                  <span className="rounded-full bg-[#355E43] px-1.5 py-0.2 text-[8.5px] font-extrabold text-white">
                    ZI REUȘITĂ ✓
                  </span>
                ) : capsule.hasAnyActivity ? (
                  <span className="rounded-full bg-[#C68934] px-1.5 py-0.2 text-[8.5px] font-extrabold text-white">
                    PARȚIAL
                  </span>
                ) : null}
              </div>
              <h4 className="font-display text-sm font-bold text-[#2C241E]">{formatFullDateRo(selectedDate)}</h4>
            </div>
            <button
              type="button"
              onClick={() => jumpToDate(addDaysISO(selectedDate, 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FAF6EC] text-[#3E3228] hover:bg-[#E2D4BA]"
              aria-label="Ziua următoare"
              title="Ziua următoare"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl bg-[#2C241E] px-2.5 py-1.5 text-[10.5px] font-bold text-[#F5D692]">
            <Castle className="h-3.5 w-3.5" />
            <span>
              TH {capsule.citySnapshot.townHallLevel} · {capsule.citySnapshot.townHallTitle}
            </span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
          <div className="rounded-xl bg-[#FAF6EC] p-2">
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Obiceiuri</div>
            <div className="font-bold text-[#2C241E] tabular-nums">
              {capsule.habitsDone.length}/{DAILY_HABITS.length}{' '}
              {capsule.log ? (
                <span className="text-[10px] font-semibold text-[#7A6A5A]">(Plan {capsule.log.planMode})</span>
              ) : (
                ''
              )}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF6EC] p-2">
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Apă & Somn</div>
            <div className="font-bold text-[#2C241E] tabular-nums">
              <Droplets className="mr-0.5 inline h-3 w-3 text-[#3A6F8F]" />
              {((capsule.log?.waterMl || 0) / 1000).toFixed(2)}L ·{' '}
              <Moon className="mr-0.5 inline h-3 w-3 text-[#695A82]" />
              {capsule.log?.sleepHours ? `${capsule.log.sleepHours}h` : '—'}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF6EC] p-2">
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Energie</div>
            <div className="font-bold text-[#355E43] tabular-nums">
              {capsule.log?.energyScore ? `${capsule.log.energyScore}/10` : '—'}
            </div>
          </div>
        </div>

        {/* DIRECT RETROACTIVE EDITING BAR (Water + 1-Tap Open in Daily Modules for any date <= todayISO) */}
        {canEditDate && (
          <div className="space-y-2 rounded-xl border border-[#D4B47B]/70 bg-[#FAF4E4] p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#5C3D0E]">
                <Edit3 className="h-3.5 w-3.5 text-[#A97424]" />
                <span>Completează / Editează ziua ({selectedDate === todayISO ? 'Astăzi' : selectedDate})</span>
              </div>
              {onNavigateBuilding && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openDateInModule('citadel')}
                    className="rounded-lg bg-[#2C241E] px-2 py-1 text-[10px] font-bold text-[#F5D692] transition hover:bg-[#3E3228] active:scale-95"
                  >
                    Azi
                  </button>
                  <button
                    type="button"
                    onClick={() => openDateInModule('apothecary')}
                    className="rounded-lg border border-[#3A6F8F]/40 bg-[#E6F1F5] px-2 py-1 text-[10px] font-bold text-[#1F4E66] transition hover:bg-[#D5E8F0] active:scale-95"
                  >
                    Meniu
                  </button>
                  <button
                    type="button"
                    onClick={() => openDateInModule('clocktower')}
                    className="rounded-lg border border-[#695A82]/40 bg-[#EFE9F7] px-2 py-1 text-[10px] font-bold text-[#4B3C63] transition hover:bg-[#E2D8F2] active:scale-95"
                  >
                    Somn
                  </button>
                </div>
              )}
            </div>

            {/* Instant Water Logger right inside Calendar (2.0 L ideal target + bonus) */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#C6D5DB] bg-[#EFF6F8] px-2.5 py-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-[#1F3A47] tabular-nums">
                <Droplets className="h-3.5 w-3.5 text-[#3A6F8F]" />
                <span>Apă: {((capsule.log?.waterMl || 0) / 1000).toFixed(2)} / 2.0 L</span>
                {(capsule.log?.waterMl || 0) > 2000 && (
                  <span className="rounded-full bg-[#355E43]/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#2B583A]">
                    +{(((capsule.log?.waterMl || 0) - 2000) / 1000).toFixed(2)} L bonus
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => addWater(250, selectedDate)}
                  className="rounded-lg bg-[#3D6B82] px-2 py-1 text-[10px] font-bold text-white transition active:scale-95"
                >
                  +250
                </button>
                <button
                  type="button"
                  onClick={() => addWater(500, selectedDate)}
                  className="rounded-lg bg-[#2C5266] px-2 py-1 text-[10px] font-bold text-white transition active:scale-95"
                >
                  +500
                </button>
                {(capsule.log?.waterMl || 0) < 2000 && (
                  <button
                    type="button"
                    onClick={() => setWaterMl(2000, selectedDate)}
                    className="rounded-lg border border-[#3A6F8F]/50 bg-white px-2 py-1 text-[10px] font-extrabold text-[#1E4F69] transition hover:bg-[#DCEEF5] active:scale-95"
                  >
                    Set 2 L
                  </button>
                )}
                {(capsule.log?.waterMl || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => addWater(-250, selectedDate)}
                    className="rounded-lg border border-[#B8CDD6] bg-white px-1.5 py-1 text-[10px] font-bold text-[#456370] active:scale-95"
                  >
                    -250
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* INTERACTIVE 11-HABIT CHECKLIST BREAKDOWN (Tap any habit to toggle retroactively!) */}
        {(capsule.log || canEditDate) && (
          <div className="space-y-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-[#2E583D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  Obiceiuri ({capsule.habitsDone.length}/{DAILY_HABITS.length} · {capsule.habitPercent}%)
                </span>
              </div>
              {capsule.habitsMissed.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowUncompletedHabits((v) => !v)}
                  className="text-[10px] font-bold text-[#7A6A5A] underline decoration-dotted hover:text-[#2C241E]"
                >
                  {showUncompletedHabits
                    ? `Ascunde nebifate (${capsule.habitsMissed.length})`
                    : `Arată și nebifate (${capsule.habitsMissed.length})`}
                </button>
              )}
            </div>

            {/* Visual Completion Bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6DAC4]">
              <div
                className={`h-full rounded-full transition-all ${
                  capsule.daySuccess ? 'bg-[#355E43]' : 'bg-[#C68934]'
                }`}
                style={{ width: `${capsule.habitPercent}%` }}
              />
            </div>

            {/* Completed Habits List (clickable to uncheck if needed) */}
            {capsule.habitsDone.length > 0 ? (
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {capsule.habitsDone.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    disabled={!canEditDate}
                    onClick={() => canEditDate && toggleHabit(h.id, selectedDate)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#E4F0E5] px-2 py-1.5 text-left text-[11px] font-semibold text-[#1F442C] transition hover:bg-[#D5E8D7] active:scale-[0.99] disabled:cursor-default"
                    title={canEditDate ? 'Apasă ca să debifezi acest obicei' : undefined}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E6B42]" />
                    <span className="truncate">{h.shortTitle}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[11px] italic text-[#7A6A5A]">
                Niciun obicei bifat încă — apasă pe oricare de mai jos ca să completezi ziua!
              </p>
            )}

            {/* Missed / Remaining Habits (clickable to check off retroactively!) */}
            {showUncompletedHabits && capsule.habitsMissed.length > 0 && (
              <div className="grid grid-cols-1 gap-1 border-t border-[#EAE0CC] pt-1.5 sm:grid-cols-2">
                {capsule.habitsMissed.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    disabled={!canEditDate}
                    onClick={() => canEditDate && toggleHabit(h.id, selectedDate)}
                    className="flex items-center gap-1.5 rounded-lg bg-[#F4EFE4] px-2 py-1.5 text-left text-[11px] text-[#6E6053] transition hover:bg-[#EAE1CE] hover:text-[#2C241E] active:scale-[0.99] disabled:cursor-default"
                    title={canEditDate ? 'Apasă ca să bifezi retroactiv acest obicei' : undefined}
                  >
                    <Circle className="h-3.5 w-3.5 shrink-0 text-[#B8A996]" />
                    <span className="truncate">{h.shortTitle}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Nutrition Meals, Per-Meal Macros & Greger Checklist */}
            {capsule.log &&
              (capsule.dayNutrition.hasData ||
                (capsule.log.mealsCompleted && capsule.log.mealsCompleted.length > 0) ||
                (capsule.log.gregerItems && capsule.log.gregerItems.length > 0)) && (
                <div className="space-y-1.5 border-t border-[#EAE0CC] pt-2 text-[10.5px] font-semibold text-[#4E4136]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {capsule.log.mealsCompleted.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE7D6] px-2 py-0.5">
                        <Utensils className="h-3 w-3 text-[#355E43]" />
                        Mese: {capsule.log.mealsCompleted.length}/4
                      </span>
                    )}
                    {capsule.dayNutrition.hasData && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E5EFE2] px-2 py-0.5 font-bold text-[#254A31] tabular-nums">
                        {capsule.dayNutrition.kcal} kcal · {capsule.dayNutrition.proteina}g P ·{' '}
                        {capsule.dayNutrition.carbohidrati}g C · {capsule.dayNutrition.grasimiTotale}g G
                        ({capsule.dayNutrition.grasimiSaturate}g sat.) · {capsule.dayNutrition.fibre}g
                        fibre
                      </span>
                    )}
                    {capsule.log.gregerItems.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE7D6] px-2 py-0.5">
                        <Sparkles className="h-3 w-3 text-[#B57F2E]" />
                        Greger: {capsule.log.gregerItems.length}
                      </span>
                    )}
                  </div>

                  {capsule.dayNutrition.meals.length > 0 && (
                    <div className="space-y-1 pt-0.5">
                      {capsule.dayNutrition.meals.map((m, idx) => (
                        <div
                          key={`${m.mealId}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-[#F5EFE2] px-2 py-1 text-[10px]"
                        >
                          <span className="min-w-0 truncate text-[#2C241E]">
                            <strong className="text-[#355E43]">{m.slotLabel}:</strong> {m.title}
                          </span>
                          <span className="shrink-0 font-bold text-[#5C4E42] tabular-nums">
                            {m.kcal} kcal · {m.proteina}g P · {m.carbohidrati}g C ·{' '}
                            {m.grasimiTotale}g G ({m.grasimiSaturate}g sat) · {m.fibre}g F
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>
        )}

        {/* Automatic or manual Gym Rest Day badge */}
        {capsule.isRestDayLogged && (
          <div className="flex items-center gap-2 rounded-xl border border-[#D4B47B]/60 bg-[#FBF4E3] px-3 py-2 text-xs font-semibold text-[#6E4D1B]">
            <Coffee className="h-3.5 w-3.5 shrink-0 text-[#A97A38]" />
            <span>Zi de pauză sală (refacere) — planul te așteaptă exact unde ai rămas.</span>
          </div>
        )}

        {/* Workouts that day (with exercise breakdown & PRs) */}
        {capsule.dayWorkouts.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#A6543A]">
              <Dumbbell className="h-3.5 w-3.5" /> Antrenament ({capsule.dayWorkouts.length})
            </div>
            {capsule.dayWorkouts.map((w) => (
              <div key={w.id} className="space-y-1 rounded-lg bg-[#F5EFE2] p-2 text-[#2C241E]">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <strong>{w.title}</strong>
                  <span className="text-[10.5px] font-semibold text-[#6B5B4D] tabular-nums">
                    {w.durationMin} min
                    {w.totalVolumeKg > 0 ? ` · ${w.totalVolumeKg.toLocaleString('ro-RO')} kg` : ''}
                    {w.treadmillKm ? ` · ${w.treadmillKm} km` : ''}
                  </span>
                </div>
                {w.prBrokenNames && w.prBrokenNames.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {w.prBrokenNames.map((pr, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-0.5 rounded-full bg-[#F7E5BA] px-2 py-0.5 text-[9.5px] font-extrabold text-[#7D5314]"
                      >
                        <Award className="h-2.5 w-2.5" /> PR Nou: {pr}
                      </span>
                    ))}
                  </div>
                )}
                {w.exercises.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {w.exercises.map((ex) => {
                      const doneSets = ex.sets.filter((s) => s.done);
                      const maxKg = doneSets.reduce((mx, s) => Math.max(mx, s.weightKg), 0);
                      return (
                        <span
                          key={ex.exerciseId}
                          className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-[#4E4136] tabular-nums"
                        >
                          {ex.name}: {doneSets.length}/{ex.sets.length}s{maxKg > 0 ? ` @ ${maxKg}kg` : ''}
                        </span>
                      );
                    })}
                  </div>
                )}
                {w.notes && <div className="text-[11px] italic text-[#5C4E42]">„{w.notes}”</div>}
              </div>
            ))}
          </div>
        )}

        {/* Reading that day */}
        {capsule.dayReading.length > 0 && (
          <div className="space-y-1 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#446072]">
              <BookOpen className="h-3.5 w-3.5" /> Lectură (
              {capsule.dayReading.reduce((s, r) => s + r.pagesRead, 0)} pagini)
            </div>
            {capsule.dayReading.map((r) => {
              const pph = r.durationMin > 0 ? Math.round((r.pagesRead / r.durationMin) * 60) : 0;
              return (
                <div key={r.id} className="rounded-lg bg-[#F5EFE2] px-2 py-1.5 text-[#2C241E]">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <strong>{r.bookTitle}</strong>
                    <span className="text-[10.5px] font-semibold text-[#446072] tabular-nums">
                      +{r.pagesRead} pag
                      {r.durationMin > 0 ? ` · ${r.durationMin} min` : ''}
                      {pph > 0 ? ` (${pph} p/h)` : ''}
                    </span>
                  </div>
                  {r.note && <div className="mt-0.5 italic text-[#5C4E42]">„{r.note}”</div>}
                </div>
              );
            })}
          </div>
        )}

        {/* Deep Work & Finances (Proper Income vs Expense distinction) */}
        {(capsule.dayDeepWork.length > 0 || capsule.dayFinances.length > 0) && (
          <div className="space-y-1 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#B57F2E]">
              <Coins className="h-3.5 w-3.5" /> Deep Work & Finanțe
            </div>
            {capsule.dayDeepWork.map((dw) => (
              <div key={dw.id} className="rounded-lg bg-[#F5EFE2] px-2 py-1 text-[#2C241E]">
                <span className="font-bold text-[#9A6A22] tabular-nums">{dw.durationMin} min</span> ·{' '}
                <strong>{dw.goal}</strong> <span className="text-[10.5px] text-[#6B5B4D]">({dw.category})</span>
              </div>
            ))}
            {capsule.dayFinances.map((f) => {
              const isExpense = f.type.startsWith('cheltuiala');
              return (
                <div
                  key={f.id}
                  className={`rounded-lg bg-[#F5EFE2] px-2 py-1 font-semibold tabular-nums ${
                    isExpense ? 'text-[#9E3F31]' : 'text-[#2E583D]'
                  }`}
                >
                  {isExpense ? '−' : '+'}
                  {f.amountRon.toLocaleString('ro-RO')} RON · <span className="text-[#2C241E]">{f.description}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* v8.0 Daily Telemetry, Wellbeing & Notes */}
        {capsule.hasTelemetry && capsule.log && (
          <div className="space-y-1.5 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#355E43]">
              <Activity className="h-3.5 w-3.5" /> Stare, Corp & Telemetrie Zilnică
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10.5px] tabular-nums">
              {typeof capsule.log.moodScore === 'number' && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Moral: {capsule.log.moodScore}/10
                </span>
              )}
              {typeof capsule.log.stressScore === 'number' && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Stres: {capsule.log.stressScore}/10
                </span>
              )}
              {typeof capsule.log.backPainScore === 'number' && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Durere spate: {capsule.log.backPainScore}/10
                </span>
              )}
              {typeof capsule.log.kneeComfortScore === 'number' && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Genunchi: {capsule.log.kneeComfortScore}/10
                </span>
              )}
              {typeof capsule.log.digestionScore === 'number' && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Digestie: {capsule.log.digestionScore}/10
                </span>
              )}
              {typeof capsule.log.stepsCount === 'number' && capsule.log.stepsCount > 0 && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Pași: {capsule.log.stepsCount.toLocaleString('ro-RO')}
                </span>
              )}
              {typeof capsule.log.screenTimeMin === 'number' && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Telefon: {capsule.log.screenTimeMin}m
                </span>
              )}
              {typeof capsule.log.sunlightMin === 'number' && capsule.log.sunlightMin > 0 && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  Lumină afară: {capsule.log.sunlightMin}m
                </span>
              )}
              {typeof capsule.log.caloriesEst === 'number' && capsule.log.caloriesEst > 0 && (
                <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 font-semibold text-[#2C241E]">
                  {capsule.log.caloriesEst} kcal
                  {capsule.log.proteinGrams ? ` · ${capsule.log.proteinGrams}g P` : ''}
                  {typeof capsule.log.saturatedFatGrams === 'number' ? ` · ${capsule.log.saturatedFatGrams}g sat.` : ''}
                </span>
              )}
              {capsule.log.locationTag && (
                <span className="rounded-lg bg-[#E4EFE6] px-2 py-0.5 font-semibold text-[#254932]">
                  📍 {capsule.log.locationTag}
                </span>
              )}
            </div>
            {capsule.log.dayTags && capsule.log.dayTags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {capsule.log.dayTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#2C241E]/10 px-2 py-0.5 text-[10px] font-bold text-[#4E4136]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            {capsule.log.notes && (
              <p className="rounded-lg bg-[#F5EFE2] px-2 py-1.5 italic text-[#4E4136]">„{capsule.log.notes}”</p>
            )}
          </div>
        )}

        {/* Travel / Places visited (Maps Timeline & GPX) */}
        {capsule.dayTravel.length > 0 && (
          <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#355E43]">
              <MapPin className="h-3.5 w-3.5" /> Locuri & Trasee în Lumea Reală
            </div>
            {capsule.dayTravel.map((t) => (
              <div key={t.id} className="mt-1 text-[#2C241E]">
                <strong>{t.placeName}</strong> ({t.city || 'Locație'})
                {t.distanceKm > 0 ? ` · ${t.distanceKm} km` : ''}
              </div>
            ))}
          </div>
        )}

        {/* Cultural Experiences (Taverna) that day */}
        {capsule.dayExperiences.length > 0 && (
          <div className="space-y-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#6E457E]">
              <Coffee className="h-3.5 w-3.5" /> Taverna & Cultură
            </div>
            {capsule.dayExperiences.map((exp) => {
              const meta = getExperienceMeta(exp.category);
              return (
                <div key={exp.id} className="space-y-1">
                  {(exp.photoPath || exp.photoDataUrl) && (
                    <CronicaPhoto
                      photoPath={exp.photoPath}
                      legacyDataUrl={exp.photoDataUrl}
                      alt={exp.title}
                      className="max-h-36 w-full rounded-lg object-cover"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: meta.bg, color: meta.color }}
                      className="rounded-full px-2 py-0.5 text-[9px] font-bold"
                    >
                      {meta.label}
                    </span>
                    <strong className="text-[#2C241E]">{exp.title}</strong>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#B57F2E]">
                      <Star className="h-3 w-3 fill-[#D89A36] text-[#D89A36]" /> {exp.rating}/5
                    </span>
                  </div>
                  {(exp.withWhom || exp.location) && (
                    <div className="text-[11px] text-[#6B5B4D]">
                      {[exp.withWhom, exp.location].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  {exp.notes && <p className="italic text-[#5C4E42]">„{exp.notes}”</p>}
                </div>
              );
            })}
          </div>
        )}

        {/* Photos & Memories that day */}
        {capsule.dayMemories.length > 0 && (
          <div className="space-y-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#9E6E3B]">
              <Camera className="h-3.5 w-3.5" /> Amintiri & Poze
            </div>
            {capsule.dayMemories.map((m) => (
              <div key={m.id}>
                {(m.photoPath || m.photoDataUrl) && (
                  <CronicaPhoto
                    photoPath={m.photoPath}
                    legacyDataUrl={m.photoDataUrl}
                    alt={m.title}
                    className="mb-1.5 max-h-40 w-full rounded-lg object-cover"
                  />
                )}
                <div className="font-bold text-[#2C241E]">{m.title}</div>
                {m.body && <p className="text-[#5C4E42]">{m.body}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Body Measurement & Clinical Biomarkers that day */}
        {capsule.dayMeasurement && (
          <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs text-[#2C241E] tabular-nums">
            <div className="mb-1 flex items-center gap-1.5 font-bold text-[#446072]">
              <Flame className="h-3.5 w-3.5" /> Măsurători & Analize
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10.5px]">
              {capsule.dayMeasurement.weightKg && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5 font-bold">{capsule.dayMeasurement.weightKg} kg</span>
              )}
              {capsule.dayMeasurement.waistCm && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">Talie {capsule.dayMeasurement.waistCm} cm</span>
              )}
              {capsule.dayMeasurement.bodyFatPct && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">Grăsime {capsule.dayMeasurement.bodyFatPct}%</span>
              )}
              {capsule.dayMeasurement.chestCm && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">Piept {capsule.dayMeasurement.chestCm} cm</span>
              )}
              {capsule.dayMeasurement.armCm && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">Braț {capsule.dayMeasurement.armCm} cm</span>
              )}
              {capsule.dayMeasurement.thighCm && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">Coapsă {capsule.dayMeasurement.thighCm} cm</span>
              )}
              {capsule.dayMeasurement.ldlCholesterol && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5 font-bold">
                  LDL {capsule.dayMeasurement.ldlCholesterol} mg/dL
                </span>
              )}
              {capsule.dayMeasurement.restingHr && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">Puls {capsule.dayMeasurement.restingHr} bpm</span>
              )}
              {capsule.dayMeasurement.bloodPressureSys && capsule.dayMeasurement.bloodPressureDia && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">
                  TA {capsule.dayMeasurement.bloodPressureSys}/{capsule.dayMeasurement.bloodPressureDia}
                </span>
              )}
              {capsule.dayMeasurement.glucoseMgDl && (
                <span className="rounded bg-[#EFE7D6] px-2 py-0.5">
                  Glicemie {capsule.dayMeasurement.glucoseMgDl} mg/dL
                </span>
              )}
            </div>
          </div>
        )}

        {/* v8.0 Collapsible Chronological Hour-by-Hour Activity Timeline */}
        {capsule.dayEvents.length > 0 && (
          <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-xs">
            <button
              type="button"
              onClick={() => setShowTimelineEvents((v) => !v)}
              className="flex w-full items-center justify-between gap-2 font-bold text-[#4E4136]"
            >
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#8A6228]" />
                Cronologia Orelor ({capsule.dayEvents.length} acțiuni salvate)
              </span>
              {showTimelineEvents ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {showTimelineEvents && (
              <div className="mt-2 max-h-48 space-y-1 overflow-y-auto border-t border-[#EAE0CC] pt-2">
                {capsule.dayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#F5EFE2] px-2 py-1 text-[11px]"
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="shrink-0 rounded bg-[#2C241E] px-1.5 py-0.5 text-[9.5px] font-bold text-[#F5D692] tabular-nums">
                        {formatHourMinute(ev.occurredAt, ev.hourOfDay)}
                      </span>
                      <span className="truncate font-medium text-[#2C241E]">{ev.label}</span>
                    </div>
                    {ev.xpDelta > 0 && (
                      <span className="shrink-0 text-[10px] font-extrabold text-[#355E43] tabular-nums">
                        +{ev.xpDelta} XP
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Empty Day Fallback (only for future dates, since past dates can be filled right above!) */}
        {!capsule.hasAnyActivity && !canEditDate && (
          <div className="rounded-xl bg-[#FAF6EC] p-4 text-center text-xs text-[#7A6A5A]">
            <strong>{formatFullDateRo(selectedDate)}</strong> este în viitor. Poți completa doar ziua de azi sau zile din trecut!
          </div>
        )}
      </div>
    </div>
  );
};
