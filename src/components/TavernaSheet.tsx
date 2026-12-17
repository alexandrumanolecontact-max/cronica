import React from 'react';
import { Coffee, X } from 'lucide-react';
import { TavernaView } from './chronicle/TavernaView';

interface TavernaSheetProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Direct 1-tap map sheet for Taverna & Pavilionul de Cultură (Portrait Bottom Sheet + Landscape Side Drawer).
 */
export const TavernaSheet: React.FC<TavernaSheetProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] landscape:pointer-events-none landscape:bg-transparent landscape:backdrop-blur-none"
      />
      <aside className="parchment-surface fixed inset-x-0 bottom-0 z-50 flex max-h-[86dvh] flex-col overflow-hidden rounded-t-3xl border-t-2 border-[#C8AE82] shadow-2xl landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:max-h-none landscape:w-[450px] landscape:max-w-[54vw] landscape:rounded-none landscape:rounded-l-3xl landscape:border-l-2 landscape:border-t-0">
        <div className="flex shrink-0 items-center gap-3 bg-[#2B2016] px-4 py-3 text-[#F6ECE0]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E5B863]/40 bg-[#4A321D] text-[#F4CA76]">
            <Coffee className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#E5B863]">
              Partea Frumoasă a Vieții
            </div>
            <h2 className="truncate font-display text-base font-bold text-[#FFF5E2]">
              Taverna & Pavilionul de Cultură
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            aria-label="Închide Taverna"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="cronica-scroll safe-bottom flex-1 overflow-y-auto p-4">
          <TavernaView />
        </div>
      </aside>
    </>
  );
};
