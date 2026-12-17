import type {
  CityComputation,
  CronicaState,
  CulturalExperience,
  DailyLog,
} from '../types/cronica';
import {
  addDaysISO,
  buildOneYearTimelapseDemoState,
  computeCityState,
  daysBetweenISO,
  getDayOfWeekRo,
  getTodayISO,
} from './cityEngine';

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

export interface ChronicleChapter {
  id: string; // e.g. 'month:2027-01' or 'week:2027-01-04'
  kind: 'weekly' | 'monthly';
  frierenHeader: string; // e.g. "La 47 de zile de la plecarea din poiană..."
  title: string;
  dateRangeLabel: string;
  endDateISO: string;
  paragraphs: string[];
  stats: {
    daysActive: number;
    workoutsCount: number;
    tonnageKg: number;
    pagesRead: number;
    deepWorkHours: number;
    waterLiters: number;
    experiencesCount: number;
    incomeRon: number;
  };
}

export interface OnThisDayMemory {
  key: string;
  horizonLabel: string; // e.g. "Acum 1 an", "Acum 6 luni", "Acum 1 lună"
  date: string;
  daysAgo: number;
  townHallLevelThen: number;
  townHallTitleThen: string;
  weightKgThen?: number;
  bookTitle?: string;
  workoutTitle?: string;
  memoryTitle?: string;
  memoryBody?: string;
  experienceTitle?: string;
  experienceRating?: number;
  waterLiters?: number;
  photoPath?: string;
  legacyDataUrl?: string;
}

function getMondayOfWeekISO(iso: string): string {
  const dow = getDayOfWeekRo(iso); // 1=Mon..7=Sun
  return addDaysISO(iso, -(dow - 1));
}

