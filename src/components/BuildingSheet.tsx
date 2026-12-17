import React from 'react';
import { Hammer, Lock, X } from 'lucide-react';
import type { BuildingId } from '../types/cronica';
import { useCronica } from '../context/CronicaContext';
import { BUILDING_PLACEMENTS } from '../data/buildingAssets';
import { CitadelModule } from './modules/CitadelModule';
import { BarracksModule } from './modules/BarracksModule';
import { ApothecaryModule } from './modules/ApothecaryModule';
import { LibraryModule } from './modules/LibraryModule';
import { GuildModule } from './modules/GuildModule';
import { ClocktowerModule } from './modules/ClocktowerModule';
import { ChronicleModule, type ChronicleTabId } from './modules/ChronicleModule';

interface BuildingSheetProps {
  buildingId: BuildingId | null;
  chronicleInitialTab?: ChronicleTabId;
  onNavigateBuilding?: (id: BuildingId) => void;
  onClose: () => void;
}

export const BuildingSheet: React.FC<BuildingSheetProps> = ({
  buildingId,
  chronicleInitialTab,
  onNavigateBuilding,
  onClose,
}) => {
  const { city } = useCronica();

  if (!buildingId) return null;

  const b = city.buildings[buildingId];
  const placement = BUILDING_PLACEMENTS[buildingId];
  const sprite = placement.sprites[b.visualTier];

  const renderModule = () => {
    switch (buildingId) {
      case 'citadel':
        return <CitadelModule onNavigateBuilding={onNavigateBuilding} />;
      case 'barracks':
        return <BarracksModule />;
      case 'apothecary':
        return <ApothecaryModule />;
      case 'library':
        return <LibraryModule />;
      case 'guild':
        return <GuildModule />;
      case 'clocktower':
        return <ClocktowerModule />;
      case 'chronicle':
        return <ChronicleModule initialTab={chronicleInitialTab} />;
    }
  };

  return (
    <>
      {/* Subtle backdrop in portrait so user can tap outside to return to map; keep map crystal-sharp in landscape */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] landscape:pointer-events-none landscape:bg-transparent landscape:backdrop-blur-none"
      />

      {/* Responsive Sheet: Bottom drawer in Portrait, Right side panel in Landscape / Desktop */}
      <aside
        className="parchment-surface fixed inset-x-0 bottom-0 z-50 flex max-h-[86dvh] flex-col overflow-hidden rounded-t-3xl border-t-2 border-[#C8AE82] shadow-[0_-16px_50px_rgba(12,8,4,0.6)] landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:max-h-none landscape:w-[440px] landscape:max-w-[54vw] landscape:rounded-none landscape:rounded-l-3xl landscape:border-l-2 landscape:border-t-0"
        role="dialog"
        aria-label={b.name}
      >
        {/* Warm Timber & Bronze Header */}
        <div className="relative shrink-0 bg-gradient-to-r from-[#2A211A] via-[#342920] to-[#282019] px-4 py-3 text-[#F6ECE0] landscape:py-2.5">
          {/* Drag pill indicator for portrait */}
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#C8AE82]/40 landscape:hidden" />

          <div className="flex items-center gap-3">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#D4B47B]/35 bg-[#1D1712]/70 p-1">
              <img src={sprite} alt={b.name} className="h-full w-full object-contain drop-shadow" />
              <span
                style={{ backgroundColor: placement.badgeColor }}
                className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#241C16] px-1 text-[10px] font-bold text-white tabular-nums"
              >
                {b.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-display text-base font-bold text-[#FFF6E6]">{b.name}</h2>
                <span className="shrink-0 rounded-full bg-[#E3BC6E]/20 px-2 py-0.5 text-[10px] font-bold text-[#F0CC83]">
                  Nivel {b.level}
                </span>
              </div>
              <div className="truncate text-xs text-[#CBB89E]">{b.subtitle}</div>
              <div className="mt-0.5 truncate text-[11px] font-medium text-[#E8D5B8]">{b.realStatSummary}</div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F6ECE0] transition hover:bg-white/20"
              aria-label="Închide panoul"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 4-Stage Construction Site Bar */}
          <div className="mt-3 rounded-xl border border-[#E3BC6E]/20 bg-black/25 px-3 py-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-[#F0D398]">
                {b.lockedByCitadel ? <Lock className="h-3.5 w-3.5" /> : <Hammer className="h-3.5 w-3.5" />}
                {b.stageLabel}
              </span>
              <span className="font-bold text-[#FFF4DE] tabular-nums">{b.progressPercent}%</span>
            </div>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {[0, 1, 2, 3].map((seg) => {
                const segStart = seg * 25;
                const fill = Math.min(100, Math.max(0, ((b.progressPercent - segStart) / 25) * 100));
                return (
                  <div key={seg} className="h-1.5 overflow-hidden rounded-full bg-[#4A3D31]">
                    <div
                      style={{ width: `${fill}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        b.lockedByCitadel ? 'bg-[#C97B49]' : 'bg-[#E5B863]'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1 text-[10px] text-[#CEBFA8]">{b.nextMilestoneHint}</div>
          </div>
        </div>

        {/* Scrollable Parchment Body */}
        <div className="cronica-scroll safe-bottom flex-1 overflow-y-auto px-4 py-4">
          {renderModule()}
        </div>
      </aside>
    </>
  );
};
