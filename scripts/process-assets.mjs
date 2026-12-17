import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ARTIFACT_DIR = 'C:/Users/LENOVO/.gemini/antigravity/brain/f322e6d6-6a05-4b9c-9358-43b86eee57e7';
const OUT_DIR = path.resolve('public/assets');
const BUILDINGS_DIR = path.join(OUT_DIR, 'buildings');

fs.mkdirSync(BUILDINGS_DIR, { recursive: true });

// Find latest generated file matching prefix
function findLatest(prefix) {
  const files = fs
    .readdirSync(ARTIFACT_DIR)
    .filter((f) => f.startsWith(prefix) && /\.(jpg|jpeg|png|webp)$/i.test(f))
    .sort();
  return files.length ? path.join(ARTIFACT_DIR, files[files.length - 1]) : null;
}

/**
 * Edge-connected flood-fill white background removal with soft anti-aliased fringe feathering.
 * Preserves interior light pixels (limestone, windows, water foam) while stripping outer pure-white margins.
 * When `punchInteriorPureWhite` is enabled (for arches, lattices, watchtower trusses, tree branches),
 * strictly pure-white neutral holes (minC >= 245, chroma <= 6) are also cleanly alpha-keyed!
 */
async function removeWhiteBgFromSharp(sharpInput, destPath, maxDim = 680, punchInteriorPureWhite = false) {
  const { data, info } = await sharpInput
    .resize(maxDim, maxDim, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const visited = new Uint8Array(width * height);
  const isBg = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const isNearWhite = (idx) => {
    const p = idx * channels;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC > 228 && maxC - minC < 24;
  };

  const enqueue = (x, y) => {
    const idx = y * width + x;
    if (!visited[idx] && isNearWhite(idx)) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueue(x - 1, y);
    if (x < width - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < height - 1) enqueue(x, y + 1);
  }

  // Optional punch-out for enclosed pure-white neutral holes (open archways, wooden truss gaps, iron scrolls, tree gaps)
  if (punchInteriorPureWhite) {
    const holeQueue = new Int32Array(width * height);
    let hHead = 0;
    let hTail = 0;
    for (let i = 0; i < width * height; i++) {
      if (isBg[i]) continue;
      const p = i * channels;
      const minC = Math.min(data[p], data[p + 1], data[p + 2]);
      const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
      if (minC >= 244 && maxC - minC <= 7) {
        isBg[i] = 1;
        holeQueue[hTail++] = i;
      }
    }
    // Expand 1 step into near-white anti-aliased fringe inside holes
    while (hHead < hTail) {
      const idx = holeQueue[hHead++];
      const x = idx % width;
      const y = (idx - x) / width;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < width - 1 ? idx + 1 : -1,
        y > 0 ? idx - width : -1,
        y < height - 1 ? idx + width : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || isBg[n]) continue;
        const p = n * channels;
        const minC = Math.min(data[p], data[p + 1], data[p + 2]);
        const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
        if (minC >= 234 && maxC - minC <= 12) {
          isBg[n] = 1;
          holeQueue[hTail++] = n;
        }
      }
    }
  }

  // Zero alpha on background & softly feather 1px border against white halo
  for (let i = 0; i < width * height; i++) {
    const p = i * channels;
    if (isBg[i]) {
      data[p + 3] = 0;
    } else {
      const x = i % width;
      const y = (i - x) / width;
      let bgNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height && isBg[ny * width + nx]) {
            bgNeighbors++;
          }
        }
      }
      if (bgNeighbors > 0) {
        const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
        if (lum > 200) {
          const factor = Math.max(0, 1 - (lum - 200) / 55);
          data[p + 3] = Math.round(255 * factor);
          data[p] = Math.max(0, data[p] - 25);
          data[p + 1] = Math.max(0, data[p + 1] - 28);
          data[p + 2] = Math.max(0, data[p + 2] - 35);
        } else if (bgNeighbors >= 4) {
          data[p + 3] = 195;
        }
      }
    }
  }

  await sharp(data, { raw: { width, height, channels } })
    .trim({ threshold: 10 })
    .extend({
      top: 8,
      bottom: 8,
      left: 8,
      right: 8,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 88, alphaQuality: 92 })
    .toFile(destPath);
}

async function removeWhiteBgToPng(srcPath, destPath, maxDim = 640) {
  return removeWhiteBgFromSharp(sharp(srcPath), destPath, maxDim, false);
}

