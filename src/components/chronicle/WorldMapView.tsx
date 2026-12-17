import React, { useMemo, useState } from 'react';
import { Car, Footprints, Globe2, MapPin, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { createDemoTravelEntries, parseGoogleTimelineJson, parseGpxXml } from '../../lib/geoParser';
import type { TravelMode } from '../../types/cronica';

// Stylized Romania outline coordinates [lat, lng] for offline vintage parchment map
const ROMANIA_POLY: [number, number][] = [
  [48.25, 26.7],
  [47.95, 27.2],
  [47.2, 27.8],
  [46.3, 28.2],
  [45.4, 28.1],
  [45.2, 29.7],
  [44.4, 28.8],
  [43.7, 28.6],
  [44.1, 27.3],
  [43.65, 25.3],
  [43.8, 22.9],
  [44.7, 22.4],
  [45.3, 21.3],
  [46.1, 20.3],
  [47.1, 21.6],
  [47.9, 22.9],
  [48.0, 24.5],
  [47.9, 25.9],
];

export const WorldMapView: React.FC = () => {
  const { state, todayISO, addTravelEntries, deleteTravelEntry, clearDemoTravel } = useCronica();

  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [selectedCityFilter, setSelectedCityFilter] = useState<string>('all');
  const [mapScope, setMapScope] = useState<'romania' | 'auto'>('romania');

  // Quick manual trip logger
  const [placeName, setPlaceName] = useState('');
  const [cityName, setCityName] = useState('Iași');
  const [mode, setMode] = useState<TravelMode>('walking');
  const [distKm, setDistKm] = useState('4.5');

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus('Se procesează local în browser (100% privat)...');
    try {
      const text = await file.text();
      const parsed = file.name.toLowerCase().endsWith('.gpx')
        ? parseGpxXml(text, file.name)
        : parseGoogleTimelineJson(text);
      addTravelEntries(parsed);
      setImportStatus(`Import reușit: ${parsed.length} segmente/locații adăugate din ${file.name}!`);
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Eroare la citirea fișierului.');
    }
    e.target.value = '';
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim()) return;
    addTravelEntries([
      {
        id: `man-tr-${Date.now().toString(36)}`,
        date: todayISO,
        mode,
        distanceKm: Number(distKm) || 0,
        placeName: placeName.trim(),
        city: cityName.trim() || 'Iași',
        country: 'România',
        lat: 47.1585,
        lng: 27.6014,
        source: 'manual',
      },
    ]);
    setPlaceName('');
  };

  const stats = useMemo(() => {
    let walkKm = 0;
    let driveKm = 0;
    let otherKm = 0;
    const cityCounts = new Map<string, { count: number; lat?: number; lng?: number }>();

    for (const t of state.travelEntries) {
      if (t.mode === 'walking') walkKm += t.distanceKm;
      else if (t.mode === 'driving') driveKm += t.distanceKm;
      else otherKm += t.distanceKm;

      if (t.city) {
        const cur = cityCounts.get(t.city);
        cityCounts.set(t.city, {
          count: (cur?.count || 0) + 1,
          lat: cur?.lat ?? t.lat,
          lng: cur?.lng ?? t.lng,
        });
      }
    }

    return {
      walkKm: Number(walkKm.toFixed(1)),
      driveKm: Number(driveKm.toFixed(1)),
      otherKm: Number(otherKm.toFixed(1)),
      cities: Array.from(cityCounts.entries()).sort((a, b) => b[1].count - a[1].count),
    };
  }, [state.travelEntries]);

  // Compute SVG map projection bounds
  const projection = useMemo(() => {
    const geoPoints = state.travelEntries.filter((t) => typeof t.lat === 'number' && typeof t.lng === 'number');
    let minLat = 43.4;
    let maxLat = 48.5;
    let minLng = 20.0;
    let maxLng = 30.0;

    if (mapScope === 'auto' && geoPoints.length > 0) {
      const lats = geoPoints.map((p) => p.lat!);
      const lngs = geoPoints.map((p) => p.lng!);
      minLat = Math.min(...lats) - 0.8;
      maxLat = Math.max(...lats) + 0.8;
      minLng = Math.min(...lngs) - 1.2;
      maxLng = Math.max(...lngs) + 1.2;
    }

    const toXY = (lat: number, lng: number): [number, number] => {
      const x = ((lng - minLng) / Math.max(0.01, maxLng - minLng)) * 380 + 10;
      const y = (1 - (lat - minLat) / Math.max(0.01, maxLat - minLat)) * 200 + 10;
      return [x, y];
    };

    return { toXY };
  }, [state.travelEntries, mapScope]);

  const filteredEntries = useMemo(() => {
    return state.travelEntries
      .filter((t) => selectedCityFilter === 'all' || t.city === selectedCityFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.travelEntries, selectedCityFilter]);

  const hasDemoEntries = state.travelEntries.some((t) => t.source === 'demo');

  return (
    <div className="space-y-3.5">
      {/* Real-World Travel KPIs */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-[#355E43]">
            <Footprints className="h-3 w-3" /> Pe Jos
          </div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#2C241E] tabular-nums">{stats.walkKm} km</div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-[#8A5434]">
            <Car className="h-3 w-3" /> Cu Mașina
          </div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#2C241E] tabular-nums">{stats.driveKm} km</div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase text-[#446072]">
            <MapPin className="h-3 w-3" /> Orașe
          </div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#2C241E] tabular-nums">{stats.cities.length}</div>
        </div>
      </div>

      {/* Vintage Cartographic Parchment Map */}
      <div className="overflow-hidden rounded-2xl border-2 border-[#C8AE82] bg-[#EAE0C8] shadow-inner">
        <div className="flex items-center justify-between border-b border-[#D2C1A3] bg-[#2C241E] px-3 py-2 text-[#F6ECE0]">
          <span className="flex items-center gap-1.5 font-display text-xs font-bold">
            <Globe2 className="h-3.5 w-3.5 text-[#E5B863]" /> Harta Lumii Reale
          </span>
          <div className="flex gap-1 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setMapScope('romania')}
              className={`rounded px-2 py-0.5 ${mapScope === 'romania' ? 'bg-[#D8A754] text-[#1F1711]' : 'bg-white/10'}`}
            >
              România
            </button>
            <button
              type="button"
              onClick={() => setMapScope('auto')}
              className={`rounded px-2 py-0.5 ${mapScope === 'auto' ? 'bg-[#D8A754] text-[#1F1711]' : 'bg-white/10'}`}
            >
              Auto-Fit
            </button>
          </div>
        </div>

        <svg viewBox="0 0 400 220" className="block h-48 w-full">
          {/* Parchment cartography grid */}
          <defs>
            <pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#CBBAA0" strokeWidth="0.6" opacity="0.55" />
            </pattern>
          </defs>
          <rect width="400" height="220" fill="#EFE6D2" />
          <rect width="400" height="220" fill="url(#mapGrid)" />

          {/* Romania Stylized Outline */}
          <polygon
            points={ROMANIA_POLY.map(([la, ln]) => projection.toXY(la, ln).join(',')).join(' ')}
            fill="#DFD4B8"
            stroke="#9B896E"
            strokeWidth="1.5"
          />

          {/* Subtle Carpathian ridge mark */}
          <text x="190" y="110" fontSize="8" fill="#8C7A61" fontStyle="italic" opacity="0.65">
            Carpați
          </text>

          {/* GPS / Timeline Routes Polylines */}
          {state.travelEntries.map((t) => {
            if (!t.pathPoints || t.pathPoints.length < 2) return null;
            const d = t.pathPoints
              .map(([la, ln], i) => {
                const [x, y] = projection.toXY(la, ln);
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <path
                key={t.id}
                d={d}
                fill="none"
                stroke={t.mode === 'walking' ? '#355E43' : '#B65F36'}
                strokeWidth={t.mode === 'walking' ? 2.4 : 1.8}
                strokeDasharray={t.mode === 'driving' ? '4 3' : undefined}
                strokeLinecap="round"
                opacity="0.88"
              />
            );
          })}

          {/* City & Place Pins */}
          {stats.cities.map(([name, info]) => {
            if (typeof info.lat !== 'number' || typeof info.lng !== 'number') return null;
            const [x, y] = projection.toXY(info.lat, info.lng);
            const active = selectedCityFilter === name;
            return (
              <g
                key={name}
                className="cursor-pointer"
                onClick={() => setSelectedCityFilter(active ? 'all' : name)}
              >
                <circle cx={x} cy={y} r={active ? 9 : 6} fill="#D8A754" opacity="0.32" />
                <circle cx={x} cy={y} r={active ? 4.5 : 3.5} fill={active ? '#A6543A' : '#2C241E'} stroke="#FFF8EB" strokeWidth="1.2" />
                <text
                  x={x + 6}
                  y={y + 3}
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#2C241E"
                >
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Import Google Maps Timeline JSON / GPX + Sample Demo Button */}
      <div className="space-y-2 rounded-2xl border border-[#C8AE82] bg-[#F7EDD8] p-3.5">
        <div className="text-xs font-bold text-[#4C3A21]">
          Importă Google Maps Timeline (.json) sau Traseu GPS (.gpx)
        </div>
        <p className="text-[11px] leading-relaxed text-[#5E4B32]">
          Procesare <strong>100% privată în browser</strong>: acceptă exportul Google Maps de pe telefon (
          <code>Timeline.json</code>), Google Takeout (<code>Semantic Location History</code>) sau fișiere{' '}
          <code>.gpx</code> (Strava / Garmin / Komoot).
        </p>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#2C241E] px-3 py-2 text-xs font-bold text-[#F6ECE0] hover:bg-[#3F342B]">
            <Upload className="h-3.5 w-3.5 text-[#E5B863]" /> Alege JSON / GPX
            <input type="file" accept=".json,.gpx,application/json,application/gpx+xml" className="hidden" onChange={handleFileImport} />
          </label>
          {hasDemoEntries ? (
            <button
              type="button"
              onClick={clearDemoTravel}
              className="rounded-xl border border-[#C6B698] bg-white px-3 py-2 text-xs font-bold text-[#8E3529]"
            >
              Șterge Demo
            </button>
          ) : (
            <button
              type="button"
              onClick={() => addTravelEntries(createDemoTravelEntries(todayISO))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#C69A52] bg-[#FAF6EC] px-3 py-2 text-xs font-bold text-[#6E4D1B]"
            >
              <Sparkles className="h-3.5 w-3.5" /> Demo Iași/RO
            </button>
          )}
        </div>
        {importStatus && <div className="text-[11px] font-bold text-[#355E43]">{importStatus}</div>}
      </div>

      {/* Quick Manual Trip Entry */}
      <form onSubmit={handleManualAdd} className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="text-xs font-bold text-[#2C241E]">Adaugă rapid un traseu / oraș vizitat</div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            required
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            placeholder="ex. Plimbare Copou / Drum Brașov"
            className="col-span-2 rounded-xl border border-[#D4C4A6] bg-white px-3 py-1.5 text-xs"
          />
          <input
            type="text"
            value={cityName}
            onChange={(e) => setCityName(e.target.value)}
            placeholder="Oraș (Iași)"
            className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex gap-1.5">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TravelMode)}
              className="flex-1 rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs"
            >
              <option value="walking">Pe jos</option>
              <option value="driving">Mașină</option>
              <option value="cycling">Bicicletă</option>
              <option value="transit">Tren/Bus</option>
              <option value="flight">Avion</option>
            </select>
            <input
              type="number"
              step="0.1"
              min={0}
              value={distKm}
              onChange={(e) => setDistKm(e.target.value)}
              placeholder="km"
              className="w-16 rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs font-bold tabular-nums"
            />
          </div>
        </div>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1 rounded-xl bg-[#355E43] py-2 text-xs font-bold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Adaugă pe Hartă
        </button>
      </form>

      {/* Cities Filter Chips */}
      {stats.cities.length > 0 && (
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedCityFilter('all')}
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
              selectedCityFilter === 'all' ? 'bg-[#2C241E] text-[#F6ECE0]' : 'bg-[#EFE7D6] text-[#5C4E42]'
            }`}
          >
            Toate ({state.travelEntries.length})
          </button>
          {stats.cities.map(([cName, info]) => (
            <button
              key={cName}
              type="button"
              onClick={() => setSelectedCityFilter(cName)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                selectedCityFilter === cName ? 'bg-[#B65F36] text-white' : 'bg-[#EFE7D6] text-[#5C4E42]'
              }`}
            >
              {cName} ({info.count})
            </button>
          ))}
        </div>
      )}

      {/* Travel Entries Feed */}
      {filteredEntries.length > 0 && (
        <div className="space-y-1.5">
          {filteredEntries.slice(0, 20).map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="truncate font-bold text-[#2C241E]">{t.placeName}</div>
                <div className="text-[10px] text-[#6B5B4D] tabular-nums">
                  {t.date} · {t.city || 'Locație'} · {t.mode === 'walking' ? 'Pe jos' : t.mode === 'driving' ? 'Mașină' : t.mode}
                  {t.distanceKm > 0 ? ` · ${t.distanceKm} km` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteTravelEntry(t.id)}
                className="shrink-0 p-1 text-[#9C8B7A] hover:text-[#9A3A29]"
                aria-label="Șterge traseu"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
