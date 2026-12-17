import React from 'react';
import type { BuildableItemId, ResolvedSeason } from '../types/cronica';

interface CityBuilderArtProps {
  itemId: BuildableItemId;
  level?: 1 | 2 | 3;
  season: ResolvedSeason;
  isWarmLit: boolean;
  className?: string;
}

/**
 * 100% hand-painted watercolor & sepia-ink transparent WebP sprites for ALL 16 City Builder
 * constructions across ALL multi-level visual upgrade tiers (Lv 1 → Lv 2 → Lv 3).
 * Zero rudimentary SVG vectors — every structure matches Citadela & Biblioteca in studio quality!
 */
export const SECONDARY_SPRITE_MAP: Record<BuildableItemId, Record<1 | 2 | 3, string>> = {
  blacksmith: {
    1: '/assets/buildings/blacksmith-t1.webp',
    2: '/assets/buildings/blacksmith-t2.webp',
    3: '/assets/buildings/blacksmith-t3.webp',
  },
  photo_studio: {
    1: '/assets/buildings/photo-studio-t1.webp',
    2: '/assets/buildings/photo-studio-t2.webp',
    3: '/assets/buildings/photo-studio-t3.webp',
  },
  watermill: {
    1: '/assets/buildings/watermill-t1.webp',
    2: '/assets/buildings/watermill-t2.webp',
    3: '/assets/buildings/watermill-t3.webp',
  },
  tennis_court: {
    1: '/assets/buildings/tennis-court-t1.webp',
    2: '/assets/buildings/tennis-court-t2.webp',
    3: '/assets/buildings/tennis-court-t3.webp',
  },
  stone_wall: {
    1: '/assets/buildings/stone-wall-t1.webp',
    2: '/assets/buildings/stone-wall-t2.webp',
    3: '/assets/buildings/stone-wall-t3.webp',
  },
  stone_gate: {
    1: '/assets/buildings/stone-gate-t1.webp',
    2: '/assets/buildings/stone-gate-t2.webp',
    3: '/assets/buildings/stone-gate-t2.webp',
  },
  watchtower: {
    1: '/assets/buildings/watchtower-t1.webp',
    2: '/assets/buildings/watchtower-t2.webp',
    3: '/assets/buildings/watchtower-t3.webp',
  },
  stone_bridge: {
    1: '/assets/buildings/stone-bridge-t1.webp',
    2: '/assets/buildings/stone-bridge-t2.webp',
    3: '/assets/buildings/stone-bridge-t2.webp',
  },
  villager_cottage: {
    1: '/assets/buildings/villager-cottage-t1.webp',
    2: '/assets/buildings/villager-cottage-t2.webp',
    3: '/assets/buildings/villager-cottage-t2.webp',
  },
  street_lantern: {
    1: '/assets/buildings/street-lantern-t1.webp',
    2: '/assets/buildings/street-lantern-t2.webp',
    3: '/assets/buildings/street-lantern-t2.webp',
  },
  cherry_tree: {
    1: '/assets/buildings/cherry-tree-t1.webp',
    2: '/assets/buildings/cherry-tree-t2.webp',
    3: '/assets/buildings/cherry-tree-t2.webp',
  },
  alpine_pines: {
    1: '/assets/buildings/alpine-pines-t1.webp',
    2: '/assets/buildings/alpine-pines-t2.webp',
    3: '/assets/buildings/alpine-pines-t2.webp',
  },
  orchard: {
    1: '/assets/buildings/orchard-t1.webp',
    2: '/assets/buildings/orchard-t2.webp',
    3: '/assets/buildings/orchard-t2.webp',
  },
  park_bench: {
    1: '/assets/buildings/park-bench-t1.webp',
    2: '/assets/buildings/park-bench-t2.webp',
    3: '/assets/buildings/park-bench-t2.webp',
  },
  plaza_fountain: {
    1: '/assets/buildings/plaza-fountain-t1.webp',
    2: '/assets/buildings/plaza-fountain-t2.webp',
    3: '/assets/buildings/plaza-fountain-t2.webp',
  },
  monument_statue: {
    1: '/assets/buildings/monument-statue-t1.webp',
    2: '/assets/buildings/monument-statue-t2.webp',
    3: '/assets/buildings/monument-statue-t2.webp',
  },
};

function hasWarmLanternOrHearth(itemId: BuildableItemId, level: 1 | 2 | 3): boolean {
  if (
    itemId === 'street_lantern' ||
    itemId === 'blacksmith' ||
    itemId === 'villager_cottage' ||
    itemId === 'photo_studio' ||
    itemId === 'watchtower' ||
    itemId === 'stone_gate'
  ) {
    return true;
  }
  if (
    level >= 2 &&
    (itemId === 'cherry_tree' ||
      itemId === 'stone_bridge' ||
      itemId === 'orchard' ||
      itemId === 'park_bench' ||
      itemId === 'alpine_pines' ||
      itemId === 'monument_statue' ||
      itemId === 'stone_wall')
  ) {
    return true;
  }
  return false;
}

export const CityBuilderArt: React.FC<CityBuilderArtProps> = ({
  itemId,
  level = 1,
  season,
  isWarmLit,
  className = 'w-full h-auto',
}) => {
  const spriteUrl = SECONDARY_SPRITE_MAP[itemId]?.[level] || SECONDARY_SPRITE_MAP[itemId]?.[1];

  // Harmonize every watercolor sprite subtly with the active alpine season
  const seasonFilter =
    season === 'winter'
      ? 'saturate(0.68) brightness(1.05) contrast(1.03) hue-rotate(8deg)'
      : season === 'autumn'
        ? 'sepia(0.20) saturate(1.18) hue-rotate(-11deg) brightness(0.99)'
        : season === 'spring'
          ? 'saturate(1.09) brightness(1.02)'
          : 'none';

  const showWarmHalo = isWarmLit && hasWarmLanternOrHearth(itemId, level);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {showWarmHalo && (
        <div
          className={`animate-lantern pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFBC4E]/35 blur-lg ${
            itemId === 'street_lantern'
              ? 'top-[28%] h-[46%] w-[70%]'
              : 'top-[52%] h-[48%] w-[52%]'
          }`}
        />
      )}
      <img
        src={spriteUrl}
        alt={`${itemId} nivel ${level}`}
        draggable={false}
        style={{ filter: seasonFilter }}
        className="pointer-events-none block h-full w-full object-contain transition-[filter] duration-500"
      />
    </div>
  );
};
