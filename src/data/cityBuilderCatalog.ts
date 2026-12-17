import type {
  BuildableItemId,
  DistrictId,
  ResourceCost,
  SecondaryModuleId,
} from '../types/cronica';

export interface DistrictSpec {
  id: DistrictId;
  name: string;
  subtitle: string;
  horizonLabel: string;
  minTownHallLevel: number;
  cost: ResourceCost;
  description: string;
  /** Visual Fog-of-War zone on the 3200x1800 Grand Valley map (%) */
  fogRegion: {
    leftPct: number;
    topPct: number;
    widthPct: number;
    heightPct: number;
    badgeX: number;
    badgeY: number;
  };
}

export const DISTRICTS: DistrictSpec[] = [
  {
    id: 'central_meadow',
    name: 'Poiana Centrală',
    subtitle: 'Vatra Satului',
    horizonLabel: 'TH 1–3 · Luni 1–3',
    minTownHallLevel: 1,
    cost: { wood: 0, stone: 0, gold: 0, scrolls: 0 },
    description: 'Marea poiană centrală cu cele 7 clădiri de bază și 14 loturi generoase de construcție.',
    fogRegion: { leftPct: 0, topPct: 0, widthPct: 0, heightPct: 0, badgeX: 50, badgeY: 50 },
  },
  {
    id: 'east_quarter',
    name: 'Cartierul de Est (Peste Râu)',
    subtitle: 'Podurile & Malul Pârâului',
    horizonLabel: 'TH 4–5 · Luni 4–9',
    minTownHallLevel: 4,
    cost: { wood: 80, stone: 120, gold: 60, scrolls: 0 },
    description:
      'Ridici ceața de dincolo de pârâul montan și deschizi 10 loturi spectaculoase de-a lungul podurilor (Atelier Foto, Moară, Livadă, Teren de Tenis).',
    fogRegion: { leftPct: 76, topPct: 38, widthPct: 24, heightPct: 58, badgeX: 88, badgeY: 66 },
  },
  {
    id: 'northern_highlands',
    name: 'Terasele Alpine & Pădurea Nordică',
    subtitle: 'Crestele Panoramice',
    horizonLabel: 'TH 6–8 · Anii 1–2',
    minTownHallLevel: 6,
    cost: { wood: 160, stone: 220, gold: 140, scrolls: 100 },
    description:
      'Deschizi terasele înalte de la poalele munților și marginea pădurii de brazi — 8 loturi panoramice pentru turnuri, monumente și conace.',
    fogRegion: { leftPct: 6, topPct: 18, widthPct: 54, heightPct: 18, badgeX: 33, badgeY: 26 },
  },
  {
    id: 'imperial_ring',
    name: 'Centura Capitalei Imperiale',
    subtitle: 'Drumul Regal & Porțile de Sud',
    horizonLabel: 'TH 9–10 · Anii 3–5',
    minTownHallLevel: 9,
    cost: { wood: 300, stone: 400, gold: 300, scrolls: 200 },
    description:
      'Inelul exterior de sud-vest al capitalei alpine — 8 loturi monumentale pentru porți fortificate, bastioane și cartiere de săteni.',
    fogRegion: { leftPct: 0, topPct: 74, widthPct: 38, heightPct: 26, badgeX: 18, badgeY: 86 },
  },
];

export type BuildableCategory = 'functional' | 'fortification' | 'nature';

export interface BuildableItemSpec {
  id: BuildableItemId;
  name: string;
  category: BuildableCategory;
  shortDesc: string;
  cost: ResourceCost;
  maxLevel: 1 | 2 | 3;
  levelNames?: Partial<Record<1 | 2 | 3, string>>;
  unique?: boolean;
  unlocksModule?: SecondaryModuleId;
  populationBonus?: number;
  minTennisReadiness?: number;
  /** Display width as % of the expanded 3200px Grand Valley world */
  widthPct: number;
}

