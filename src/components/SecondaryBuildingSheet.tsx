import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Camera,
  Check,
  Crown,
  Droplets,
  Dumbbell,
  ImagePlus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { SecondaryModuleId } from '../types/cronica';
import { useCronica } from '../context/CronicaContext';
import {
  canAfford,
  getBuildableSpec,
  getConstructionLevelName,
  getUpgradeCost,
} from '../data/cityBuilderCatalog';
import { addDaysISO } from '../engine/cityEngine';
import { savePhotoBlob } from '../lib/photoStore';
import { CityBuilderArt } from './CityBuilderArt';
import { CronicaPhoto } from './CronicaPhoto';

interface SecondaryBuildingSheetProps {
  moduleId: SecondaryModuleId | null;
  onClose: () => void;
}

export const SecondaryBuildingSheet: React.FC<SecondaryBuildingSheetProps> = ({ moduleId, onClose }) => {
  const {
    state,
    city,
    todayISO,
    cloudUser,
    updatePhotoPackage,
    addPortfolioShot,
    deletePortfolioShot,
    addWorkout,
    upgradeConstruction,
  } = useCronica();

  // Photo studio upload state
  const [shotTitle, setShotTitle] = useState('');
  const [shotCategory, setShotCategory] = useState('Evenimente');
  const [shotPhotoPath, setShotPhotoPath] = useState<string | undefined>(undefined);

  // Tennis quick session state
  const [tennisDuration, setTennisDuration] = useState(35);
  const [tennisIntensity, setTennisIntensity] = useState('Lovituri ușoare de pe loc');
  const [tennisKneeOk, setTennisKneeOk] = useState(true);
  const [tennisNote, setTennisNote] = useState('');

  // Blacksmith PR computation across ALL saved workouts
  const personalRecords = useMemo(() => {
    const map = new Map<
      string,
      { name: string; maxKg: number; bestReps: number; bestEst1Rm: number; maxSetVol: number; bestDate: string }
    >();
    for (const w of state.workouts) {
      for (const ex of w.exercises) {
        for (const s of ex.sets) {
          if (!s.done) continue;
          const est1Rm = s.weightKg > 0 ? Math.round(s.weightKg * (1 + s.reps / 30)) : 0;
          const setVol = (s.weightKg > 0 ? s.weightKg : 15) * s.reps;
          const cur = map.get(ex.exerciseId);
          if (!cur || s.weightKg > cur.maxKg || (s.weightKg === cur.maxKg && s.reps > cur.bestReps)) {
            map.set(ex.exerciseId, {
              name: ex.name,
              maxKg: s.weightKg,
              bestReps: s.reps,
              bestEst1Rm: Math.max(est1Rm, cur?.bestEst1Rm || 0),
              maxSetVol: Math.max(setVol, cur?.maxSetVol || 0),
              bestDate: w.date,
            });
          }
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.maxKg - a.maxKg);
  }, [state.workouts]);

  // Watermill 28-day hydration heatmap
  const hydration28Days = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const date = addDaysISO(todayISO, i - 27);
      const ml = state.dailyLogs[date]?.waterMl || 0;
      return { date, ml };
    });
  }, [state.dailyLogs, todayISO]);

  if (!moduleId) return null;
  const spec = getBuildableSpec(moduleId);
  const placedEntry = Object.values(state.placedConstructions).find((c) => c.itemId === moduleId);
  const currentLevel: 1 | 2 | 3 = placedEntry?.level || 1;
  const nextLevel =
    placedEntry && currentLevel < spec.maxLevel ? ((currentLevel + 1) as 1 | 2 | 3) : null;
  const upgradeCost = nextLevel ? getUpgradeCost(spec, currentLevel) : null;
  const canUpgradeHere = Boolean(upgradeCost && canAfford(city.resources, upgradeCost));
  const tennisWorkouts = state.workouts.filter((w) => w.templateId === 'tennis');

  const handleUploadShot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const photoPath = await savePhotoBlob('portfolio', file, cloudUser?.id);
      setShotPhotoPath(photoPath);
    } catch {
      // ignore
    }
  };

  const handleAddShot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shotPhotoPath || !shotTitle.trim()) return;
    addPortfolioShot({
      title: shotTitle.trim(),
      category: shotCategory,
      photoPath: shotPhotoPath,
      date: todayISO,
    });
    setShotTitle('');
    setShotPhotoPath(undefined);
  };

  const handleLogTennis = (e: React.FormEvent) => {
    e.preventDefault();
    addWorkout({
      date: todayISO,
      templateId: 'tennis',
      title: `Tenis · ${tennisIntensity}`,
      durationMin: tennisDuration,
      totalVolumeKg: 0,
      treadmillKm: Number((tennisDuration * 0.06).toFixed(1)),
      kneePainFree: tennisKneeOk,
      exercises: [],
      notes: tennisNote.trim() || undefined,
    });
    setTennisNote('');
  };

  const avgHydrationL = Number(
    (hydration28Days.reduce((s, d) => s + d.ml, 0) / 28 / 1000).toFixed(2)
  );
  const daysAtTarget = hydration28Days.filter((d) => d.ml >= 2500).length;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] landscape:pointer-events-none landscape:bg-transparent landscape:backdrop-blur-none"
      />
      <aside className="parchment-surface fixed inset-x-0 bottom-0 z-50 flex max-h-[86dvh] flex-col overflow-hidden rounded-t-3xl border-t-2 border-[#C8AE82] shadow-2xl landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:max-h-none landscape:w-[440px] landscape:max-w-[54vw] landscape:rounded-none landscape:rounded-l-3xl landscape:border-l-2 landscape:border-t-0">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 bg-[#2A211A] px-4 py-3 text-[#F6ECE0]">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5B863]/40 bg-[#1D1712] p-1">
            <CityBuilderArt itemId={moduleId} level={currentLevel} season={city.season} isWarmLit={false} className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#E5B863]">
              <span>Clădire Funcțională</span>
              <span className="rounded-full bg-[#E5B863]/20 px-1.5 py-0.5 text-[9px] text-[#FFE2A0] tabular-nums">
                Lv {currentLevel}/{spec.maxLevel}
              </span>
            </div>
            <h2 className="truncate font-display text-base font-bold text-[#FFF5E2]">
              {getConstructionLevelName(spec, currentLevel)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            aria-label="Închide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Inline Multi-Level Visual Upgrade Strip */}
        {placedEntry && nextLevel && upgradeCost ? (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#D8CAB0] bg-[#F4EAD5] px-4 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#D4B170] bg-[#FAF6EC] p-0.5">
                <CityBuilderArt itemId={moduleId} level={nextLevel} season={city.season} isWarmLit={false} className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[11px] font-bold text-[#2C241E]">
                  Următor: {getConstructionLevelName(spec, nextLevel)}
                </div>
                <div className="text-[10px] font-semibold text-[#6B5B4D] tabular-nums">
                  {[
                    upgradeCost.wood > 0 ? `${upgradeCost.wood} Lemn` : null,
                    upgradeCost.stone > 0 ? `${upgradeCost.stone} Piatră` : null,
                    upgradeCost.gold > 0 ? `${upgradeCost.gold} Aur` : null,
                    upgradeCost.scrolls > 0 ? `${upgradeCost.scrolls} Perg.` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!canUpgradeHere}
              onClick={() => upgradeConstruction(placedEntry.slotId)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                canUpgradeHere
                  ? 'bg-[#B57F2E] text-white hover:bg-[#97671F]'
                  : 'cursor-not-allowed bg-[#DDD1BC] text-[#8B7D6B]'
              }`}
            >
              <ArrowUpCircle className="h-3.5 w-3.5" /> Lv {nextLevel}
            </button>
          </div>
        ) : placedEntry ? (
          <div className="flex shrink-0 items-center justify-center gap-1.5 border-b border-[#D8CAB0] bg-[#FAF2DD] px-4 py-1.5 text-[11px] font-bold text-[#8C5F1F]">
            <Crown className="h-3.5 w-3.5 text-[#C69232]" />
            Nivel Maxim Atins ({currentLevel}/{spec.maxLevel})
          </div>
        ) : null}

        {/* Body */}
        <div className="cronica-scroll safe-bottom flex-1 space-y-4 overflow-y-auto p-4">
          {/* 1. FIERĂRIA — PERSONAL RECORDS LA SALĂ */}
          {moduleId === 'blacksmith' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5 text-xs text-[#4E4136]">
                <Award className="mr-1.5 inline h-4 w-4 text-[#A6543A]" />
                <strong>Fierăria Recordurilor (PR-uri):</strong> Calculează automat cea mai mare greutate și 1RM
                estimat pe fiecare exercițiu din toate antrenamentele salvate în Cazarmă.
              </div>
              {personalRecords.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CDBEA3] bg-[#FAF6EC] p-6 text-center text-xs text-[#6B5B4D]">
                  Salvează primul antrenament de forță (Upper A/B sau Lower A/B) în <strong>Cazarmă</strong> ca să
                  îți forjezi primele Recorduri Personale!
                </div>
              ) : (
                <div className="space-y-2">
                  {personalRecords.map((pr) => (
                    <div
                      key={pr.name}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
                          <Dumbbell className="h-3.5 w-3.5 text-[#A6543A]" /> {pr.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6B5B4D]">
                          Record stabilit la {pr.bestDate} · Volum serie: {pr.maxSetVol} kg
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-display text-sm font-bold text-[#8E3F24]">
                          {pr.maxKg > 0 ? `${pr.maxKg} kg × ${pr.bestReps}` : `${pr.bestReps} rep`}
                        </div>
                        {pr.bestEst1Rm > 0 && (
                          <div className="text-[10px] font-semibold text-[#5C4E42]">1RM est. ~{pr.bestEst1Rm} kg</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. ATELIERUL FOTO — PACHETE IAȘI & PORTOFOLIU */}
          {moduleId === 'photo_studio' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                  Cele 3 Pachete Foto Iași (Editabile)
                </h3>
                {state.photoPackages.map((pkg) => (
                  <div key={pkg.id} className="space-y-1.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={pkg.name}
                        onChange={(e) => updatePhotoPackage(pkg.id, { name: e.target.value })}
                        className="flex-1 rounded-lg border border-[#DDD0B6] bg-white px-2.5 py-1 text-xs font-bold text-[#2C241E]"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step={100}
                          value={pkg.priceRon}
                          onChange={(e) => updatePhotoPackage(pkg.id, { priceRon: Number(e.target.value) || 0 })}
                          className="w-20 rounded-lg border border-[#DDD0B6] bg-white px-2 py-1 text-right text-xs font-bold text-[#355E43] tabular-nums"
                        />
                        <span className="text-[10px] font-bold text-[#5C4E42]">RON</span>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={pkg.deliverables}
                      onChange={(e) => updatePhotoPackage(pkg.id, { deliverables: e.target.value })}
                      className="w-full rounded-lg border border-[#E5DAC5] bg-white px-2.5 py-1.5 text-[11px] text-[#4E4136]"
                    />
                  </div>
                ))}
              </div>

              {/* Portfolio Upload & Gallery */}
              <form onSubmit={handleAddShot} className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
                  <Camera className="h-4 w-4 text-[#B57F2E]" /> Galeria de Portofoliu ({state.portfolioShots.length}/30)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={shotTitle}
                    onChange={(e) => setShotTitle(e.target.value)}
                    placeholder="Titlu cadru"
                    className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={shotCategory}
                    onChange={(e) => setShotCategory(e.target.value)}
                    className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="Evenimente">Evenimente</option>
                    <option value="Portret">Portret / Cuplu</option>
                    <option value="Brand Local">Brand / Local Iași</option>
                    <option value="Behind the Scenes">Behind the Scenes</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C6B698] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#4E4136]">
                    <ImagePlus className="h-4 w-4 text-[#B57F2E]" />
                    {shotPhotoPath ? 'Cadru salvat (Blob) ✓' : 'Alege fotografie'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadShot} />
                  </label>
                  <button
                    type="submit"
                    disabled={!shotPhotoPath || !shotTitle.trim()}
                    className="rounded-xl bg-[#B57F2E] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-45"
                  >
                    Adaugă
                  </button>
                </div>
              </form>

              {state.portfolioShots.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {state.portfolioShots.map((s) => (
                    <div key={s.id} className="overflow-hidden rounded-xl border border-[#D8CAB0] bg-[#FAF6EC]">
                      {(s.photoPath || s.photoDataUrl) && (
                        <CronicaPhoto
                          photoPath={s.photoPath}
                          legacyDataUrl={s.photoDataUrl}
                          alt={s.title}
                          className="h-28 w-full object-cover"
                        />
                      )}
                      <div className="flex items-center justify-between p-2">
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-bold text-[#2C241E]">{s.title}</div>
                          <div className="text-[10px] text-[#6B5B4D]">{s.category}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deletePortfolioShot(s.id)}
                          className="p-1 text-[#9C8B7A] hover:text-[#9A3A29]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. MOARA DE APĂ — ANALIZOR HIDRATARE 28 ZILE */}
          {moduleId === 'watermill' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-[#C6D5DB] bg-[#EDF5F7] p-3 text-center">
                  <div className="text-[10px] font-bold uppercase text-[#456370]">Medie 28 Zile</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#1F3A47] tabular-nums">
                    {avgHydrationL} L/zi
                  </div>
                </div>
                <div className="rounded-2xl border border-[#C6D5DB] bg-[#EDF5F7] p-3 text-center">
                  <div className="text-[10px] font-bold uppercase text-[#456370]">Zile ≥ 2.5 L</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#2D6A4F] tabular-nums">
                    {daysAtTarget} / 28
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-[#2C241E]">
                  <Droplets className="h-4 w-4 text-[#3A6F8F]" /> Heatmap Hidratare (Ultimele 28 Zile)
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {hydration28Days.map((d) => {
                    const bg =
                      d.ml >= 2500
                        ? 'bg-[#2E6F8E] text-white'
                        : d.ml >= 1500
                          ? 'bg-[#7BB4CC] text-[#173645]'
                          : d.ml > 0
                            ? 'bg-[#C4E1EC] text-[#284D5E]'
                            : 'bg-[#ECE4D4] text-[#9A8B7A]';
                    return (
                      <div
                        key={d.date}
                        title={`${d.date}: ${(d.ml / 1000).toFixed(2)} L`}
                        className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-[10px] font-bold tabular-nums ${bg}`}
                      >
                        <span>{d.date.slice(8)}</span>
                        <span className="text-[8px] opacity-85">{d.ml > 0 ? `${(d.ml / 1000).toFixed(1)}L` : '·'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. TERENUL DE TENIS — JURNAL REVENIRE ÎN SIGURANȚĂ */}
          {moduleId === 'tennis_court' && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-[#355E43]/40 bg-[#E6EFE4] p-3.5 text-xs text-[#24422E]">
                <ShieldCheck className="mr-1.5 inline h-4 w-4 text-[#355E43]" />
                <strong>Felicitări! Ai ridicat Terenul de Tenis pe hartă.</strong> Reintrodu tenisul treptat timp de
                4–6 săptămâni: întâi lovituri ușoare de pe loc (30 min), fără sprinturi laterale bruște!
              </div>

              <form onSubmit={handleLogTennis} className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
                <div className="text-xs font-bold text-[#2C241E]">Înregistrează Sesiune de Tenis</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-[#5C4E42]">Durată (min)</span>
                    <input
                      type="number"
                      min={15}
                      max={180}
                      value={tennisDuration}
                      onChange={(e) => setTennisDuration(Number(e.target.value) || 30)}
                      className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-[#5C4E42]">Intensitate</span>
                    <select
                      value={tennisIntensity}
                      onChange={(e) => setTennisIntensity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs font-semibold"
                    >
                      <option value="Lovituri ușoare de pe loc">Lovituri ușoare (30m)</option>
                      <option value="Raliuri controlate">Raliuri controlate</option>
                      <option value="Meci amical">Meci amical complet</option>
                    </select>
                  </label>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#2C241E]">
                  <input
                    type="checkbox"
                    checked={tennisKneeOk}
                    onChange={(e) => setTennisKneeOk(e.target.checked)}
                    className="h-4 w-4 accent-[#355E43]"
                  />
                  Rotulele s-au simțit 100% stabile și fără durere
                </label>
                <input
                  type="text"
                  value={tennisNote}
                  onChange={(e) => setTennisNote(e.target.value)}
                  placeholder="Notiță teren / partener / senzații..."
                  className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#C96D45] py-2.5 text-xs font-bold text-white hover:bg-[#B25C37]"
                >
                  <Check className="h-4 w-4" /> Salvează Sesiunea de Tenis (+35 Piatră)
                </button>
              </form>

              {tennisWorkouts.length > 0 && (
                <div className="space-y-1.5">
                  {tennisWorkouts.map((w) => (
                    <div key={w.id} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#2C241E]">
                        <span>{w.title}</span>
                        <span className="tabular-nums text-[#355E43]">{w.durationMin} min</span>
                      </div>
                      <div className="text-[11px] text-[#6B5B4D]">{w.date}</div>
                      {w.notes && <p className="mt-1 italic text-[#4E4136]">{w.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
