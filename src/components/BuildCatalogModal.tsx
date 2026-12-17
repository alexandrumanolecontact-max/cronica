import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Coins,
  Compass,
  Crown,
  Hammer,
  Lock,
  Mountain,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trees,
  X,
} from 'lucide-react';
import type { BuildableItemId, DistrictId, ResourceCost } from '../types/cronica';
import { useCronica } from '../context/CronicaContext';
import {
  BUILDABLE_CATALOG,
  canAfford,
  DISTRICTS,
  getBuildableSpec,
  getConstructionLevelName,
  getUpgradeCost,
  MAP_BUILD_SLOTS,
  type BuildableCategory,
} from '../data/cityBuilderCatalog';
import { CityBuilderArt } from './CityBuilderArt';

interface BuildCatalogModalProps {
  slotId: string | null;
  districtToUnlock: DistrictId | null;
  onClose: () => void;
  onOpenSecondaryModule?: (id: 'blacksmith' | 'photo_studio' | 'watermill' | 'tennis_court') => void;
}

const CostPills: React.FC<{ cost: ResourceCost; balance: ResourceCost }> = ({ cost, balance }) => {
  const entries = [
    { key: 'wood', val: cost.wood, have: balance.wood, icon: Trees, color: '#355E43', label: 'Lemn' },
    { key: 'stone', val: cost.stone, have: balance.stone, icon: Mountain, color: '#586A75', label: 'Piatră' },
    { key: 'gold', val: cost.gold, have: balance.gold, icon: Coins, color: '#B57F2E', label: 'Aur' },
    { key: 'scrolls', val: cost.scrolls, have: balance.scrolls, icon: ScrollText, color: '#7D5C3C', label: 'Perg.' },
  ].filter((e) => e.val > 0);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {entries.map((e) => {
        const Icon = e.icon;
        const ok = e.have >= e.val;
        return (
          <span
            key={e.key}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums ${
              ok ? 'bg-[#EAE0CB] text-[#2C241E]' : 'bg-[#F5DDD9] text-[#9A3324]'
            }`}
            title={e.label}
          >
            <Icon className="h-3 w-3" style={{ color: ok ? e.color : '#9A3324' }} />
            {e.val}
          </span>
        );
      })}
    </div>
  );
};

export const BuildCatalogModal: React.FC<BuildCatalogModalProps> = ({
  slotId,
  districtToUnlock,
  onClose,
  onOpenSecondaryModule,
}) => {
  const { state, city, placeConstruction, upgradeConstruction, removeConstruction, unlockDistrict } =
    useCronica();
  const [category, setCategory] = useState<BuildableCategory>('functional');
  const [previewLevels, setPreviewLevels] = useState<Partial<Record<BuildableItemId, 1 | 2 | 3>>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!slotId && !districtToUnlock) return null;

  // --- MODE 1: DISTRICT FOG-OF-WAR UNLOCK MODAL ---
  if (districtToUnlock) {
    const dist = DISTRICTS.find((d) => d.id === districtToUnlock);
    if (!dist) return null;
    const thOk = city.townHallLevel >= dist.minTownHallLevel;
    const affordOk = canAfford(city.resources, dist.cost);

    const handleUnlock = () => {
      const res = unlockDistrict(dist.id);
      if (!res.ok) {
        setErrorMsg(res.error || 'Nu se poate debloca încă.');
      } else {
        onClose();
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
        <div className="parchment-surface w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#C8AE82] shadow-2xl">
          <div className="flex items-center justify-between bg-[#2A211A] px-5 py-3.5 text-[#F6ECE0]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#E5B863]">
                Expansiune Hartă · {dist.horizonLabel}
              </div>
              <h2 className="font-display text-base font-bold text-[#FFF5E2]">{dist.name}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3.5 p-4">
            <p className="text-xs leading-relaxed text-[#4E4136]">{dist.description}</p>

            <div className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#5C4E42]">Cerință Citadelă:</span>
                <span className={`font-bold ${thOk ? 'text-[#355E43]' : 'text-[#9A3324]'}`}>
                  TH {dist.minTownHallLevel} (Actual: TH {city.townHallLevel})
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#5C4E42]">Cost expediție:</span>
                <CostPills cost={dist.cost} balance={city.resources} />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-[#F5DDD9] px-3 py-2 text-xs font-semibold text-[#9A3324]">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={handleUnlock}
              disabled={!thOk || !affordOk}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#355E43] py-3 text-xs font-bold text-white transition hover:bg-[#2A4C36] disabled:cursor-not-allowed disabled:bg-[#B8AC99]"
            >
              {thOk && affordOk ? (
                <>
                  <Compass className="h-4 w-4" /> Ridică Ceața & Deblochează Districtul
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />{' '}
                  {!thOk ? `Crește Citadela la TH ${dist.minTownHallLevel}` : 'Resurse insuficiente'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- MODE 2: SLOT CONSTRUCTION / INSPECTION & MULTI-LEVEL UPGRADE MODAL ---
  const slot = MAP_BUILD_SLOTS.find((s) => s.id === slotId);
  const existing = slotId ? state.placedConstructions[slotId] : undefined;
  const existingSpec = existing ? getBuildableSpec(existing.itemId) : null;
  const currentLevel: 1 | 2 | 3 = existing?.level || 1;
  const nextLevel =
    existingSpec && currentLevel < existingSpec.maxLevel ? ((currentLevel + 1) as 1 | 2 | 3) : null;
  const upgradeCost = existingSpec && nextLevel ? getUpgradeCost(existingSpec, currentLevel) : null;
  const canAffordUpgrade = upgradeCost ? canAfford(city.resources, upgradeCost) : false;

  const itemsInCat = BUILDABLE_CATALOG.filter((item) => item.category === category);

  const handleBuild = (itemId: BuildableItemId) => {
    if (!slotId) return;
    setErrorMsg(null);
    const res = placeConstruction(slotId, itemId);
    if (!res.ok) {
      setErrorMsg(res.error || 'Nu se poate construi.');
    } else {
      onClose();
    }
  };

  const handleUpgrade = () => {
    if (!existing) return;
    setErrorMsg(null);
    const res = upgradeConstruction(existing.slotId);
    if (!res.ok) {
      setErrorMsg(res.error || 'Resurse insuficiente pentru upgrade.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-2 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="parchment-surface flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-[#C8AE82] shadow-2xl">
        {/* Header */}
        <div className="shrink-0 bg-[#2A211A] px-4 py-3.5 text-[#F6ECE0]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#E5B863]">
                <Hammer className="h-3 w-3" /> Șantier Lot · {slot?.label || slotId}
              </div>
              <h2 className="font-display text-base font-bold text-[#FFF5E2]">
                {existingSpec ? getConstructionLevelName(existingSpec, currentLevel) : 'Catalog de Construcții'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live Spendable Balance Bar */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-1.5 text-[11px]">
            <span className="text-[#CBB89E]">Sold disponibil:</span>
            <div className="flex items-center gap-3 font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#82C994]">
                <Trees className="h-3.5 w-3.5" /> {city.resources.wood}
              </span>
              <span className="inline-flex items-center gap-1 text-[#C5D2DA]">
                <Mountain className="h-3.5 w-3.5" /> {city.resources.stone}
              </span>
              <span className="inline-flex items-center gap-1 text-[#F2C464]">
                <Coins className="h-3.5 w-3.5" /> {city.resources.gold}
              </span>
              <span className="inline-flex items-center gap-1 text-[#E9C9A2]">
                <ScrollText className="h-3.5 w-3.5" /> {city.resources.scrolls}
              </span>
            </div>
          </div>
        </div>

        <div className="cronica-scroll flex-1 space-y-3 overflow-y-auto p-4">
          {/* If slot is occupied: Inspect, Upgrade Visual Tier, Open Bonus Module, or Demolish with 100% Refund */}
          {existing && existingSpec ? (
            <div className="space-y-3">
              {/* Current Building Summary Card */}
              <div className="flex items-center gap-3.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DFD2BA] bg-[#EFE7D6] p-1.5">
                  <CityBuilderArt
                    itemId={existing.itemId}
                    level={currentLevel}
                    season={city.season}
                    isWarmLit={false}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-[#2C241E]">
                      {getConstructionLevelName(existingSpec, currentLevel)}
                    </span>
                    <span className="rounded-full bg-[#B57F2E] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      Lv {currentLevel}/{existingSpec.maxLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#5C4E42]">{existingSpec.shortDesc}</p>
                  <div className="mt-1.5 text-[11px] font-semibold text-[#7A6A5A]">
                    Construită la: {existing.builtAtDate}
                  </div>
                </div>
              </div>

              {/* Multi-Level Visual Upgrade Evolution Panel */}
              {nextLevel && upgradeCost ? (
                <div className="space-y-3 rounded-2xl border-2 border-[#D4B170] bg-gradient-to-b from-[#FCF6E6] to-[#F3E9D2] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#8C5F1F]">
                      <ArrowUpCircle className="h-4 w-4 text-[#B57F2E]" /> Evoluție Vizuală → Nivel {nextLevel}
                    </span>
                    <span className="rounded-full bg-[#355E43]/15 px-2 py-0.5 text-[10px] font-bold text-[#2D5239]">
                      +1 sătean
                    </span>
                  </div>

                  {/* Side-by-side Current vs Next Level Preview */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="flex flex-col items-center rounded-xl border border-[#DFD2BA] bg-[#FAF6EC] p-2">
                      <div className="flex h-20 w-20 items-center justify-center overflow-hidden">
                        <CityBuilderArt
                          itemId={existing.itemId}
                          level={currentLevel}
                          season={city.season}
                          isWarmLit={false}
                          className="h-full w-full"
                        />
                      </div>
                      <span className="mt-1 text-[10px] font-bold text-[#6B5B4D]">Actual · Lv {currentLevel}</span>
                    </div>

                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5D3AF] text-[#7A531E]">
                      <ArrowRight className="h-4 w-4" />
                    </div>

                    <div className="flex flex-col items-center rounded-xl border-2 border-[#D4B170] bg-[#FFFBF0] p-2 shadow-sm">
                      <div className="flex h-20 w-20 items-center justify-center overflow-hidden">
                        <CityBuilderArt
                          itemId={existing.itemId}
                          level={nextLevel}
                          season={city.season}
                          isWarmLit={false}
                          className="h-full w-full"
                        />
                      </div>
                      <span className="mt-1 text-[10px] font-bold text-[#8C5F1F]">Următor · Lv {nextLevel}</span>
                    </div>
                  </div>

                  <div className="text-center font-display text-xs font-bold text-[#2C241E]">
                    {getConstructionLevelName(existingSpec, nextLevel)}
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-[#EFE6D2] px-3 py-2 text-xs">
                    <span className="font-semibold text-[#5C4E42]">Cost upgrade:</span>
                    <CostPills cost={upgradeCost} balance={city.resources} />
                  </div>

                  {errorMsg && (
                    <div className="rounded-xl bg-[#F5DDD9] px-3 py-2 text-xs font-semibold text-[#9A3324]">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleUpgrade}
                    disabled={!canAffordUpgrade}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                      canAffordUpgrade
                        ? 'bg-[#B57F2E] text-white shadow hover:bg-[#996820] active:scale-[0.98]'
                        : 'cursor-not-allowed bg-[#DFD4C0] text-[#8B7D6B]'
                    }`}
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                    {canAffordUpgrade
                      ? `Upgrade la Nivel ${nextLevel}`
                      : 'Adună mai multe resurse din obiceiuri'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#D4B170]/70 bg-[#FAF2DD] py-2.5 text-xs font-bold text-[#8C5F1F]">
                  <Crown className="h-4 w-4 text-[#C69232]" />
                  Nivel Maxim Atins ({currentLevel}/{existingSpec.maxLevel}) — Capodoperă a Văii!
                </div>
              )}

              {existingSpec.unlocksModule && onOpenSecondaryModule && (
                <button
                  type="button"
                  onClick={() => {
                    const mod = existingSpec.unlocksModule!;
                    onClose();
                    onOpenSecondaryModule(mod);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#355E43] py-2.5 text-xs font-bold text-white hover:bg-[#2A4C36]"
                >
                  <Sparkles className="h-4 w-4" /> Deschide Modulul {existingSpec.name}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  removeConstruction(existing.slotId);
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D8ABA3] bg-[#FBF0EE] py-2.5 text-xs font-bold text-[#9A3324] hover:bg-[#F5E0DC]"
              >
                <Trash2 className="h-4 w-4" /> Demolează & Returnează 100% din Resurse
              </button>
            </div>
          ) : (
            <>
              {/* Category Tabs */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#E6DAC4] p-1">
                {[
                  { id: 'functional' as const, label: 'Funcționale (4)' },
                  { id: 'fortification' as const, label: 'Fortificații (5)' },
                  { id: 'nature' as const, label: 'Natură & Decor (7)' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setCategory(t.id);
                      setErrorMsg(null);
                    }}
                    className={`rounded-lg px-2 py-2 text-[11px] font-bold transition ${
                      category === t.id ? 'bg-[#2C241E] text-[#F6ECE0]' : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-[#F5DDD9] px-3 py-2 text-xs font-semibold text-[#9A3324]">
                  {errorMsg}
                </div>
              )}

              {/* Buildable Items Grid with Interactive Multi-Level Visual Previewer! */}
              <div className="space-y-2.5">
                {itemsInCat.map((item) => {
                  const alreadyBuilt =
                    item.unique && Object.values(state.placedConstructions).some((c) => c.itemId === item.id);
                  const tennisLocked =
                    Boolean(item.minTennisReadiness) &&
                    city.stats.tennisReadinessPercent < (item.minTennisReadiness || 0);
                  const affordable = canAfford(city.resources, item.cost);
                  const canBuild = !alreadyBuilt && !tennisLocked && affordable;
                  const activePreviewLv: 1 | 2 | 3 = previewLevels[item.id] || 1;
                  const levelOptions: (1 | 2 | 3)[] =
                    item.maxLevel === 3 ? [1, 2, 3] : item.maxLevel === 2 ? [1, 2] : [1];

                  return (
                    <div
                      key={item.id}
                      className={`flex items-start gap-3 rounded-2xl border p-3 transition ${
                        alreadyBuilt
                          ? 'border-[#355E43]/40 bg-[#E8F0E5]'
                          : 'border-[#D8CAB0] bg-[#FAF6EC]'
                      }`}
                    >
                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-[#E2D6C0] bg-[#EFE7D6] p-1">
                          <CityBuilderArt
                            itemId={item.id}
                            level={activePreviewLv}
                            season={city.season}
                            isWarmLit={false}
                            className="h-full w-full"
                          />
                        </div>
                        {/* Interactive Level Preview Pills (Lv 1 / Lv 2 / Lv 3) */}
                        {item.maxLevel > 1 && (
                          <div className="flex items-center gap-0.5 rounded-lg bg-[#E6DAC4] p-0.5">
                            {levelOptions.map((lv) => (
                              <button
                                key={lv}
                                type="button"
                                onClick={() =>
                                  setPreviewLevels((prev) => ({ ...prev, [item.id]: lv }))
                                }
                                title={`Previzualizează ${getConstructionLevelName(item, lv)}`}
                                className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold transition ${
                                  activePreviewLv === lv
                                    ? 'bg-[#2C241E] text-[#F6ECE0]'
                                    : 'text-[#5C4E42] hover:bg-[#D8CBB3]'
                                }`}
                              >
                                L{lv}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-xs font-bold text-[#2C241E]">
                            {item.maxLevel > 1
                              ? getConstructionLevelName(item, activePreviewLv)
                              : item.name}
                          </span>
                          {item.maxLevel > 1 && (
                            <span className="rounded-full bg-[#F2E3BE] px-1.5 py-0.5 text-[9px] font-bold text-[#8A5D1F]">
                              {item.maxLevel} niveluri
                            </span>
                          )}
                          {item.populationBonus && (
                            <span className="rounded-full bg-[#E5DAC5] px-1.5 py-0.5 text-[9px] font-bold text-[#5C4E42]">
                              +{item.populationBonus} săteni
                            </span>
                          )}
                          {alreadyBuilt && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#355E43] px-2 py-0.5 text-[9px] font-bold text-white">
                              <ShieldCheck className="h-3 w-3" /> Construită
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#5C4E42]">{item.shortDesc}</p>
                        {tennisLocked && (
                          <div className="mt-1 text-[10px] font-bold text-[#9A4C32]">
                            Bara Revenire la Tenis: {city.stats.tennisReadinessPercent}% / {item.minTennisReadiness}%
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <CostPills cost={item.cost} balance={city.resources} />
                          <button
                            type="button"
                            disabled={!canBuild}
                            onClick={() => handleBuild(item.id)}
                            className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                              canBuild
                                ? 'bg-[#A97A38] text-white hover:bg-[#8E652B] active:scale-95'
                                : 'cursor-not-allowed bg-[#DFD4C0] text-[#8B7D6B]'
                            }`}
                          >
                            {alreadyBuilt ? 'Pe hartă' : tennisLocked ? 'Blocat' : 'Construiește'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