export const BUILDABLE_CATALOG: BuildableItemSpec[] = [
  // --- 4 CLĂDIRI SECUNDARE FUNCȚIONALE (3 Niveluri Vizuale de Upgrade fiecare!) ---
  {
    id: 'blacksmith',
    name: 'Fierăria',
    category: 'functional',
    shortDesc: 'Deblochează panoul de Recorduri Personale (PR-uri) la sală. 3 niveluri vizuale!',
    cost: { wood: 60, stone: 95, gold: 25, scrolls: 0 },
    maxLevel: 3,
    levelNames: {
      1: 'Șopron de Fierar (Lv 1)',
      2: 'Fierărie Alpină din Piatră (Lv 2)',
      3: 'Turnătoria Regală cu Furnal (Lv 3)',
    },
    unique: true,
    unlocksModule: 'blacksmith',
    populationBonus: 2,
    widthPct: 7.4,
  },
  {
    id: 'photo_studio',
    name: 'Atelierul Foto',
    category: 'functional',
    shortDesc: 'Managerul de Pachete Foto Iași & Portofoliu. 3 niveluri picturale complete!',
    cost: { wood: 65, stone: 40, gold: 110, scrolls: 20 },
    maxLevel: 3,
    levelNames: {
      1: 'Cabină de Fotografie (Lv 1)',
      2: 'Atelier cu Luminator de Sticlă (Lv 2)',
      3: 'Galeria Regală cu Cupolă de Sticlă (Lv 3)',
    },
    unique: true,
    unlocksModule: 'photo_studio',
    populationBonus: 2,
    widthPct: 7.8,
  },
  {
    id: 'watermill',
    name: 'Moara de Apă',
    category: 'functional',
    shortDesc: 'Analizorul de Hidratare pe 28 de zile. 3 niveluri vizuale cu roată de apă!',
    cost: { wood: 90, stone: 75, gold: 20, scrolls: 0 },
    maxLevel: 3,
    levelNames: {
      1: 'Moară de Lemn pe Pârâu (Lv 1)',
      2: 'Moară Alpină de Piatră (Lv 2)',
      3: 'Marele Apeduct cu Roți Duble (Lv 3)',
    },
    unique: true,
    unlocksModule: 'watermill',
    populationBonus: 2,
    widthPct: 8.2,
  },
  {
    id: 'tennis_court',
    name: 'Terenul de Tenis',
    category: 'functional',
    shortDesc: 'Jurnalul de Tenis (cere 50%+ Revenire la Tenis). Evoluează până la Arena Regală!',
    cost: { wood: 90, stone: 150, gold: 90, scrolls: 0 },
    maxLevel: 3,
    levelNames: {
      1: 'Teren de Zgură în Poiană (Lv 1)',
      2: 'Teren Alpin cu Pavilion (Lv 2)',
      3: 'Arena Regală de Zgură & Club (Lv 3)',
    },
    unique: true,
    unlocksModule: 'tennis_court',
    populationBonus: 3,
    minTennisReadiness: 50,
    widthPct: 9.2,
  },

  // --- FORTIFICAȚII & INFRASTRUCTURĂ (cu Niveluri de Upgrade!) ---
  {
    id: 'stone_wall',
    name: 'Zid de Apărare',
    category: 'fortification',
    shortDesc: 'Evoluează de la palisadă de lemn → zid crenelat din calcar → meterez imperial.',
    cost: { wood: 10, stone: 35, gold: 0, scrolls: 0 },
    maxLevel: 3,
    levelNames: {
      1: 'Palisadă & Zid de Piatră (Lv 1)',
      2: 'Zid Crenelat din Calcar (Lv 2)',
      3: 'Meterez Imperial cu Torțe (Lv 3)',
    },
    widthPct: 6.2,
  },
  {
    id: 'stone_gate',
    name: 'Poartă Fortificată',
    category: 'fortification',
    shortDesc: 'Evoluează de la arcadă de lemn & piatră → poartă imperială cu turnuri gemene.',
    cost: { wood: 30, stone: 70, gold: 20, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Poartă de Sat cu Felinar (Lv 1)',
      2: 'Poartă de Cetate cu Turnuri (Lv 2)',
    },
    populationBonus: 1,
    widthPct: 7.2,
  },
  {
    id: 'watchtower',
    name: 'Turn de Pază',
    category: 'fortification',
    shortDesc: 'Evoluează pe 3 niveluri: Turn de Lemn → Donjon de Piatră → Bastionul Carpaților!',
    cost: { wood: 40, stone: 85, gold: 25, scrolls: 0 },
    maxLevel: 3,
    levelNames: {
      1: 'Turn de Veghe din Lemn (Lv 1)',
      2: 'Donjon Alpin de Piatră (Lv 2)',
      3: 'Bastionul Carpaților (Lv 3)',
    },
    populationBonus: 1,
    widthPct: 6.4,
  },
  {
    id: 'stone_bridge',
    name: 'Punte de Piatră',
    category: 'fortification',
    shortDesc: 'Arcadă picturală din piatră cu mușchi și flori de munte peste pârâu sau potecă.',
    cost: { wood: 25, stone: 55, gold: 10, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Punte de Piatră Rustică (Lv 1)',
      2: 'Pod Arcuit cu Felinare (Lv 2)',
    },
    widthPct: 6.8,
  },
  {
    id: 'villager_cottage',
    name: 'Căsuță de Sătean',
    category: 'fortification',
    shortDesc: 'Casă cu bârne și horn fumegând (+3 săteni; la Lv 2 devine Conac Alpin cu etaj!).',
    cost: { wood: 55, stone: 35, gold: 15, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Căsuță Alpină cu Bârne (Lv 1)',
      2: 'Conac de Sătean cu Etaj (Lv 2)',
    },
    populationBonus: 3,
    widthPct: 7.0,
  },

  // --- NATURĂ, ATMOSFERĂ & DECOR (Stil Pictural Frieren) ---
  {
    id: 'street_lantern',
    name: 'Felinar de Fier Forjat',
    category: 'nature',
    shortDesc: 'Felinar medieval pe soclu de piatră (Lv 2: Candelabru dublu de fier forjat!).',
    cost: { wood: 10, stone: 15, gold: 20, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Felinar de Potecă (Lv 1)',
      2: 'Candelabru Regal Dublu (Lv 2)',
    },
    widthPct: 4.4,
  },
  {
    id: 'cherry_tree',
    name: 'Cireș Înflorit',
    category: 'nature',
    shortDesc: 'Cireș pictural cu coroană pastelată și petale pe iarbă (Lv 2: Cireș Secular!).',
    cost: { wood: 25, stone: 0, gold: 0, scrolls: 10 },
    maxLevel: 2,
    levelNames: {
      1: 'Cireș Înflorit (Lv 1)',
      2: 'Cireș Secular cu Felinare (Lv 2)',
    },
    widthPct: 6.0,
  },
  {
    id: 'alpine_pines',
    name: 'Pâlc de Brazi Alpini',
    category: 'nature',
    shortDesc: 'Brazi carpatini cu stânci și ferigi (Lv 2: Pădurea Seculară cu Izvor & Felinar!).',
    cost: { wood: 20, stone: 5, gold: 0, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Pâlc de Brazi Alpini (Lv 1)',
      2: 'Pădurea Seculară cu Izvor (Lv 2)',
    },
    widthPct: 6.2,
  },
  {
    id: 'orchard',
    name: 'Livadă Alpină',
    category: 'nature',
    shortDesc: 'Pomi fructiferi cu gard rustic și coșuri de recoltă (Lv 2: Livadă cu Pergolă!).',
    cost: { wood: 45, stone: 10, gold: 15, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Livadă Alpină (Lv 1)',
      2: 'Livadă Mare cu Foișor (Lv 2)',
    },
    populationBonus: 1,
    widthPct: 6.8,
  },
  {
    id: 'park_bench',
    name: 'Bancă & Flori de Munte',
    category: 'nature',
    shortDesc: 'Colț de odihnă din stejar sculptat (Lv 2: Foișor cu Trandafiri & Felinar!).',
    cost: { wood: 15, stone: 10, gold: 0, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Bancă & Flori de Munte (Lv 1)',
      2: 'Foișor cu Trandafiri & Bancă (Lv 2)',
    },
    widthPct: 5.2,
  },
  {
    id: 'plaza_fountain',
    name: 'Fântână de Piatră',
    category: 'nature',
    shortDesc: 'Fântână sculptată cu apă limpede (Lv 2: Fântână Imperială pe 2 niveluri!).',
    cost: { wood: 0, stone: 50, gold: 25, scrolls: 0 },
    maxLevel: 2,
    levelNames: {
      1: 'Fântână Sculptată (Lv 1)',
      2: 'Fântână Imperială cu Statuie (Lv 2)',
    },
    widthPct: 5.8,
  },
  {
    id: 'monument_statue',
    name: 'Monument al Cronicii',
    category: 'nature',
    shortDesc: 'Obelisc gravat din calcar și bronz (Lv 2: Monument Încununat cu Aur & Steaguri!).',
    cost: { wood: 0, stone: 60, gold: 30, scrolls: 35 },
    maxLevel: 2,
    levelNames: {
      1: 'Obelisc al Cronicii (Lv 1)',
      2: 'Monument Regal cu Steaguri (Lv 2)',
    },
    widthPct: 5.8,
  },
];