async function slice2x2Sheet(sheetFileName, quadrants) {
  const srcPath = path.join(ARTIFACT_DIR, sheetFileName);
  if (!fs.existsSync(srcPath)) {
    console.warn('Missing 2x2 sheet:', sheetFileName);
    return 0;
  }
  const meta = await sharp(srcPath).metadata();
  const w = meta.width;
  const h = meta.height;
  const hw = Math.floor(w / 2);
  const hh = Math.floor(h / 2);

  const rects = [
    { left: 0, top: 0, width: hw, height: hh },           // TL
    { left: hw, top: 0, width: w - hw, height: hh },      // TR
    { left: 0, top: hh, width: hw, height: h - hh },      // BL
    { left: hw, top: hh, width: w - hw, height: h - hh }, // BR
  ];

  let count = 0;
  for (let i = 0; i < 4; i++) {
    const q = quadrants[i];
    if (!q) continue;
    const outPath = path.join(BUILDINGS_DIR, q.outName);
    const crop = sharp(srcPath).extract(rects[i]);
    await removeWhiteBgFromSharp(crop, outPath, 680, Boolean(q.punchHoles));
    console.log('Sliced', q.outName, '<-', sheetFileName, `[Q${i + 1}]`);
    count++;
  }
  return count;
}

async function main() {
  // 1. Grand Expanded Valley background (high-res 2560x1440 crisp WebP for deep zoom!)
  const grandTerrainSrc = findLatest('terrain_grand_valley');
  if (grandTerrainSrc) {
    await sharp(grandTerrainSrc)
      .resize(2560, 1440, { fit: 'cover', kernel: 'lanczos3' })
      .webp({ quality: 90 })
      .toFile(path.join(OUT_DIR, 'terrain-grand-valley.webp'));
    console.log('Processed terrain-grand-valley.webp from', path.basename(grandTerrainSrc));
  }

  const terrainSrc = findLatest('terrain_valley');
  if (terrainSrc) {
    await sharp(terrainSrc)
      .resize(1920, 1080, { fit: 'cover' })
      .webp({ quality: 88 })
      .toFile(path.join(OUT_DIR, 'terrain-valley.webp'));
    console.log('Processed terrain-valley.webp from', path.basename(terrainSrc));
  }

  // 2. All main & secondary painterly building sprites
  const sprites = [
    ['citadel_t1', 'citadel-t1.webp'],
    ['citadel_t2', 'citadel-t2.webp'],
    ['citadel_t3', 'citadel-t3.webp'],
    ['library_t1', 'library-t1.webp'],
    ['library_t2', 'library-t2.webp'],
    ['library_t3', 'library-t3.webp'],
    ['barracks_t1', 'barracks-t1.webp'],
    ['barracks_t2', 'barracks-t2.webp'],
    ['barracks_t3', 'barracks-t3.webp'],
    ['guild_t1', 'guild-t1.webp'],
    ['guild_t2', 'guild-t2.webp'],
    ['guild_t3', 'guild-t3.webp'],
    ['apothecary_t1', 'apothecary-t1.webp'],
    ['apothecary_t2', 'apothecary-t2.webp'],
    ['apothecary_t3', 'apothecary-t3.webp'],
    ['clocktower_t1', 'clocktower-t1.webp'],
    ['clocktower_t2', 'clocktower-t2.webp'],
    ['clocktower_t3', 'clocktower-t3.webp'],
    ['chronicle_t1', 'chronicle-t1.webp'],
    ['chronicle_t2', 'chronicle-t2.webp'],
    ['chronicle_t3', 'chronicle-t3.webp'],
    // Secondary functional & upgrade painterly sprites
    ['photo_studio_t1', 'photo-studio-t1.webp'],
    ['photo_studio_t2', 'photo-studio-t2.webp'],
    ['photo_studio_t3', 'photo-studio-t3.webp'],
    ['watermill_t1', 'watermill-t1.webp'],
    ['watermill_t2', 'watermill-t2.webp'],
    ['watermill_t3', 'watermill-t3.webp'],
    ['tennis_court_t1', 'tennis-court-t1.webp'],
    ['tennis_court_t2', 'tennis-court-t2.webp'],
    ['tennis_court_t3', 'tennis-court-t3.webp'],
    ['blacksmith_t1', 'blacksmith-t1.webp'],
    ['blacksmith_t2', 'blacksmith-t2.webp'],
    ['blacksmith_t3', 'blacksmith-t3.webp'],
  ];

  const available = [];
  const missing = [];

  for (const [prefix, outName] of sprites) {
    const src = findLatest(prefix);
    if (src) {
      await removeWhiteBgToPng(src, path.join(BUILDINGS_DIR, outName), 768);
      available.push(outName);
      console.log('Processed', outName, '<-', path.basename(src));
    } else {
      missing.push(outName);
    }
  }

  // 3. Slice ALL 9 Painterly 2x2 Sprite Sheets (36 secondary buildings, multi-level upgrades & campaign monuments!)
  const sheets = [
    [
      'medieval_alpine_buildings_grid_1797482619693.jpg',
      [
        { outName: 'blacksmith-t1.webp', punchHoles: false },
        { outName: 'blacksmith-t2.webp', punchHoles: false },
        { outName: 'blacksmith-t3.webp', punchHoles: false },
        { outName: 'plaza-fountain-t1.webp', punchHoles: false },
      ],
    ],
    [
      'medieval_alpine_buildings_2x2_1797482621902.jpg',
      [
        { outName: 'plaza-fountain-t2.webp', punchHoles: false },
        { outName: 'watermill-t1.webp', punchHoles: false },
        { outName: 'watermill-t3.webp', punchHoles: false },
        { outName: 'tennis-court-t1.webp', punchHoles: false },
      ],
    ],
    [
      'medieval_alpine_structures_2x2_1797482624782.jpg',
      [
        { outName: 'tennis-court-t2.webp', punchHoles: false },
        { outName: 'stone-wall-t1.webp', punchHoles: true },
        { outName: 'stone-wall-t2.webp', punchHoles: false },
        { outName: 'stone-wall-t3.webp', punchHoles: false },
      ],
    ],
    [
      'medieval_alpine_gates_watchtowers_2x2_v2_1797482647517.jpg',
      [
        { outName: 'stone-gate-t1.webp', punchHoles: true },
        { outName: 'stone-gate-t2.webp', punchHoles: true },
        { outName: 'watchtower-t1.webp', punchHoles: true },
        { outName: 'watchtower-t2.webp', punchHoles: false },
      ],
    ],
    [
      'medieval_alpine_buildings_2x2_1797482619857.jpg',
      [
        { outName: 'stone-bridge-t1.webp', punchHoles: false },
        { outName: 'stone-bridge-t2.webp', punchHoles: true },
        { outName: 'villager-cottage-t1.webp', punchHoles: false },
        { outName: 'villager-cottage-t2.webp', punchHoles: false },
      ],
    ],
    [
      'alpine_decorations_2x2_grid_1797482673245.jpg',
      [
        { outName: 'street-lantern-t1.webp', punchHoles: true },
        { outName: 'street-lantern-t2.webp', punchHoles: true },
        { outName: 'cherry-tree-t1.webp', punchHoles: true },
        { outName: 'cherry-tree-t2.webp', punchHoles: true },
      ],
    ],
    [
      'medieval_alpine_nature_orchard_2x2_1797482675781.jpg',
      [
        { outName: 'alpine-pines-t1.webp', punchHoles: true },
        { outName: 'alpine-pines-t2.webp', punchHoles: false },
        { outName: 'orchard-t1.webp', punchHoles: false },
        { outName: 'orchard-t2.webp', punchHoles: false },
      ],
    ],
    [
      'medieval_alpine_landmarks_2x2_1797482675096.jpg',
      [
        { outName: 'park-bench-t1.webp', punchHoles: true },
        { outName: 'park-bench-t2.webp', punchHoles: true },
        { outName: 'monument-statue-t1.webp', punchHoles: false },
        { outName: 'monument-statue-t2.webp', punchHoles: true },
      ],
    ],
    [
      'medieval_alpine_monuments_grid_1797482674259.jpg',
      [
        { outName: 'monument-heart.webp', punchHoles: false },
        { outName: 'monument-guild.webp', punchHoles: true },
        { outName: 'monument-tennis.webp', punchHoles: false },
        { outName: 'watchtower-t3.webp', punchHoles: false },
      ],
    ],
  ];

  let slicedTotal = 0;
  for (const [sheetFile, quads] of sheets) {
    slicedTotal += await slice2x2Sheet(sheetFile, quads);
  }

  console.log(`\nSummary: ${available.length} solo sprites + ${slicedTotal} sliced sheet sprites processed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
