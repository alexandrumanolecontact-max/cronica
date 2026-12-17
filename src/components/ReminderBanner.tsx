import React from 'react';
import { ArrowRight, BellRing, Clock, X } from 'lucide-react';
import type { ReminderRule, ReminderTargetView } from '../types/cronica';

interface ReminderBannerProps {
  rule: ReminderRule | null;
  body: string;
  onAction: (target: ReminderTargetView) => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export const ReminderBanner: React.FC<ReminderBannerProps> = ({
  rule,
  body,
  onAction,
  onSnooze,
  onDismiss,
}) => {
  if (!rule) return null;

  return (
    <div className="pointer-events-none fixed inset-x-2.5 top-[4.6rem] z-40 flex justify-center sm:top-[4.8rem]">
      <div className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border-2 border-[#D4B170] bg-[#FAF3E1]/96 p-3.5 text-[#2C241E] shadow-[0_14px_38px_rgba(12,8,4,0.52)] backdrop-blur-md">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#D8A754] to-[#966524] text-[#1D150E] shadow-inner">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#8A5F24]">
              <span>Clopotul Cetății</span>
              {rule.time !== '00:00' && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#E9DDC5] px-1.5 py-0.5 font-mono text-[9.5px] text-[#4E4136] tabular-nums">
                  <Clock className="h-2.5 w-2.5" /> {rule.time}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg p-1 text-[#7D6C5A] hover:bg-[#EAE0CC] hover:text-[#2C241E]"
              aria-label="Închide reminder"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-0.5 font-display text-xs font-bold text-[#2C241E]">{rule.title}</div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-[#4E4136]">{body}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAction(rule.targetView)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#355E43] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#2A4C36]"
            >
              Deschide <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onSnooze}
              className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5C4E42] hover:bg-[#EFE7D6]"
            >
              Amână 30m
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