function formatShortDateRo(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${(MONTHS_RO[m - 1] || '').slice(0, 3)}`;
}

function getJourneyOriginDate(state: CronicaState): string {
  const allDates: string[] = [
    ...Object.keys(state.dailyLogs),
    ...state.workouts.map((w) => w.date),
    ...state.readingSessions.map((r) => r.date),
    ...(state.experiences || []).map((e) => e.date),
  ].filter(Boolean);
  if (allDates.length === 0) return state.profile.challengeStartDate || getTodayISO();
  allDates.sort();
  return allDates[0];
}

function composeChapterText(
  kind: 'weekly' | 'monthly',
  cityName: string,
  daysSinceOrigin: number,
  logs: DailyLog[],
  workoutsCount: number,
  tonnageKg: number,
  prNames: string[],
  pagesRead: number,
  booksFinished: string[],
  deepWorkHours: number,
  incomeRon: number,
  waterLiters: number,
  cleanDays: number,
  weightEnd: number | null,
  weightStart: number | null,
  experiences: CulturalExperience[],
  builtNames: string[],
  memoryTitles: string[]
): string[] {
  const paragraphs: string[] = [];
  const periodWord = kind === 'weekly' ? 'săptămâna aceasta' : 'luna aceasta';

  // Paragraph 1: Discipline, Body & Movement (Frieren calm narrative cadence)
  const p1Parts: string[] = [];
  if (daysSinceOrigin <= 7) {
    p1Parts.push(
      `În primele zile din ${cityName}, pașii au fost așezați cu grijă pe poteca de pământ. Ai adunat ${logs.length} ${logs.length === 1 ? 'zi' : 'zile'} trecute în cronică și ${waterLiters} litri de apă limpede din fântână.`
    );
  } else {
    p1Parts.push(
      `Pe parcursul ${kind === 'weekly' ? 'acestei săptămâni' : 'acestei luni'} din ${cityName}, ai ținut ritmul în ${logs.length} ${logs.length === 1 ? 'zi' : 'zile'} consemnate, adunând ${waterLiters} litri de apă și ${cleanDays} ${cleanDays === 1 ? 'zi curată' : 'zile curate'} pentru o inimă liniștită.`
    );
  }

  if (workoutsCount > 0) {
    const tonStr =
      tonnageKg >= 1000
        ? `${(tonnageKg / 1000).toFixed(1)} tone ridicate`
        : tonnageKg > 0
          ? `${tonnageKg} kg ridicați`
          : 'mișcare și stabilitate';
    const prTail =
      prNames.length > 0 ? `, iar fierarul încă vorbește despre recordul nou la ${prNames[0]}` : '';
    p1Parts.push(
      `În Cazarma de pe deal s-au adunat ${workoutsCount} ${workoutsCount === 1 ? 'antrenament' : 'antrenamente'} (${tonStr}${prTail}).`
    );
  }

  if (weightEnd !== null && weightStart !== null && Math.abs(weightEnd - weightStart) >= 0.3) {
    const diff = Number((weightEnd - weightStart).toFixed(1));
    if (diff < 0) {
      p1Parts.push(`Cântarul a coborât blând spre ${weightEnd} kg (${diff} kg față de începutul perioadei).`);
    } else {
      p1Parts.push(`Greutatea consemnată la final a fost ${weightEnd} kg.`);
    }
  }
  paragraphs.push(p1Parts.join(' '));

  // Paragraph 2: Mind, Craft & Money
  const p2Parts: string[] = [];
  if (pagesRead > 0) {
    const finStr =
      booksFinished.length > 0 ? `, închizând cu satisfacție coperta cărții „${booksFinished[0]}”` : '';
    p2Parts.push(`Sub lampa caldă a Bibliotecii au trecut ${pagesRead} pagini reale${finStr}.`);
  }
  if (deepWorkHours > 0 || incomeRon > 0) {
    const dwStr = deepWorkHours > 0 ? `${deepWorkHours} ore de Deep Work fără distrageri` : '';
    const incStr = incomeRon > 0 ? `${incomeRon.toLocaleString('ro-RO')} RON aduși în Trezorerie` : '';
    const joined = [dwStr, incStr].filter(Boolean).join(' și ');
    p2Parts.push(`În Ghildă, munca așezată a produs ${joined}.`);
  }
  if (builtNames.length > 0) {
    p2Parts.push(
      `Valea și-a schimbat chipul ${periodWord}: pe ulițe au răsărit ${builtNames.slice(0, 3).join(', ')}.`
    );
  }
  if (p2Parts.length > 0) {
    paragraphs.push(p2Parts.join(' '));
  }

  // Paragraph 3: Joyful Life — Taverna & Personal Memories
  const p3Parts: string[] = [];
  if (experiences.length > 0) {
    const topExp = [...experiences].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
    const withStr = topExp.withWhom ? ` (${topExp.withWhom})` : '';
    if (experiences.length === 1) {
      p3Parts.push(
        `Dincolo de disciplină, Taverna a păstrat o seară de tihnă: „${topExp.title}”${withStr}, notată cu ${topExp.rating}★.`
      );
    } else {
      p3Parts.push(
        `Viața a avut și lumină caldă în Tavernă: ${experiences.length} experiențe păstrate în arhivă, în frunte cu „${topExp.title}”${withStr} (${topExp.rating}★).`
      );
    }
  }
  if (memoryTitles.length > 0) {
    p3Parts.push(`În Piața Cronicilor a rămas gravată amintirea: „${memoryTitles[0]}”.`);
  }
  if (p3Parts.length > 0) {
    paragraphs.push(p3Parts.join(' '));
  }

  return paragraphs;
}

/**
 * Deterministically composes Frieren-style weekly & monthly chronicle chapters from real life data.
 */
export function generateNarrativeChapters(state: CronicaState): ChronicleChapter[] {
  const originDate = getJourneyOriginDate(state);
  const cityName = state.profile.cityName || 'Valea Cetății';

  // Collect all distinct activity dates across every domain
  const dateSet = new Set<string>();
  Object.keys(state.dailyLogs).forEach((d) => dateSet.add(d));
  state.workouts.forEach((w) => dateSet.add(w.date));
  state.readingSessions.forEach((r) => dateSet.add(r.date));
  state.deepWorkSessions.forEach((dw) => dateSet.add(dw.date));
  (state.experiences || []).forEach((e) => dateSet.add(e.date));
  state.memories.filter((m) => !m.autoGenerated).forEach((m) => dateSet.add(m.date));

  const allDates = Array.from(dateSet).sort();
  if (allDates.length === 0) return [];

  const weeks = new Set<string>();
  const months = new Set<string>();
  for (const d of allDates) {
    weeks.add(getMondayOfWeekISO(d));
    months.add(d.slice(0, 7));
  }

  const buildChapter = (
    id: string,
    kind: 'weekly' | 'monthly',
    startISO: string,
    endISO: string,
    title: string,
    dateRangeLabel: string
  ): ChronicleChapter => {
    const inRange = (d: string) => d >= startISO && d <= endISO;
    const logs = Object.values(state.dailyLogs).filter((l) => inRange(l.date));
    const workouts = state.workouts.filter((w) => inRange(w.date));
    const readings = state.readingSessions.filter((r) => inRange(r.date));
    const deepWork = state.deepWorkSessions.filter((dw) => inRange(dw.date));
    const finances = state.financialEntries.filter((f) => inRange(f.date));
    const exps = (state.experiences || []).filter((e) => inRange(e.date));
    const mems = state.memories.filter((m) => !m.autoGenerated && inRange(m.date));
    const built = Object.values(state.placedConstructions).filter((c) => inRange(c.builtAtDate));
    const meas = state.measurements
      .filter((m) => typeof m.weightKg === 'number' && inRange(m.date))
      .sort((a, b) => a.date.localeCompare(b.date));

    const tonnageKg = workouts.reduce((s, w) => s + (w.totalVolumeKg || 0), 0);
    const prNames = workouts.flatMap((w) => w.prBrokenNames || []);
    const pagesRead = readings.reduce((s, r) => s + r.pagesRead, 0);
    const booksFinished = state.books
      .filter((b) => b.status === 'finished' && b.finishedAt && inRange(b.finishedAt))
      .map((b) => b.title);
    const deepWorkHours = Number(
      (deepWork.reduce((s, d) => s + d.durationMin, 0) / 60).toFixed(1)
    );
    const incomeRon = finances
      .filter((f) => f.type === 'venit_foto' || f.type === 'venit_qa' || f.type === 'venit_altul')
      .reduce((s, f) => s + f.amountRon, 0);
    const waterLiters = Number(
      (logs.reduce((s, l) => s + (l.waterMl || 0), 0) / 1000).toFixed(1)
    );
    const cleanDays = logs.filter((l) => l.habits.menu_respected || l.habits.no_junk).length;

    const latestActivityInPeriod = allDates.filter(inRange).pop() || endISO;
    const daysSinceOrigin = Math.max(1, daysBetweenISO(originDate, latestActivityInPeriod) + 1);

    const frierenHeader =
      daysSinceOrigin === 1
        ? 'Ziua 1 în poiană — Începutul călătoriei'
        : `La ${daysSinceOrigin} de zile de la plecarea din poiană`;

    const paragraphs = composeChapterText(
      kind,
      cityName,
      daysSinceOrigin,
      logs,
      workouts.length,
      tonnageKg,
      prNames,
      pagesRead,
      booksFinished,
      deepWorkHours,
      incomeRon,
      waterLiters,
      cleanDays,
      meas.length > 0 ? meas[meas.length - 1].weightKg! : null,
      meas.length > 0 ? meas[0].weightKg! : null,
      exps,
      built.map((b) => b.itemId.replace(/_/g, ' ')),
      mems.map((m) => m.title)
    );

    return {
      id,
      kind,
      frierenHeader,
      title,
      dateRangeLabel,
      endDateISO: latestActivityInPeriod,
      paragraphs,
      stats: {
        daysActive: logs.length,
        workoutsCount: workouts.length,
        tonnageKg,
        pagesRead,
        deepWorkHours,
        waterLiters,
        experiencesCount: exps.length,
        incomeRon,
      },
    };
  };

  const chapters: ChronicleChapter[] = [];

  // Monthly chapters
  for (const ym of Array.from(months).sort().reverse()) {
    const [y, m] = ym.split('-').map(Number);
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const startISO = `${ym}-01`;
    const endISO = `${ym}-${String(lastDay).padStart(2, '0')}`;
    const monthName = MONTHS_RO[m - 1] || ym;
    chapters.push(
      buildChapter(
        `month:${ym}`,
        'monthly',
        startISO,
        endISO,
        `Cronica Lunii ${monthName} ${y}`,
        `${monthName} ${y}`
      )
    );
  }

  // Weekly chapters
  const sortedWeeks = Array.from(weeks).sort();
  sortedWeeks.forEach((mondayISO, idx) => {
    const sundayISO = addDaysISO(mondayISO, 6);
    chapters.push(
      buildChapter(
        `week:${mondayISO}`,
        'weekly',
        mondayISO,
        sundayISO,
        `Capitolul Săptămânii ${idx + 1}`,
        `${formatShortDateRo(mondayISO)} – ${formatShortDateRo(sundayISO)}`
      )
    );
  });

  // Sort newest period first (monthly summary appears right above its weeks when endDate matches)
  return chapters.sort((a, b) => {
    const cmp = b.endDateISO.localeCompare(a.endDateISO);
    if (cmp !== 0) return cmp;
    return a.kind === 'monthly' ? -1 : 1;
  });
}

/**
 * Generates an inspiring 60-day demo preview state (with Taverna nights included)
 * so the user can preview how Frieren narrative chapters read even on Day 1.
 */
export function buildChroniclerPreviewState(base: CronicaState): CronicaState {
  const yearDemo = buildOneYearTimelapseDemoState(base);
  const start = '2027-01-04';
  const cutoff = addDaysISO(start, 60);
  const inWindow = (d: string) => d >= start && d <= cutoff;
  const trimmedLogs: Record<string, DailyLog> = {};
  for (const [k, v] of Object.entries(yearDemo.dailyLogs)) {
    if (inWindow(k)) trimmedLogs[k] = v;
  }
  return {
    ...yearDemo,
    dailyLogs: trimmedLogs,
    workouts: yearDemo.workouts.filter((w) => inWindow(w.date)),
    readingSessions: yearDemo.readingSessions.filter((r) => inWindow(r.date)),
    deepWorkSessions: yearDemo.deepWorkSessions.filter((d) => inWindow(d.date)),
    financialEntries: yearDemo.financialEntries.filter((f) => inWindow(f.date)),
    measurements: yearDemo.measurements.filter((m) => inWindow(m.date)),
    memories: yearDemo.memories.filter((m) => inWindow(m.date)),
    experiences: [
      {
        id: 'demo-exp-1',
        date: '2027-01-18',
        category: 'serial',
        title: 'Frieren: Beyond Journey’s End',
        rating: 5,
        withWhom: 'Cu iubita',
        location: 'Acasă, Iași',
        notes: 'Liniște pură, muzică caldă și sentimentul de drum lung.',
      },
      {
        id: 'demo-exp-2',
        date: '2027-02-14',
        category: 'restaurant',
        title: 'Cină liniștită în Copou',
        rating: 5,
        withWhom: 'Cu iubita',
        location: 'Iași · Copou',
        notes: 'Pește la cuptor, plimbare de seară și zero telefon.',
      },
      {
        id: 'demo-exp-3',
        date: '2027-02-27',
        category: 'vacanta',
        title: 'Weekend de iarnă în Bucovina',
        rating: 5,
        withWhom: 'Cu iubita',
        location: 'Gura Humorului',
        notes: 'Aer curat de munte și 14 km pe jos prin pădure.',
      },
    ],
  };
}

/**
 * Scans user history for "On This Day" nostalgic flashbacks (Google Photos style):
 * checks exact 1+ years ago, 6 months ago, 3 months ago, 1 month ago, and (fallback) 1 week ago.
 */
export function computeOnThisDayMemories(
  state: CronicaState,
  todayISO = getTodayISO()
): OnThisDayMemory[] {
  const results: OnThisDayMemory[] = [];
  const usedDates = new Set<string>();

  const hasDataOnDate = (d: string): boolean => {
    if (state.dailyLogs[d]) return true;
    if (state.memories.some((m) => m.date === d)) return true;
    if ((state.experiences || []).some((e) => e.date === d)) return true;
    if (state.workouts.some((w) => w.date === d)) return true;
    if (state.readingSessions.some((r) => r.date === d)) return true;
    if (state.measurements.some((m) => m.date === d)) return true;
    return false;
  };

  const buildFlashback = (date: string, horizonLabel: string): OnThisDayMemory => {
    const snap: CityComputation = computeCityState(state, date, true);
    const log = state.dailyLogs[date];
    const mem =
      state.memories.find((m) => m.date === date && (m.photoPath || m.photoDataUrl)) ||
      state.memories.find((m) => m.date === date);
    const exp = (state.experiences || []).find((e) => e.date === date);
    const wrk = state.workouts.find((w) => w.date === date);
    const read = state.readingSessions.find((r) => r.date === date);
    const meas = state.measurements.find((m) => m.date === date);

    return {
      key: `${horizonLabel}-${date}`,
      horizonLabel,
      date,
      daysAgo: Math.max(1, daysBetweenISO(date, todayISO)),
      townHallLevelThen: snap.townHallLevel,
      townHallTitleThen: snap.townHallTitle,
      weightKgThen: meas?.weightKg ?? snap.stats.latestWeightKg,
      bookTitle: read?.bookTitle,
      workoutTitle: wrk?.title,
      memoryTitle: mem?.title,
      memoryBody: mem?.body,
      experienceTitle: exp?.title,
      experienceRating: exp?.rating,
      waterLiters: log?.waterMl ? Number((log.waterMl / 1000).toFixed(1)) : undefined,
      photoPath: mem?.photoPath || exp?.photoPath || meas?.photoFrontPath,
      legacyDataUrl: mem?.photoDataUrl || exp?.photoDataUrl || meas?.photoFrontDataUrl,
    };
  };

  // 1. Exact anniversary years ago (same MM-DD, previous years)
  const [curYear, curMonth, curDay] = todayISO.split('-').map(Number);
  for (let yr = curYear - 1; yr >= curYear - 10; yr--) {
    const candidate = `${yr}-${String(curMonth).padStart(2, '0')}-${String(curDay).padStart(2, '0')}`;
    if (hasDataOnDate(candidate) && !usedDates.has(candidate)) {
      usedDates.add(candidate);
      const diffY = curYear - yr;
      results.push(buildFlashback(candidate, diffY === 1 ? 'Acum 1 an' : `Acum ${diffY} ani`));
    }
  }

  // 2. 6 months (~182d), 3 months (~91d), 1 month (~30d), and 1 week (7d)
  const targets: { days: number; label: string }[] = [
    { days: 182, label: 'Acum 6 luni' },
    { days: 91, label: 'Acum 3 luni' },
    { days: 30, label: 'Acum 1 lună' },
    { days: 7, label: 'Acum 1 săptămână' },
  ];

  for (const t of targets) {
    // Allow ±1 day tolerance for 1m/3m/6m so month lengths (28/30/31) never miss!
    const offsets = t.days >= 30 ? [0, -1, 1] : [0];
    for (const off of offsets) {
      const candidate = addDaysISO(todayISO, -(t.days + off));
      if (candidate < todayISO && hasDataOnDate(candidate) && !usedDates.has(candidate)) {
        usedDates.add(candidate);
        results.push(buildFlashback(candidate, t.label));
        break;
      }
    }
  }

  return results;
}
