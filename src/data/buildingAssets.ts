import type { BuildingId } from '../types/cronica';

export interface BuildingMapPlacement {
  id: BuildingId;
  // Center anchor on the 3200x1800 terrain-grand-valley.webp coordinate space (percentages)
  xPct: number;
  yPct: number;
  // Base display width as % of the 3200px world width (generous spacing so user zooms in like Clash of Clans!)
  widthPctByTier: Record<1 | 2 | 3, number>;
  sprites: Record<1 | 2 | 3, string>;
  hasSmoke?: boolean;
  smokeOffsetPct?: { x: number; y: number };
  lanternOffsetPct?: { x: number; y: number };
  badgeColor: string;
}

/**
 * ALL 7 main buildings × ALL 3 visual tiers = 21/21 100% unique hand-painted WebP sprites,
 * anchored naturally onto the expansive sunlit clearings & crossroads of `terrain-grand-valley.webp`.
 */
export const BUILDING_PLACEMENTS: Record<BuildingId, BuildingMapPlacement> = {
  // Prime central-upper meadow overlooking the whole grand valley
  citadel: {
    id: 'citadel',
    xPct: 48.0,
    yPct: 37.0,
    widthPctByTier: { 1: 9.2, 2: 10.2, 3: 11.2 },
    sprites: {
      1: '/assets/buildings/citadel-t1.webp',
      2: '/assets/buildings/citadel-t2.webp',
      3: '/assets/buildings/citadel-t3.webp',
    },
    hasSmoke: true,
    smokeOffsetPct: { x: 42, y: 12 },
    lanternOffsetPct: { x: 58, y: 58 },
    badgeColor: '#C59341',
  },
  // Peaceful sunlit western terrace framed by alpine forest
  library: {
    id: 'library',
    xPct: 26.5,
    yPct: 43.0,
    widthPctByTier: { 1: 8.8, 2: 9.6, 3: 10.4 },
    sprites: {
      1: '/assets/buildings/library-t1.webp',
      2: '/assets/buildings/library-t2.webp',
      3: '/assets/buildings/library-t3.webp',
    },
    hasSmoke: false,
    lanternOffsetPct: { x: 48, y: 55 },
    badgeColor: '#486B82',
  },
  // Scenic upper-east ridge overlooking the river bend
  clocktower: {
    id: 'clocktower',
    xPct: 62.5,
    yPct: 38.5,
    widthPctByTier: { 1: 7.4, 2: 8.2, 3: 9.0 },
    sprites: {
      1: '/assets/buildings/clocktower-t1.webp',
      2: '/assets/buildings/clocktower-t2.webp',
      3: '/assets/buildings/clocktower-t3.webp',
    },
    hasSmoke: false,
    lanternOffsetPct: { x: 50, y: 28 },
    badgeColor: '#695A82',
  },
  // Heart of the valley — central dirt crossroads where every trail converges
  chronicle: {
    id: 'chronicle',
    xPct: 48.8,
    yPct: 54.0,
    widthPctByTier: { 1: 8.4, 2: 9.4, 3: 10.4 },
    sprites: {
      1: '/assets/buildings/chronicle-t1.webp',
      2: '/assets/buildings/chronicle-t2.webp',
      3: '/assets/buildings/chronicle-t3.webp',
    },
    hasSmoke: false,
    lanternOffsetPct: { x: 50, y: 50 },
    badgeColor: '#9E6E3B',
  },
  // Broad sunlit western training ground
  barracks: {
    id: 'barracks',
    xPct: 27.5,
    yPct: 63.0,
    widthPctByTier: { 1: 9.0, 2: 9.8, 3: 10.8 },
    sprites: {
      1: '/assets/buildings/barracks-t1.webp',
      2: '/assets/buildings/barracks-t2.webp',
      3: '/assets/buildings/barracks-t3.webp',
    },
    hasSmoke: false,
    lanternOffsetPct: { x: 42, y: 58 },
    badgeColor: '#A6543A',
  },
  // Lush riverbank meadow right next to the sparkling turquoise stream & upper bridge
  apothecary: {
    id: 'apothecary',
    xPct: 68.0,
    yPct: 58.0,
    widthPctByTier: { 1: 8.8, 2: 9.8, 3: 10.6 },
    sprites: {
      1: '/assets/buildings/apothecary-t1.webp',
      2: '/assets/buildings/apothecary-t2.webp',
      3: '/assets/buildings/apothecary-t3.webp',
    },
    hasSmoke: true,
    smokeOffsetPct: { x: 39, y: 14 },
    lanternOffsetPct: { x: 46, y: 54 },
    badgeColor: '#3C6E4F',
  },
  // Southern merchant trade plaza along the grand valley road
  guild: {
    id: 'guild',
    xPct: 47.0,
    yPct: 76.0,
    widthPctByTier: { 1: 8.8, 2: 9.8, 3: 10.8 },
    sprites: {
      1: '/assets/buildings/guild-t1.webp',
      2: '/assets/buildings/guild-t2.webp',
      3: '/assets/buildings/guild-t3.webp',
    },
    hasSmoke: false,
    lanternOffsetPct: { x: 52, y: 52 },
    badgeColor: '#B57F2E',
  },
};

// Back-to-front isometric draw order (sorted by Y)
export const BUILDING_DRAW_ORDER: BuildingId[] = [
  'citadel',
  'clocktower',
  'library',
  'chronicle',
  'apothecary',
  'barracks',
  'guild',
];
