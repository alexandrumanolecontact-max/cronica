import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Hammer, Lock, X } from 'lucide-react';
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
import { ActiveDateBar } from './ActiveDateBar';

const DAILY_DATE_BUILDINGS: BuildingId[] = ['citadel', 'apothecary', 'clocktower', 'library', 'guild'];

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
  const [showProgressDetails, setShowProgressDetails] = useState(false);

  useEffect(() => {
    setShowProgressDetails(false);
  }, [buildingId]);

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
        return <ChronicleModule initialTab={chronicleInitialTab} onNavigateBuilding={onNavigateBuilding} />;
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
        className="parchment-surface fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl border-t-2 border-[#C8AE82] shadow-[0_-16px_50px_rgba(12,8,4,0.6)] landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:max-h-none landscape:w-[440px] landscape:max-w-[54vw] landscape:rounded-none landscape:rounded-l-3xl landscape:border-l-2 landscape:border-t-0"
        role="dialog"
        aria-label={b.name}
      >
        {/* Sleek Compact Timber & Bronze Header (half height, details on tap) */}
        <div className="relative shrink-0 bg-gradient-to-r from-[#2A211A] via-[#342920] to-[#282019] px-3.5 pb-2.5 pt-2 text-[#F6ECE0]">
          {/* Drag pill indicator for portrait */}
          <div className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-[#C8AE82]/35 landscape:hidden" />

          <div className="flex items-center gap-2.5">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4B47B]/35 bg-[#1D1712]/70 p-1">
              <img src={sprite} alt={b.name} className="h-full w-full object-contain drop-shadow" />
              <span
                style={{ backgroundColor: placement.badgeColor }}
                className="absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#241C16] px-1 text-[9px] font-bold text-white tabular-nums"
              >
                {b.level}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-display text-sm font-bold text-[#FFF6E6] sm:text-base">{b.name}</h2>
                <span className="shrink-0 rounded-full bg-[#E3BC6E]/20 px-1.5 py-0.5 text-[9.5px] font-bold text-[#F0CC83] tabular-nums">
                  Lv {b.level}
                </span>
              </div>

              {/* Compact Inline 4-Stage Construction Progress Bar (Tap to expand details) */}
              <button
                type="button"
                onClick={() => setShowProgressDetails((v) => !v)}
                className="mt-1 flex w-full items-center gap-2 text-left"
                title="Apasă pentru detalii upgrade"
              >
                <div className="grid flex-1 grid-cols-4 gap-1">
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
                <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-[#EBD6B2] tabular-nums">
                  {b.progressPercent}%
                  {showProgressDetails ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F6ECE0] transition hover:bg-white/20"
              aria-label="Închide panoul"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Expandable Stage & Milestone Details (Progressive Disclosure) */}
          {showProgressDetails && (
            <div className="mt-2 rounded-xl border border-[#E3BC6E]/20 bg-black/25 px-3 py-2 text-[11px]">
              <div className="flex items-center justify-between gap-2 font-semibold text-[#F0D398]">
                <span className="flex items-center gap-1.5">
                  {b.lockedByCitadel ? <Lock className="h-3 w-3" /> : <Hammer className="h-3 w-3" />}
                  {b.stageLabel}
                </span>
                <span className="text-[10px] text-[#CBB89E]">{b.realStatSummary}</span>
              </div>
              <div className="mt-1 text-[10px] text-[#CEBFA8]">{b.nextMilestoneHint}</div>
            </div>
          )}
        </div>

        {/* Unified Active Date Bar for Daily Tasks (Citadel, Menu/Water, Sleep, Reading, Guild) */}
        {DAILY_DATE_BUILDINGS.includes(buildingId) && <ActiveDateBar />}

        {/* Scrollable Parchment Body */}
        <div className="cronica-scroll safe-bottom flex-1 overflow-y-auto px-3.5 py-3.5 sm:px-4">
          {renderModule()}
        </div>
      </aside>
    </>
  );
};
