import React, { useEffect, useState } from 'react';
import { AlertTriangle, Dumbbell, Eye, Pause, Play, Wind, X } from 'lucide-react';
import {
  EXERCISE_GUIDES,
  resolveExerciseGuide,
  type ExerciseVisualGuide,
} from '../../data/exerciseGuides';
import { ExerciseIllustrationSvg } from './ExerciseIllustrationSvg';

/**
 * Renders either the high-res parchment-and-ink JPEG OR the articulated anatomical
 * dual-pose + animated SVG illustration seamlessly in the same parchment frame.
 */
export const ExerciseVisualFrame: React.FC<{
  guide: ExerciseVisualGuide;
  animated?: boolean;
  compact?: boolean;
  className?: string;
}> = ({ guide, animated = false, compact = false, className = '' }) => {
  if (guide.imagePath) {
    return (
      <img
        src={guide.imagePath}
        alt={guide.title}
        loading="lazy"
        className={`h-full w-full object-contain bg-[#FAF6EC] ${className}`}
      />
    );
  }
  if (guide.sceneId) {
    return (
      <ExerciseIllustrationSvg
        sceneId={guide.sceneId}
        animated={animated}
        compact={compact}
        className={className}
      />
    );
  }
  return null;
};

/**
 * Compact 1-tap visual thumbnail button placed beside every exercise row
 * (Warmup, Main Strength/Cardio, Cooldown, Posture, Patella/Tennis, Year Map).
 */
export const ExerciseGuideThumbButton: React.FC<{
  exerciseId: string;
  exerciseName?: string;
  onOpen: (guide: ExerciseVisualGuide, displayTitle?: string) => void;
  size?: 'sm' | 'md';
}> = ({ exerciseId, exerciseName, onOpen, size = 'md' }) => {
  const guide = resolveExerciseGuide(exerciseId, exerciseName);
  const dim = size === 'sm' ? 'h-10 w-10 rounded-lg' : 'h-12 w-12 rounded-xl';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(guide, exerciseName);
      }}
      className={`group relative shrink-0 overflow-hidden border border-[#CBB896] bg-[#FAF6EC] shadow-xs transition hover:border-[#8A6228] hover:shadow active:scale-95 ${dim}`}
      title={`Vezi ilustrația: ${exerciseName || guide.title}`}
      aria-label={`Vezi cum se execută ${exerciseName || guide.title}`}
    >
      <ExerciseVisualFrame guide={guide} compact />
      <span className="pointer-events-none absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2C241E]/80 text-[#F5D692] shadow">
        <Eye className="h-2.5 w-2.5" />
      </span>
    </button>
  );
};

/** Detect if a combo exercise name mentions a second distinct movement so user can flip between both! */
function findCompanionGuide(guide: ExerciseVisualGuide, customTitle?: string): ExerciseVisualGuide | null {
  const t = (customTitle || '').toLowerCase();
  if (!t) return null;
  if (guide.slug === 'open_books' && t.includes('swimmer')) return EXERCISE_GUIDES.prone_swimmers;
  if (guide.slug === 'bird_dog' && t.includes('glute bridge')) return EXERCISE_GUIDES.glute_bridge;
  if (guide.slug === 'reverse_table_top' && t.includes('bird-dog')) return EXERCISE_GUIDES.bird_dog;
  if (guide.slug === 'forearm_plank' && t.includes('bird-dog')) return EXERCISE_GUIDES.bird_dog;
  if (guide.slug === 'forearm_plank' && t.includes('lateral')) return EXERCISE_GUIDES.side_plank;
  if (guide.slug === 'dead_bug' && t.includes('planș')) return EXERCISE_GUIDES.forearm_plank;
  if (guide.slug === 'db_seated_ohp' && t.includes('laterale')) return EXERCISE_GUIDES.db_lat_raise;
  if (guide.slug === 'db_rear_delt_fly' && t.includes('y-t-w')) return EXERCISE_GUIDES.prone_ytw;
  if (guide.slug === 'ez_bicep_curl' && t.includes('ciocan')) return EXERCISE_GUIDES.db_hammer_curl;
  if (guide.slug === 'db_hammer_curl' && t.includes('45°')) return EXERCISE_GUIDES.db_incline_curl;
  if (guide.slug === 'knee_to_wall' && t.includes('90/90')) return EXERCISE_GUIDES.hip_90_90;
  return null;
}

interface ExerciseGuideModalProps {
  guide: ExerciseVisualGuide | null;
  displayTitle?: string;
  onClose: () => void;
}

