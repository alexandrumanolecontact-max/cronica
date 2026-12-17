import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  Compass,
  ImagePlus,
  MapPin,
  Scale,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCronica } from '../../context/CronicaContext';
import { TRANSFORMATION_ROADMAP } from '../../data/biblia2027';
import { savePhotoBlob } from '../../lib/photoStore';
import type { BuildingId, ChronicleMemory } from '../../types/cronica';
import { CronicaPhoto } from '../CronicaPhoto';
import { InsightsView } from '../chronicle/InsightsView';
import { TimeMachineView } from '../chronicle/TimeMachineView';
import { WorldMapView } from '../chronicle/WorldMapView';
import { LifeWrappedDeck } from '../chronicle/LifeWrappedDeck';
import { NarrativeChronicleView } from '../chronicle/NarrativeChronicleView';
import { TimeCapsulesView } from '../chronicle/TimeCapsulesView';
import { TavernaView } from '../chronicle/TavernaView';
import { StatsDashboardView } from '../chronicle/StatsDashboardView';

export type ChronicleTabId =
  | 'stats'
  | 'chronicler'
  | 'capsules'
  | 'taverna'
  | 'timemachine'
  | 'insights'
  | 'worldmap'
  | 'wrapped'
  | 'timeline'
  | 'measurements'
  | 'monuments'
  | 'roadmap';

