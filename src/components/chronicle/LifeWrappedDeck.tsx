import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  BookOpen,
  Brain,
  Castle,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Coins,
  Download,
  Droplets,
  Dumbbell,
  Globe2,
  Sparkles,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { computeInsights } from '../../engine/insightsEngine';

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

export const LifeWrappedDeck: React.FC = () => {
  const { state, city, todayISO } = useCronica();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [periodKey, setPeriodKey] = useState<string>('all'); // 'all' | 'YYYY' | 'YYYY-MM'
  const [slideIdx, setSlideIdx] = useState(0);
  const [exporting, setExporting] = useState(false);

  // Build available years & months dynamically from real logs + current year/2027
  const periodOptions = useMemo(() => {
    const years = new Set<string>([todayISO.slice(0, 4), '2027']);
    const months = new Set<string>([todayISO.slice(0, 7)]);
    Object.keys(state.dailyLogs).forEach((d) => {
      years.add(d.slice(0, 4));
      months.add(d.slice(0, 7));
    });
    state.workouts.forEach((w) => {
      years.add(w.date.slice(0, 4));
      months.add(w.date.slice(0, 7));
    });
    state.travelEntries.forEach((t) => {
      years.add(t.date.slice(0, 4));
      months.add(t.date.slice(0, 7));
    });
    (state.experiences || []).forEach((e) => {
      years.add(e.date.slice(0, 4));
      months.add(e.date.slice(0, 7));
    });

    const list: { value: string; label: string }[] = [{ value: 'all', label: 'Toată Cronica (All-Time)' }];
    Array.from(years)
      .sort()
      .reverse()
      .forEach((y) => list.push({ value: y, label: `Tot Anul ${y}` }));
    Array.from(months)
      .sort()
      .reverse()
      .forEach((ym) => {
        const [y, m] = ym.split('-');
        list.push({ value: ym, label: `${MONTHS_RO[Number(m) - 1] || m} ${y}` });
      });
    return list;
  }, [state, todayISO]);

  // Period-filtered statistics for all 7 Wrapped slides
  const wrapped = useMemo(() => {
    const matches = (d: string) => periodKey === 'all' || d.startsWith(periodKey);
    const logs = Object.values(state.dailyLogs).filter((l) => matches(l.date));
    const workouts = state.workouts.filter((w) => matches(w.date));
    const reading = state.readingSessions.filter((r) => matches(r.date));
    const deepWork = state.deepWorkSessions.filter((dw) => matches(dw.date));
    const outreach = state.outreachContacts.filter((o) => !o.contactedAt || matches(o.contactedAt));
    const finances = state.financialEntries.filter((f) => matches(f.date));
    const memories = state.memories.filter((m) => matches(m.date));
    const travels = state.travelEntries.filter((t) => matches(t.date));
    const experiences = (state.experiences || []).filter((e) => matches(e.date));

    const waterL = Number((logs.reduce((s, l) => s + (l.waterMl || 0), 0) / 1000).toFixed(1));
    const cleanDays = logs.filter((l) => l.habits.menu_respected && l.habits.no_junk).length;
    const detoxDays = logs.filter((l) => l.habits.phone_away_evening || l.habits.airplane_morning).length;
    const sleepLogs = logs.filter((l) => l.sleepHours && l.sleepHours > 0);
    const avgSleep =
      sleepLogs.length > 0
        ? Number((sleepLogs.reduce((s, l) => s + (l.sleepHours || 0), 0) / sleepLogs.length).toFixed(1))
        : 0;
    const backDays = logs.filter((l) => l.habits.back_routine).length;

    const totalTonnageKg = workouts.reduce((s, w) => s + (w.totalVolumeKg || 0), 0);
    const carsEquivalent = Number((totalTonnageKg / 1400).toFixed(1));
    const gymKm = workouts.reduce((s, w) => s + (w.treadmillKm || 0), 0);

    const pagesRead = reading.reduce((s, r) => s + r.pagesRead, 0);
    const booksFinished = state.books.filter((b) => b.status === 'finished' && (!b.finishedAt || matches(b.finishedAt)));

    const deepWorkHours = Number((deepWork.reduce((s, d) => s + d.durationMin, 0) / 60).toFixed(1));
    const incomeRon = finances.filter((f) => f.type !== 'economii_casa').reduce((s, f) => s + f.amountRon, 0);
    const houseRon = finances.filter((f) => f.type === 'economii_casa').reduce((s, f) => s + f.amountRon, 0);
    const outreachCount = outreach.filter((o) => o.status !== 'de_contactat').length;

    const walkMapKm = Number(
      (travels.filter((t) => t.mode === 'walking').reduce((s, t) => s + t.distanceKm, 0) + gymKm).toFixed(1)
    );
    const driveMapKm = Number(
      travels.filter((t) => t.mode === 'driving').reduce((s, t) => s + t.distanceKm, 0).toFixed(1)
    );
    const uniqueCities = Array.from(new Set(travels.map((t) => t.city).filter(Boolean) as string[]));

    const moviesCount = experiences.filter((e) => e.category === 'film').length;
    const seriesCount = experiences.filter((e) => e.category === 'serial').length;
    const diningCount = experiences.filter((e) => e.category === 'restaurant').length;
    const gamesCount = experiences.filter((e) => e.category === 'joc').length;
    const tripsOutingsCount = experiences.filter((e) => e.category === 'iesire' || e.category === 'vacanta').length;
    const topExperience =
      experiences.length > 0
        ? [...experiences].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0]
        : null;

    const insights = computeInsights(state);
    const periodLabel = periodOptions.find((o) => o.value === periodKey)?.label || 'Cronica';

    return {
      periodLabel,
      daysLogged: logs.length,
      workoutsCount: workouts.length,
      totalTonnageKg,
      carsEquivalent,
      backDays,
      waterL,
      cleanDays,
      detoxDays,
      avgSleep,
      pagesRead,
      booksFinished,
      deepWorkHours,
      incomeRon,
      houseRon,
      outreachCount,
      walkMapKm,
      driveMapKm,
      uniqueCities,
      memoriesCount: memories.length,
      photosCount:
        memories.filter((m) => Boolean(m.photoPath || m.photoDataUrl)).length +
        experiences.filter((e) => Boolean(e.photoPath || e.photoDataUrl)).length,
      experiencesCount: experiences.length,
      moviesCount,
      seriesCount,
      diningCount,
      gamesCount,
      tripsOutingsCount,
      topExperience,
      topInsight: insights.topHeadline,
    };
  }, [state, periodKey, periodOptions]);

  const slides = [
    {
      id: 'cover',
      bg: 'from-[#231B15] via-[#34261B] to-[#1D3025]',
      accent: '#F0CC83',
      tag: 'CRONICA WRAPPED',
      icon: Castle,
      title: state.profile.cityName,
      subtitle: wrapped.periodLabel,
      bigStat: `TH ${city.townHallLevel}`,
      bigLabel: city.townHallTitle,
      bullets: [
        `${wrapped.daysLogged} zile înregistrate în cronică`,
        `Cel mai bun streak: ${city.bestStreak} zile consecutive`,
        `${city.population} săteni · ${city.stats.constructionsCount} construcții pe hartă`,
      ],
    },
    {
      id: 'strength',
      bg: 'from-[#361D17] via-[#4D281D] to-[#231814]',
      accent: '#F3B48A',
      tag: 'CAZARMA & ARENA',
      icon: Dumbbell,
      title: 'Forță, Spate & Genunchi',
      subtitle: 'Disciplina fizică acasă',
      bigStat: `${(wrapped.totalTonnageKg / 1000).toFixed(1)} t`,
      bigLabel:
        wrapped.carsEquivalent >= 0.5
          ? `echivalentul a ~${wrapped.carsEquivalent} mașini ridicate`
          : 'volum total ridicat acasă',
      bullets: [
        `${wrapped.workoutsCount} antrenamente finalizate`,
        `${wrapped.backDays} dimineți cu rutina de 10 min pentru spate`,
        `Pregătire Revenire la Tenis: ${city.stats.tennisReadinessPercent}% · Greutate: ${city.stats.latestWeightKg} kg`,
      ],
    },
    {
      id: 'health',
      bg: 'from-[#182E26] via-[#214235] to-[#18262E]',
      accent: '#8CE0B3',
      tag: 'APOTECARUL & SOMNUL',
      icon: Droplets,
      title: 'Hidratare, LDL & Refacere',
      subtitle: 'Grijă reală pentru corp',
      bigStat: `${wrapped.waterL} L`,
      bigLabel: 'apă băută cumulat',
      bullets: [
        `${wrapped.cleanDays} zile cu meniu curat anti-colesterol`,
        `Medie somn: ${wrapped.avgSleep > 0 ? `${wrapped.avgSleep} ore/noapte` : 'în curs de colectare'}`,
        `${wrapped.detoxDays} zile cu telefonul ținut departe dimineața/seara`,
      ],
    },
    {
      id: 'library',
      bg: 'from-[#1D2B38] via-[#283D4F] to-[#1C222D]',
      accent: '#9ECAE6',
      tag: 'BIBLIOTECA',
      icon: BookOpen,
      title: 'Minte & Lectură',
      subtitle: 'Cărțile tale fizice',
      bigStat: `${wrapped.pagesRead}`,
      bigLabel: 'pagini reale citite',
      bullets: [
        `${wrapped.booksFinished.length} cărți terminate integral`,
        wrapped.booksFinished.length > 0
          ? `Titluri: ${wrapped.booksFinished.map((b) => b.title).slice(0, 2).join(', ')}`
          : `În curs: ${state.books[0]?.title || 'Biblioteca ta'}`,
        `${city.resourcesProduced.scrolls} Pergamente produse în total`,
      ],
    },
    {
      id: 'guild',
      bg: 'from-[#332514] via-[#4A361C] to-[#231B12]',
      accent: '#F5CE7A',
      tag: 'GHILDA & TREZORERIA',
      icon: Coins,
      title: 'Focus, Fotografie & Bani',
      subtitle: 'Acțiune care învinge inerția',
      bigStat: `${wrapped.deepWorkHours} h`,
      bigLabel: 'Deep Work fără distrageri',
      bullets: [
        `${wrapped.outreachCount} contacte locale Iași / aplicații QA trimise`,
        `Venituri înregistrate: ${wrapped.incomeRon.toLocaleString('ro-RO')} RON`,
        `Economii Fond Casă: ${wrapped.houseRon.toLocaleString('ro-RO')} RON`,
      ],
    },
    {
      id: 'world',
      bg: 'from-[#1F2C24] via-[#2E3F31] to-[#2A2218]',
      accent: '#E9C57E',
      tag: 'HARTA LUMII REALE',
      icon: Globe2,
      title: 'Drumuri & Amintiri',
      subtitle: 'Maps Timeline · GPX · Jurnal Foto',
      bigStat: `${wrapped.walkMapKm} km`,
      bigLabel: `pe jos & bandă · ${wrapped.driveMapKm} km cu mașina`,
      bullets: [
        wrapped.uniqueCities.length > 0
          ? `Orașe vizitate (${wrapped.uniqueCities.length}): ${wrapped.uniqueCities.slice(0, 4).join(', ')}`
          : 'Importă Google Maps Timeline sau GPX pentru harta orașelor',
        `${wrapped.memoriesCount} amintiri gravate în Piața Cronicilor`,
        `${wrapped.photosCount} fotografii personale păstrate în arhivă`,
      ],
    },
    {
      id: 'taverna',
      bg: 'from-[#2D1F2E] via-[#462939] to-[#261B1A]',
      accent: '#F4B992',
      tag: 'TAVERNA & CULTURĂ',
      icon: Coffee,
      title: 'Partea Frumoasă a Vieții',
      subtitle: 'Filme · Localuri · Jocuri · Vacanțe',
      bigStat: `${wrapped.experiencesCount}`,
      bigLabel: `experiențe culturale & ieșiri salvate`,
      bullets: [
        `Ai văzut ${wrapped.moviesCount} filme & ${wrapped.seriesCount} seriale, ai citit ${wrapped.booksFinished.length} cărți și ai vizitat ${wrapped.uniqueCities.length} orașe.`,
        `${wrapped.diningCount} restaurante/cafenele · ${wrapped.gamesCount} jocuri · ${wrapped.tripsOutingsCount} ieșiri & vacanțe`,
        wrapped.topExperience
          ? `Preferata perioadei: „${wrapped.topExperience.title}” (${wrapped.topExperience.rating}★${wrapped.topExperience.withWhom ? `, ${wrapped.topExperience.withWhom}` : ''})`
          : 'Adaugă în Tavernă filmele, jocurile și localurile tale favorite pentru Wrapped!',
      ],
    },
    {
      id: 'insight',
      bg: 'from-[#261E2E] via-[#34263D] to-[#1D242B]',
      accent: '#E8C4F0',
      tag: 'DESCOPERIREA TA #1',
      icon: Brain,
      title: 'Adevărul Tău Matematic',
      subtitle: `${state.profile.cityName} · ${wrapped.periodLabel}`,
      bigStat: `${city.achievements.filter((a) => a.unlocked).length}/${city.achievements.length}`,
      bigLabel: 'Monumente ale Cronicii deblocate',
      bullets: [wrapped.topInsight],
    },
  ];

  const current = slides[slideIdx];
  const Icon = current.icon;

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        skipFonts: true,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `cronica-wrapped-${periodKey}-slide-${slideIdx + 1}.png`;
      a.click();
    } catch {
      // ignore rendering error
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Period Selector & PNG Export Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select
          value={periodKey}
          onChange={(e) => {
            setPeriodKey(e.target.value);
            setSlideIdx(0);
          }}
          className="flex-1 rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] px-3 py-2 text-xs font-bold text-[#2C241E]"
        >
          {periodOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={exporting}
          onClick={handleExportPng}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2C241E] px-3.5 py-2 text-xs font-bold text-[#F6ECE0] shadow transition hover:bg-[#3F342B] active:scale-95 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5 text-[#E5B863]" />
          {exporting ? 'Se generează...' : 'Exportă PNG'}
        </button>
      </div>

      {/* Interactive Story Slide Card (Export Target for html-to-image!) */}
      <div
        ref={cardRef}
        className={`relative overflow-hidden rounded-3xl border-2 border-[#C8AE82]/60 bg-gradient-to-br ${current.bg} p-5 text-[#F6ECE0] shadow-xl`}
      >
        {/* Top Story Progress Bars */}
        <div className="mb-4 flex gap-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIdx(idx)}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"
              aria-label={`Slide ${idx + 1}`}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  idx <= slideIdx ? 'w-full bg-[#F0CC83]' : 'w-0'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Slide Header */}
        <div className="flex items-center justify-between">
          <span
            style={{ color: current.accent }}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest"
          >
            <Sparkles className="h-3 w-3" /> {current.tag}
          </span>
          <span className="text-[11px] font-semibold text-white/65 tabular-nums">
            {slideIdx + 1} / {slides.length}
          </span>
        </div>

        {/* Hero Metric */}
        <div className="my-5 flex items-center gap-3.5">
          <div
            style={{ borderColor: `${current.accent}55` }}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border bg-black/25"
          >
            <Icon className="h-7 w-7" style={{ color: current.accent }} />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold leading-tight text-[#FFF8EA]">{current.title}</h3>
            <p className="text-xs text-white/70">{current.subtitle}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/12 bg-black/25 px-4 py-4 text-center">
          <div
            style={{ color: current.accent }}
            className="font-display text-4xl font-bold tracking-tight tabular-nums"
          >
            {current.bigStat}
          </div>
          <div className="mt-1 text-xs font-medium text-[#E8DCC8]">{current.bigLabel}</div>
        </div>

        {/* Highlights List */}
        <ul className="mt-4 space-y-2">
          {current.bullets.map((b, i) => (
            <li
              key={i}
              className="rounded-xl border border-white/10 bg-white/6 px-3 py-2 text-xs leading-relaxed text-[#F2E7D5]"
            >
              {b}
            </li>
          ))}
        </ul>

        {/* Footer Signature for exported PNG */}
        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-white/55">
          <span className="font-display font-bold tracking-wider">CRONICA · {state.profile.cityName}</span>
          <span>{state.profile.location}</span>
        </div>
      </div>

      {/* Previous / Next Navigation Controls */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={slideIdx === 0}
          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] px-3.5 py-2 text-xs font-bold text-[#2C241E] disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> Înapoi
        </button>

        <div className="flex items-center gap-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIdx(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === slideIdx ? 'w-5 bg-[#2C241E]' : 'w-2 bg-[#C8B99E]'
              }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={slideIdx === slides.length - 1}
          onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
          className="inline-flex items-center gap-1 rounded-xl bg-[#A97A38] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          Următorul <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