export const ExerciseGuideModal: React.FC<ExerciseGuideModalProps> = ({
  guide,
  displayTitle,
  onClose,
}) => {
  const [activeGuide, setActiveGuide] = useState<ExerciseVisualGuide | null>(guide);
  const [animated, setAnimated] = useState(true);

  useEffect(() => {
    setActiveGuide(guide);
    setAnimated(true);
  }, [guide]);

  if (!guide || !activeGuide) return null;

  const companion = findCompanionGuide(guide, displayTitle);
  const isShowingCompanion = Boolean(companion && activeGuide.slug === companion.slug);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="parchment-surface flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border-2 border-[#C8AE82] shadow-2xl"
        role="dialog"
        aria-label={`Ghid vizual: ${displayTitle || activeGuide.title}`}
      >
        {/* Warm Dark Timber Header */}
        <div className="flex shrink-0 items-start justify-between gap-2 bg-gradient-to-r from-[#2A2018] via-[#34281E] to-[#241B14] px-4 py-3 text-[#F6ECE0]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F2CA7A]">
              <span>{activeGuide.category}</span>
              <span className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1 text-[#D8C7AF]">
                <Dumbbell className="h-3 w-3" /> {activeGuide.equipment}
              </span>
            </div>
            <h3 className="mt-0.5 font-display text-sm font-bold leading-snug text-[#FFF6E6] sm:text-base">
              {isShowingCompanion ? activeGuide.title : displayTitle || activeGuide.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#F6ECE0] transition hover:bg-white/20"
            aria-label="Închide ghidul vizual"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="cronica-scroll flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* Combo Switcher Pill (when step has 2 distinct movements, e.g. Open Books + Prone Swimmers) */}
          {companion && (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E6DAC4] p-1">
              <button
                type="button"
                onClick={() => setActiveGuide(guide)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                  !isShowingCompanion ? 'bg-[#2C241E] text-[#F5D692]' : 'text-[#5C4E42]'
                }`}
              >
                1. {guide.title.split('(')[0].trim()}
              </button>
              <button
                type="button"
                onClick={() => setActiveGuide(companion)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                  isShowingCompanion ? 'bg-[#2C241E] text-[#F5D692]' : 'text-[#5C4E42]'
                }`}
              >
                2. {companion.title.split('(')[0].trim()}
              </button>
            </div>
          )}

          {/* Crisp Parchment Handbook Illustration Stage */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#D4C2A1] bg-[#FAF6EC] shadow-inner">
            <div className={activeGuide.imagePath ? 'aspect-square w-full' : 'aspect-[6/5] w-full'}>
              <ExerciseVisualFrame guide={activeGuide} animated={animated} />
            </div>

            {/* Animation Toggle for Articulated Anatomical Scenes */}
            {activeGuide.sceneId && !activeGuide.imagePath && (
              <button
                type="button"
                onClick={() => setAnimated((v) => !v)}
                className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-[#C8AE82] bg-[#2C241E]/90 px-2.5 py-1 text-[10.5px] font-bold text-[#F5D692] shadow transition hover:bg-[#3A2F27]"
              >
                {animated ? (
                  <>
                    <Pause className="h-3 w-3" /> Mișcare activă
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" /> Arată mișcarea
                  </>
                )}
              </button>
            )}

            <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-[#2C241E]/75 px-2 py-0.5 text-[9.5px] font-bold text-[#F6ECE0]">
              {activeGuide.imagePath ? 'Planșă Start → Finish' : animated ? 'Start ↔ Finish' : 'Poziție duală'}
            </span>
          </div>

          {/* Target Muscles Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeGuide.muscles.map((m) => (
              <span
                key={m}
                className="rounded-full border border-[#C95D42]/35 bg-[#FBF0EC] px-2.5 py-0.5 text-[10.5px] font-bold text-[#9A3E27]"
              >
                {m}
              </span>
            ))}
          </div>

          {/* 3 Concrete Execution Steps */}
          <div className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6B5B4D]">
              Cum se execută corect (3 pași)
            </div>
            <ol className="space-y-2">
              {activeGuide.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[#2C241E]">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#355E43] text-[10px] font-extrabold text-white tabular-nums">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Breathing & Safety Mistakes to Avoid */}
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-start gap-2 rounded-xl border border-[#C6D5DB] bg-[#EFF6F8] px-3 py-2 text-[11.5px] text-[#214557]">
              <Wind className="mt-0.5 h-4 w-4 shrink-0 text-[#3A6F8F]" />
              <div>
                <strong>Respirație:</strong> {activeGuide.breathing}
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-[#D9A78B] bg-[#FBF0E6] px-3 py-2 text-[11.5px] text-[#7D3617]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B85028]" />
              <div>
                <strong>De evitat:</strong> {activeGuide.avoid}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