export const ChronicleModule: React.FC<{
  initialTab?: ChronicleTabId;
  onNavigateBuilding?: (id: BuildingId) => void;
}> = ({ initialTab, onNavigateBuilding }) => {
  const {
    state,
    city,
    todayISO,
    cloudUser,
    addMemory,
    deleteMemory,
    addMeasurement,
    deleteMeasurement,
  } = useCronica();
  const [tab, setTab] = useState<ChronicleTabId>(initialTab || 'stats');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const readyCapsulesCount = useMemo(
    () => (state.timeCapsules || []).filter((c) => !c.openedAt && c.unlockDate <= todayISO).length,
    [state.timeCapsules, todayISO]
  );

  // Timeline search & new memory
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [memTitle, setMemTitle] = useState('');
  const [memLocation, setMemLocation] = useState('Iași');
  const [memCat, setMemCat] = useState<ChronicleMemory['category']>('amintire');
  const [memBody, setMemBody] = useState('');
  const [memKm, setMemKm] = useState('');
  const [memPhotoPath, setMemPhotoPath] = useState<string | undefined>(undefined);

  // Measurements form (core + v7.0 extended athletic & clinical biomarkers)
  const [weightKg, setWeightKg] = useState(String(city.stats.latestWeightKg));
  const [waistCm, setWaistCm] = useState('');
  const [energyAvg, setEnergyAvg] = useState('8');
  const [showExtraBiomarkers, setShowExtraBiomarkers] = useState(false);
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [thighCm, setThighCm] = useState('');
  const [ldlVal, setLdlVal] = useState('');
  const [restingHr, setRestingHr] = useState('');
  const [bpSys, setBpSys] = useState('');
  const [bpDia, setBpDia] = useState('');
  const [glucoseVal, setGlucoseVal] = useState('');
  const [measNotes, setMeasNotes] = useState('');
  const [photoFrontPath, setPhotoFrontPath] = useState<string | undefined>(undefined);
  const [photoSidePath, setPhotoSidePath] = useState<string | undefined>(undefined);

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: 'memories' | 'measurements',
    setter: (photoPath: string | undefined) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const path = await savePhotoBlob(folder, file, cloudUser?.id);
      setter(path);
    } catch {
      // ignore invalid image
    }
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim()) return;
    addMemory({
      date: todayISO,
      title: memTitle.trim(),
      location: memLocation.trim() || 'Iași',
      category: memCat,
      body: memBody.trim(),
      photoPath: memPhotoPath,
      kmTraveled: memKm ? Number(memKm) : undefined,
    });
    setMemTitle('');
    setMemBody('');
    setMemKm('');
    setMemPhotoPath(undefined);
  };

  const handleAddMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightKg && !waistCm && !ldlVal && !armCm && !restingHr) return;
    addMeasurement({
      date: todayISO,
      weightKg: weightKg ? Number(weightKg) : undefined,
      waistCm: waistCm ? Number(waistCm) : undefined,
      energyAvg: energyAvg ? Number(energyAvg) : undefined,
      bodyFatPct: bodyFatPct ? Number(bodyFatPct) : undefined,
      chestCm: chestCm ? Number(chestCm) : undefined,
      armCm: armCm ? Number(armCm) : undefined,
      thighCm: thighCm ? Number(thighCm) : undefined,
      ldlCholesterol: ldlVal ? Number(ldlVal) : undefined,
      restingHr: restingHr ? Number(restingHr) : undefined,
      bloodPressureSys: bpSys ? Number(bpSys) : undefined,
      bloodPressureDia: bpDia ? Number(bpDia) : undefined,
      glucoseMgDl: glucoseVal ? Number(glucoseVal) : undefined,
      photoFrontPath,
      photoSidePath,
      notes: measNotes.trim() || undefined,
    });
    setWaistCm('');
    setBodyFatPct('');
    setChestCm('');
    setArmCm('');
    setThighCm('');
    setLdlVal('');
    setRestingHr('');
    setBpSys('');
    setBpDia('');
    setGlucoseVal('');
    setMeasNotes('');
    setPhotoFrontPath(undefined);
    setPhotoSidePath(undefined);
  };

  const filteredMemories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.memories.filter((m) => {
      if (catFilter !== 'all' && m.category !== catFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q) ||
        m.date.includes(q)
      );
    });
  }, [state.memories, query, catFilter]);

  const weightChartData = useMemo(() => {
    return [...state.measurements]
      .filter((m) => typeof m.weightKg === 'number')
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({
        date: m.date.slice(5),
        kg: m.weightKg,
        talie: m.waistCm,
      }));
  }, [state.measurements]);

  const unlockedCount = city.achievements.filter((a) => a.unlocked).length;
  const weightDelta = Number((city.stats.latestWeightKg - state.profile.startingWeightKg).toFixed(1));

  // Group all 12 Archive views into 4 clean, zero-scroll Pillars
  type ChroniclePillar = 'stats_group' | 'calendar_group' | 'story_group' | 'taverna_group';
  const PILLAR_SUBTABS: Record<
    ChroniclePillar,
    { id: ChronicleTabId; label: string }[]
  > = {
    stats_group: [
      { id: 'stats', label: 'RPG & Grafice' },
      { id: 'insights', label: 'Insights' },
      { id: 'measurements', label: 'Corp' },
      { id: 'roadmap', label: '6 Luni' },
    ],
    calendar_group: [
      { id: 'timemachine', label: 'Pe Zile' },
      { id: 'timeline', label: 'Jurnal Foto' },
      { id: 'worldmap', label: 'Harta Lumii' },
    ],
    story_group: [
      { id: 'chronicler', label: 'Cronicar' },
      { id: 'wrapped', label: 'Wrapped' },
      {
        id: 'capsules',
        label: readyCapsulesCount > 0 ? `Capsule (${readyCapsulesCount}!)` : 'Capsule',
      },
      { id: 'monuments', label: `Trofee (${unlockedCount})` },
    ],
    taverna_group: [{ id: 'taverna', label: 'Tavernă' }],
  };

  const activePillar: ChroniclePillar =
    tab === 'timemachine' || tab === 'timeline' || tab === 'worldmap'
      ? 'calendar_group'
      : tab === 'chronicler' || tab === 'wrapped' || tab === 'capsules' || tab === 'monuments'
        ? 'story_group'
        : tab === 'taverna'
          ? 'taverna_group'
          : 'stats_group';

  const currentSubtabs = PILLAR_SUBTABS[activePillar];

  return (
    <div className="space-y-3">
      {/* 4 Clean Primary Pillars (zero horizontal scroll hunting!) */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#E6DAC4] p-1">
          {[
            { pillar: 'stats_group' as ChroniclePillar, firstTab: 'stats' as ChronicleTabId, label: 'Statistici' },
            { pillar: 'calendar_group' as ChroniclePillar, firstTab: 'timemachine' as ChronicleTabId, label: 'Calendar' },
            {
              pillar: 'story_group' as ChroniclePillar,
              firstTab: 'chronicler' as ChronicleTabId,
              label: readyCapsulesCount > 0 ? `Cronică •` : 'Cronică',
            },
            { pillar: 'taverna_group' as ChroniclePillar, firstTab: 'taverna' as ChronicleTabId, label: 'Tavernă' },
          ].map((p) => (
            <button
              key={p.pillar}
              type="button"
              onClick={() => setTab(p.firstTab)}
              className={`rounded-lg px-1.5 py-2 text-[11px] font-bold transition ${
                activePillar === p.pillar
                  ? 'bg-[#2C241E] text-[#F6ECE0] shadow-xs'
                  : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Clean Secondary Pill Row (only when pillar has >1 sub-view) */}
        {currentSubtabs.length > 1 && (
          <div className="flex flex-wrap gap-1.5 px-0.5">
            {currentSubtabs.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setTab(st.id)}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                  tab === st.id
                    ? 'bg-[#355E43] text-white shadow-xs'
                    : 'border border-[#D8CAB0] bg-[#FAF6EC] text-[#5C4E42] hover:bg-[#EFE7D6]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* v7.0 RPG QUANTIFIED-SELF STATISTICS & CHARTS CENTER */}
      {tab === 'stats' && <StatsDashboardView />}

      {/* NEW v5.0 LIVING CHRONICLE, WAX-SEALED CAPSULES & TAVERNA */}
      {tab === 'chronicler' && <NarrativeChronicleView />}
      {tab === 'capsules' && <TimeCapsulesView />}
      {tab === 'taverna' && <TavernaView />}

      {/* v2.5 ARCHIVE TABS */}
      {tab === 'timemachine' && <TimeMachineView onNavigateBuilding={onNavigateBuilding} />}
      {tab === 'insights' && <InsightsView />}
      {tab === 'worldmap' && <WorldMapView />}
      {tab === 'wrapped' && <LifeWrappedDeck />}

      {/* 1. LIFE TIMELINE & PHOTO MEMORIES (Google Photos + Maps Timeline Spirit) */}
      {tab === 'timeline' && (
        <div className="space-y-3.5">
          <form onSubmit={handleAddMemory} className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
              <Camera className="h-4 w-4 text-[#9E6E3B]" /> Adaugă Amintire / Poză în Cronologia Vieții
            </div>
            <input
              type="text"
              required
              value={memTitle}
              onChange={(e) => setMemTitle(e.target.value)}
              placeholder="ex. Plimbare dimineața prin Copou / Primul eveniment foto..."
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-semibold text-[#2C241E]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={memLocation}
                onChange={(e) => setMemLocation(e.target.value)}
                placeholder="Locație (Iași)"
                className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs text-[#2C241E]"
              />
              <select
                value={memCat}
                onChange={(e) => setMemCat(e.target.value as ChronicleMemory['category'])}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs text-[#2C241E]"
              >
                <option value="amintire">Amintire</option>
                <option value="foto">Fotografie</option>
                <option value="calatorie">Călătorie</option>
                <option value="progres">Progres</option>
                <option value="milestone">Milestone</option>
              </select>
              <input
                type="number"
                step="0.1"
                value={memKm}
                onChange={(e) => setMemKm(e.target.value)}
                placeholder="km (opț.)"
                className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs text-[#2C241E] tabular-nums"
              />
            </div>
            <textarea
              rows={2}
              value={memBody}
              onChange={(e) => setMemBody(e.target.value)}
              placeholder="Povestea momentului, gânduri, oameni sau locuri..."
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C6B698] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#4E4136] hover:bg-white">
                <ImagePlus className="h-4 w-4 text-[#9E6E3B]" />
                {memPhotoPath ? 'Poză salvată (Blob) ✓' : 'Atașează poză'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e, 'memories', setMemPhotoPath)}
                />
              </label>
              <button
                type="submit"
                className="rounded-xl bg-[#9E6E3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#865B2F]"
              >
                Gravează în Cronică
              </button>
            </div>
            {memPhotoPath && (
              <CronicaPhoto
                photoPath={memPhotoPath}
                alt="Previzualizare amintire"
                className="max-h-36 w-full rounded-xl object-cover"
              />
            )}
          </form>

          {/* Search & Filter */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8A7A68]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Caută după dată (2027-01), loc sau cuvânt..."
                className="w-full rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] py-2 pl-8 pr-3 text-xs text-[#2C241E]"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] px-2.5 py-2 text-xs font-semibold text-[#4E4136]"
            >
              <option value="all">Toate</option>
              <option value="milestone">Milestone</option>
              <option value="amintire">Amintiri</option>
              <option value="foto">Foto</option>
              <option value="calatorie">Călătorii</option>
              <option value="progres">Progres</option>
            </select>
          </div>

          {/* Timeline Feed */}
          <div className="space-y-2.5">
            {filteredMemories.map((m) => (
              <article key={m.id} className="overflow-hidden rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC]">
                {(m.photoPath || m.photoDataUrl) && (
                  <CronicaPhoto
                    photoPath={m.photoPath}
                    legacyDataUrl={m.photoDataUrl}
                    alt={m.title}
                    className="max-h-52 w-full object-cover"
                  />
                )}
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase text-[#8A6228]">
                        <span>{m.date}</span>
                        <span>· {m.category}</span>
                        {m.location && (
                          <span className="inline-flex items-center gap-0.5 text-[#5C4E42]">
                            · <MapPin className="h-3 w-3" /> {m.location}
                          </span>
                        )}
                        {m.kmTraveled ? <span>· {m.kmTraveled} km</span> : null}
                      </div>
                      <h5 className="mt-0.5 font-display text-sm font-bold text-[#2C241E]">{m.title}</h5>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteMemory(m.id)}
                      className="rounded p-1 text-[#A49482] hover:text-[#9A3A29]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {m.body && <p className="mt-1.5 text-xs leading-relaxed text-[#4E4136]">{m.body}</p>}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* 2. BI-WEEKLY BODY MEASUREMENTS & PROGRESS PHOTOS */}
      {tab === 'measurements' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
              <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Greutate</div>
              <div className="font-display text-lg font-bold text-[#2C241E] tabular-nums">
                {city.stats.latestWeightKg} kg
              </div>
              <div className="text-[10px] text-[#355E43] tabular-nums">
                {weightDelta <= 0 ? `${weightDelta} kg` : `+${weightDelta} kg`}
              </div>
            </div>
            <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
              <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Talie Buric</div>
              <div className="font-display text-lg font-bold text-[#2C241E] tabular-nums">
                {city.stats.latestWaistCm ? `${city.stats.latestWaistCm} cm` : '—'}
              </div>
              <div className="text-[10px] text-[#6B5B4D]">Țintă: -4–6 cm</div>
            </div>
            <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
              <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Țintă Corp</div>
              <div className="font-display text-lg font-bold text-[#355E43] tabular-nums">
                {state.profile.targetWeightKg} kg
              </div>
              <div className="text-[10px] text-[#6B5B4D]">1.79 m atletic</div>
            </div>
          </div>

          {weightChartData.length >= 2 && (
            <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
              <div className="mb-2 text-xs font-bold text-[#2C241E]">Evoluție Greutate (kg)</div>
              <div className="h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData}>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B5B4D' }} />
                    <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 10, fill: '#6B5B4D' }} width={32} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#2C241E',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#F6F1E5',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="kg" stroke="#355E43" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <form onSubmit={handleAddMeasurement} className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
              <Scale className="h-4 w-4 text-[#355E43]" /> Jurnal Măsurători Bi-Săptămânale (Ziua 1 / 14 / 30...)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[10px] font-semibold text-[#5C4E42]">Greutate (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs font-bold tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-semibold text-[#5C4E42]">Talie (cm)</span>
                <input
                  type="number"
                  step="0.5"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                  placeholder="ex. 88"
                  className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs font-bold tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[10px] font-semibold text-[#5C4E42]">Energie (1-10)</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={energyAvg}
                  onChange={(e) => setEnergyAvg(e.target.value)}
                  className="mt-0.5 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs font-bold tabular-nums"
                />
              </label>
            </div>

            {/* Expandable v7.0 Extended Athletic & Clinical Biomarkers */}
            <button
              type="button"
              onClick={() => setShowExtraBiomarkers((v) => !v)}
              className="text-[11px] font-bold text-[#8A5F24] underline decoration-dotted hover:text-[#5C3D12]"
            >
              {showExtraBiomarkers
                ? '▾ Ascunde biomarkeri extra (Mușchi, LDL, Puls, Tensiune)'
                : '▸ Adaugă biomarkeri extra (Mușchi cm, % Grăsime, LDL, Puls repaus, Tensiune)'}
            </button>

            {showExtraBiomarkers && (
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#DFD2BA] bg-[#FAF6EC] p-2.5">
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">Grăsime (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFatPct}
                    onChange={(e) => setBodyFatPct(e.target.value)}
                    placeholder="18.5"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">Piept (cm)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={chestCm}
                    onChange={(e) => setChestCm(e.target.value)}
                    placeholder="101"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">Braț (cm)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={armCm}
                    onChange={(e) => setArmCm(e.target.value)}
                    placeholder="35"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">Coapsă (cm)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={thighCm}
                    onChange={(e) => setThighCm(e.target.value)}
                    placeholder="56"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">LDL (mg/dL)</span>
                  <input
                    type="number"
                    value={ldlVal}
                    onChange={(e) => setLdlVal(e.target.value)}
                    placeholder="145"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">Puls repaus</span>
                  <input
                    type="number"
                    value={restingHr}
                    onChange={(e) => setRestingHr(e.target.value)}
                    placeholder="64 bpm"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">TA Sistol.</span>
                  <input
                    type="number"
                    value={bpSys}
                    onChange={(e) => setBpSys(e.target.value)}
                    placeholder="120"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">TA Diastol.</span>
                  <input
                    type="number"
                    value={bpDia}
                    onChange={(e) => setBpDia(e.target.value)}
                    placeholder="80"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#5C4E42]">Glicemie</span>
                  <input
                    type="number"
                    value={glucoseVal}
                    onChange={(e) => setGlucoseVal(e.target.value)}
                    placeholder="88"
                    className="mt-0.5 w-full rounded-lg border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
                  />
                </label>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C6B698] bg-[#FAF6EC] px-2.5 py-1.5 text-[11px] font-semibold text-[#4E4136]">
                <ImagePlus className="h-3.5 w-3.5" /> {photoFrontPath ? 'Poză Față ✓' : 'Poză Față (privat)'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e, 'measurements', setPhotoFrontPath)}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C6B698] bg-[#FAF6EC] px-2.5 py-1.5 text-[11px] font-semibold text-[#4E4136]">
                <ImagePlus className="h-3.5 w-3.5" /> {photoSidePath ? 'Poză Profil ✓' : 'Poză Profil (privat)'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e, 'measurements', setPhotoSidePath)}
                />
              </label>
            </div>
            <input
              type="text"
              value={measNotes}
              onChange={(e) => setMeasNotes(e.target.value)}
              placeholder="Notiță progres (ex. Ziua 14 — zero balonare, postură mai dreaptă)..."
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs"
            />
            <button type="submit" className="w-full rounded-xl bg-[#355E43] py-2 text-xs font-bold text-white">
              Salvează Măsurătoarea
            </button>
          </form>

          <div className="space-y-2">
            {state.measurements.map((m) => (
              <div key={m.id} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3 text-xs">
                <div className="flex items-center justify-between font-bold text-[#2C241E]">
                  <span>{m.date}</span>
                  <button
                    type="button"
                    onClick={() => deleteMeasurement(m.id)}
                    className="p-1 text-[#A49482] hover:text-[#9A3A29]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-[11px] font-semibold text-[#4E4136] tabular-nums">
                  {m.weightKg && <span>Greutate: {m.weightKg} kg</span>}
                  {m.waistCm && <span>Talie: {m.waistCm} cm</span>}
                  {m.bodyFatPct && <span>Grăsime: {m.bodyFatPct}%</span>}
                  {m.chestCm && <span>Piept: {m.chestCm} cm</span>}
                  {m.armCm && <span>Braț: {m.armCm} cm</span>}
                  {m.thighCm && <span>Coapsă: {m.thighCm} cm</span>}
                  {m.ldlCholesterol && <span>LDL: {m.ldlCholesterol} mg/dL</span>}
                  {m.restingHr && <span>Puls: {m.restingHr} bpm</span>}
                  {m.bloodPressureSys && m.bloodPressureDia && (
                    <span>TA: {m.bloodPressureSys}/{m.bloodPressureDia}</span>
                  )}
                  {m.glucoseMgDl && <span>Glicemie: {m.glucoseMgDl}</span>}
                  {m.energyAvg && <span>Energie: {m.energyAvg}/10</span>}
                </div>
                {(m.photoFrontPath || m.photoSidePath || m.photoFrontDataUrl || m.photoSideDataUrl) && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(m.photoFrontPath || m.photoFrontDataUrl) && (
                      <CronicaPhoto
                        photoPath={m.photoFrontPath}
                        legacyDataUrl={m.photoFrontDataUrl}
                        alt="Față"
                        className="h-28 w-full rounded-lg object-cover"
                      />
                    )}
                    {(m.photoSidePath || m.photoSideDataUrl) && (
                      <CronicaPhoto
                        photoPath={m.photoSidePath}
                        legacyDataUrl={m.photoSideDataUrl}
                        alt="Profil"
                        className="h-28 w-full rounded-lg object-cover"
                      />
                    )}
                  </div>
                )}
                {m.notes && <p className="mt-1 italic text-[#6B5B4D]">{m.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. MONUMENTS & REAL ACHIEVEMENTS */}
      {tab === 'monuments' && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-3 text-xs text-[#4E4136]">
            <Trophy className="mr-1.5 inline h-4 w-4 text-[#B57F2E]" />
            <strong>Galeria Monumentelor ({unlockedCount}/{city.achievements.length} deblocate):</strong> Fiecare
            realizare reală ridică un monument permanent în Piața Cronicilor.
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {city.achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded-2xl border p-3 ${
                  a.unlocked
                    ? 'border-[#C69A52] bg-gradient-to-br from-[#FBF2DC] to-[#EFE0BE]'
                    : 'border-[#D8CAB0] bg-[#FAF6EC]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        a.unlocked ? 'bg-[#A97A38] text-white' : 'bg-[#E5DAC5] text-[#7D6E5D]'
                      }`}
                    >
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#2C241E]">{a.title}</div>
                      <div className="text-[10px] font-bold text-[#7A5B2C] tabular-nums">{a.progressText}</div>
                    </div>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-[#5C4E42]">{a.description}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#DFD2BA]">
                  <div
                    style={{ width: `${Math.max(3, a.progressPercent)}%` }}
                    className={`h-full rounded-full ${a.unlocked ? 'bg-[#355E43]' : 'bg-[#B57F2E]'}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. TRANSFORMATION ROADMAP (30 Days / 3 Months / 6 Months — Chapter 9) */}
      {tab === 'roadmap' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-3 text-xs text-[#4E4136]">
            <Compass className="mr-1.5 inline h-4 w-4 text-[#355E43]" />
            <strong>Harta Rezultatelor Realiste (Capitolul 9):</strong> Dacă respecți sistemul în proporție de 85–90%,
            iată ce se întâmplă la 30 zile, 3 luni și 6 luni.
          </div>
          {TRANSFORMATION_ROADMAP.map((r) => {
            const pct = Math.min(100, Math.round((city.stats.totalDaysLogged / r.daysTarget) * 100));
            return (
              <div key={r.horizon} className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#2C241E]">{r.horizon}</h4>
                  <span className="rounded-full bg-[#EFE7D6] px-2.5 py-0.5 text-[11px] font-bold text-[#6E563B] tabular-nums">
                    {city.stats.totalDaysLogged}/{r.daysTarget} zile ({pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E3D8C2]">
                  <div style={{ width: `${Math.max(3, pct)}%` }} className="h-full rounded-full bg-[#355E43]" />
                </div>
                <dl className="mt-2.5 space-y-1.5 text-xs">
                  <div>
                    <dt className="font-bold text-[#8A5434]">Corp & Compoziție:</dt>
                    <dd className="text-[#4E4136]">{r.body}</dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#355E43]">Sănătate, LDL & Genunchi:</dt>
                    <dd className="text-[#4E4136]">{r.health}</dd>
                  </div>
                  <div>
                    <dt className="font-bold text-[#446072]">Carieră, Bani & Mental:</dt>
                    <dd className="text-[#4E4136]">{r.career}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