export function getBuildableSpec(id: BuildableItemId): BuildableItemSpec {
  return BUILDABLE_CATALOG.find((item) => item.id === id) || BUILDABLE_CATALOG[0];
}

export function getUpgradeCost(spec: BuildableItemSpec, currentLevel: 1 | 2 | 3): ResourceCost {
  const mult = currentLevel === 1 ? 1.4 : 2.1;
  return {
    wood: Math.round(spec.cost.wood * mult),
    stone: Math.round(spec.cost.stone * mult),
    gold: Math.round(spec.cost.gold * mult),
    scrolls: Math.round(spec.cost.scrolls * mult),
  };
}

export function getConstructionLevelName(spec: BuildableItemSpec, level: 1 | 2 | 3 = 1): string {
  return spec.levelNames?.[level] || `${spec.name} (Lv ${level})`;
}

export interface MapBuildSlot {
  id: string;
  districtId: DistrictId;
  xPct: number;
  yPct: number;
  label: string;
}

/**
 * 40 spacious build slots carefully distributed across the expanded 3200x1800 Grand Valley
 * so every construction has generous room and feels like an authentic Clash-of-Clans alpine kingdom!
 */
export const MAP_BUILD_SLOTS: MapBuildSlot[] = [
  // --- DISTRICT 1: POIANA CENTRALĂ (14 sloturi — disponibile din Ziua 1!) ---
  { id: 'c-1', districtId: 'central_meadow', xPct: 37.5, yPct: 39.5, label: 'Poiana Vest-Nord' },
  { id: 'c-2', districtId: 'central_meadow', xPct: 55.5, yPct: 43.0, label: 'Poiana Est-Nord' },
  { id: 'c-3', districtId: 'central_meadow', xPct: 36.5, yPct: 51.0, label: 'Răscrucea de Vest' },
  { id: 'c-4', districtId: 'central_meadow', xPct: 59.0, yPct: 51.5, label: 'Răscrucea de Est' },
  { id: 'c-5', districtId: 'central_meadow', xPct: 16.5, yPct: 54.0, label: 'Marginea Pădurii Vest' },
  { id: 'c-6', districtId: 'central_meadow', xPct: 38.0, yPct: 62.5, label: 'Drumul Cazarmei' },
  { id: 'c-7', districtId: 'central_meadow', xPct: 58.0, yPct: 63.0, label: 'Pajiștea Izvorului' },
  { id: 'c-8', districtId: 'central_meadow', xPct: 37.0, yPct: 74.0, label: 'Poarta de Sud-Vest' },
  { id: 'c-9', districtId: 'central_meadow', xPct: 59.5, yPct: 74.5, label: 'Drumul Podului' },
  { id: 'c-10', districtId: 'central_meadow', xPct: 49.0, yPct: 87.5, label: 'Intrarea Văii' },
  { id: 'c-11', districtId: 'central_meadow', xPct: 40.5, yPct: 47.0, label: 'Aleea Citadelei' },
  { id: 'c-12', districtId: 'central_meadow', xPct: 54.0, yPct: 69.5, label: 'Piațeta Negustorilor' },
  { id: 'c-13', districtId: 'central_meadow', xPct: 21.0, yPct: 71.0, label: 'Platoul de Vest' },
  { id: 'c-14', districtId: 'central_meadow', xPct: 72.5, yPct: 47.5, label: 'Malul Podului de Sus' },

  // --- DISTRICT 2: CARTIERUL DE EST — PESTE RÂU (10 sloturi, TH 4+) ---
  { id: 'e-1', districtId: 'east_quarter', xPct: 82.0, yPct: 43.0, label: 'Terasa Podului Nord' },
  { id: 'e-2', districtId: 'east_quarter', xPct: 89.5, yPct: 48.5, label: 'Poiana Pădurii de Est' },
  { id: 'e-3', districtId: 'east_quarter', xPct: 86.5, yPct: 57.5, label: 'Malul Pârâului Est' },
  { id: 'e-4', districtId: 'east_quarter', xPct: 93.5, yPct: 62.5, label: 'Livada de Est' },
  { id: 'e-5', districtId: 'east_quarter', xPct: 82.5, yPct: 68.0, label: 'Pajiștea de peste Râu' },
  { id: 'e-6', districtId: 'east_quarter', xPct: 91.0, yPct: 74.5, label: 'Poiana Meșteșugarilor' },
  { id: 'e-7', districtId: 'east_quarter', xPct: 84.5, yPct: 80.5, label: 'Capătul Podului de Jos' },
  { id: 'e-8', districtId: 'east_quarter', xPct: 93.0, yPct: 86.0, label: 'Grădina de Sud-Est' },
  { id: 'e-9', districtId: 'east_quarter', xPct: 75.5, yPct: 73.0, label: 'Vadul de Piatră' },
  { id: 'e-10', districtId: 'east_quarter', xPct: 76.0, yPct: 88.5, label: 'Promenada Râului' },

  // --- DISTRICT 3: TERASELE ALPINE & PĂDUREA NORDICĂ (8 sloturi, TH 6+) ---
  { id: 'n-1', districtId: 'northern_highlands', xPct: 14.5, yPct: 33.0, label: 'Poiana Brazilor Nord' },
  { id: 'n-2', districtId: 'northern_highlands', xPct: 24.5, yPct: 29.5, label: 'Terasa de Vest Sus' },
  { id: 'n-3', districtId: 'northern_highlands', xPct: 31.5, yPct: 26.5, label: 'Creasta de Nord-Vest' },
  { id: 'n-4', districtId: 'northern_highlands', xPct: 40.0, yPct: 23.5, label: 'Belvedere Citadelă V' },
  { id: 'n-5', districtId: 'northern_highlands', xPct: 54.0, yPct: 27.0, label: 'Belvedere Citadelă E' },
  { id: 'n-6', districtId: 'northern_highlands', xPct: 64.0, yPct: 29.0, label: 'Creasta Râului Nord' },
  { id: 'n-7', districtId: 'northern_highlands', xPct: 78.0, yPct: 33.5, label: 'Pădurea de Nord-Est' },
  { id: 'n-8', districtId: 'northern_highlands', xPct: 88.5, yPct: 35.0, label: 'Belvedere Est-Nord' },

  // --- DISTRICT 4: CENTURA CAPITALEI IMPERIALE (8 sloturi, TH 9+) ---
  { id: 'i-1', districtId: 'imperial_ring', xPct: 11.5, yPct: 64.5, label: 'Bastionul de Vest' },
  { id: 'i-2', districtId: 'imperial_ring', xPct: 13.5, yPct: 78.0, label: 'Turnul Sud-Vest' },
  { id: 'i-3', districtId: 'imperial_ring', xPct: 23.0, yPct: 82.0, label: 'Zidul Drumului Mare' },
  { id: 'i-4', districtId: 'imperial_ring', xPct: 33.0, yPct: 86.5, label: 'Cartierul de Sud-Vest' },
  { id: 'i-5', districtId: 'imperial_ring', xPct: 40.5, yPct: 92.5, label: 'Poarta Regală Sud' },
  { id: 'i-6', districtId: 'imperial_ring', xPct: 62.0, yPct: 88.5, label: 'Bastionul Podului' },
  { id: 'i-7', districtId: 'imperial_ring', xPct: 9.5, yPct: 45.0, label: 'Santinela Pădurii' },
  { id: 'i-8', districtId: 'imperial_ring', xPct: 17.5, yPct: 91.5, label: 'Intrarea Imperială' },
];

export function canAfford(balance: ResourceCost, cost: ResourceCost): boolean {
  return (
    balance.wood >= cost.wood &&
    balance.stone >= cost.stone &&
    balance.gold >= cost.gold &&
    balance.scrolls >= cost.scrolls
  );
}
