/**
 * Cronica v10.0 — Exact Home Plate & Equipment Calculator
 *
 * Real home inventory:
 *  • 2 adjustable dumbbell handles (editable empty weight, default 1.5 kg each)
 *  • 1 EZ-bar / Bara în Z (editable empty weight, default 5.5 kg)
 *  • Movable plates pool (20 kg total): 6 × 2 kg + 8 × 1 kg
 *  • 2 fixed dumbbells: 2 × 2 kg (ideal for warmups, rear delts, lateral raises)
 */

export type EquipmentMode =
  | 'two-dumbbells'
  | 'one-dumbbell'
  | 'ez-bar'
  | 'fixed-2kg'
  | 'bodyweight'
  | 'treadmill';

export interface EquipmentConfig {
  dumbbellHandleKg: number; // default 1.5
  ezBarKg: number; // default 5.5
}

export interface PlateLoadingPlan {
  mode: EquipmentMode;
  /** Validated plates weight (per dumbbell for 'two-dumbbells'; total plates for 'one-dumbbell' / 'ez-bar') */
  platesKg: number;
  /** Empty bar/handle weight included in real total */
  barWeightKg: number;
  /** Real lifted weight (per dumbbell for 'two-dumbbells'; total for 'one-dumbbell' / 'ez-bar') */
  totalLoadKg: number;
  /** Real total lifted weight across BOTH hands when computing workout tonnage */
  tonnageLoadKg: number;
  /** Maximum valid platesKg for this mode given the 20 kg pool */
  maxPlatesKg: number;
  /** Compact human-readable Romanian loading badge */
  badgeText: string;
  /** Optional quick tip (e.g. fixed 2 kg shortcut or sleeve space safety note >16 kg) */
  tip?: string;
  /** True when at the ceiling of the user's movable plate inventory */
  atPlateCeiling: boolean;
}

export const DEFAULT_EQUIPMENT_CONFIG: EquipmentConfig = {
  dumbbellHandleKg: 1.5,
  ezBarKg: 5.5,
};

const VALID_TWO_DB_PLATES = [0, 2, 4, 6, 8, 10] as const;
const VALID_SINGLE_LOAD_PLATES = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20] as const;

/** Decomposes `sideKg` (0..10) using at most 3 × 2 kg and 4 × 1 kg plates */
function decomposeSingleSide(sideKg: number): number[] {
  const plates: number[] = [];
  let rem = Math.max(0, Math.min(10, Math.round(sideKg)));
  let twos = 3;
  let ones = 4;
  while (rem >= 2 && twos > 0) {
    plates.push(2);
    rem -= 2;
    twos--;
  }
  while (rem >= 1 && ones > 0) {
    plates.push(1);
    rem -= 1;
    ones--;
  }
  return plates;
}

function fmtSide(plates: number[]): string {
  return plates.length > 0 ? `[${plates.join('+')}]` : '[0]';
}

function snapToValid(target: number, validSteps: readonly number[]): number {
  let best = validSteps[0];
  let bestDiff = Math.abs(target - best);
  for (const v of validSteps) {
    const diff = Math.abs(target - v);
    if (diff < bestDiff) {
      best = v;
      bestDiff = diff;
    }
  }
  return best;
}

export function getMaxPlatesForMode(mode: EquipmentMode): number {
  switch (mode) {
    case 'two-dumbbells':
      return 10;
    case 'one-dumbbell':
    case 'ez-bar':
      return 20;
    case 'fixed-2kg':
      return 2;
    default:
      return 0;
  }
}

export function getNextPlateStep(mode: EquipmentMode, currentPlatesKg: number): number | null {
  const max = getMaxPlatesForMode(mode);
  if (mode === 'bodyweight' || mode === 'treadmill' || mode === 'fixed-2kg') return null;
  if (currentPlatesKg >= max) return null;
  const steps = mode === 'two-dumbbells' ? VALID_TWO_DB_PLATES : VALID_SINGLE_LOAD_PLATES;
  const next = steps.find((s) => s > currentPlatesKg);
  return next !== undefined ? next : null;
}

export function calculatePlateLoading(
  mode: EquipmentMode,
  requestedPlatesKg: number,
  config: EquipmentConfig = DEFAULT_EQUIPMENT_CONFIG
): PlateLoadingPlan {
  const handleKg = Number.isFinite(config.dumbbellHandleKg) && config.dumbbellHandleKg >= 0 ? config.dumbbellHandleKg : 1.5;
  const ezKg = Number.isFinite(config.ezBarKg) && config.ezBarKg >= 0 ? config.ezBarKg : 5.5;

  if (mode === 'bodyweight') {
    return {
      mode,
      platesKg: 0,
      barWeightKg: 0,
      totalLoadKg: 0,
      tonnageLoadKg: 20, // conservative effective load for volume tracking
      maxPlatesKg: 0,
      badgeText: 'Greutate corporală',
      atPlateCeiling: false,
    };
  }

  if (mode === 'treadmill') {
    return {
      mode,
      platesKg: 0,
      barWeightKg: 0,
      totalLoadKg: 0,
      tonnageLoadKg: 0,
      maxPlatesKg: 0,
      badgeText: 'Bandă Fitronic D6000 (Nivel 1–20)',
      atPlateCeiling: false,
    };
  }

  if (mode === 'fixed-2kg') {
    return {
      mode,
      platesKg: 2,
      barWeightKg: 0,
      totalLoadKg: 2,
      tonnageLoadKg: 4,
      maxPlatesKg: 2,
      badgeText: 'Ganterele fixe 2 kg (2 × 2 kg)',
      tip: 'Folosește ganterele fixe de 2 kg — economisești timp la schimbat discuri.',
      atPlateCeiling: true,
    };
  }

  if (mode === 'two-dumbbells') {
    const platesKg = snapToValid(requestedPlatesKg, VALID_TWO_DB_PLATES);
    if (platesKg === 0) {
      return {
        mode,
        platesKg: 0,
        barWeightKg: handleKg,
        totalLoadKg: handleKg,
        tonnageLoadKg: Number((handleKg * 2).toFixed(1)),
        maxPlatesKg: 10,
        badgeText: `2 Gantere goale (${handleKg} kg/DB)`,
        atPlateCeiling: false,
      };
    }

    if (platesKg === 2) {
      const total = Number((2 + handleKg).toFixed(1));
      return {
        mode,
        platesKg: 2,
        barWeightKg: handleKg,
        totalLoadKg: total,
        tonnageLoadKg: Number((total * 2).toFixed(1)),
        maxPlatesKg: 10,
        badgeText: `2 DB: [1]|[1] (= 2 kg discuri + ${handleKg} kg = ${total} kg/DB)`,
        tip: 'Scurtătură rapidă: poți folosi direct ganterele fixe de 2 kg!',
        atPlateCeiling: false,
      };
    }

    const total = Number((platesKg + handleKg).toFixed(1));
    let layout = '';
    if (platesKg === 4) {
      layout = '2 DB: [2] | [2]';
    } else if (platesKg === 6) {
      layout = '2 DB: [2+1] | [2+1]';
    } else if (platesKg === 8) {
      layout = 'DB1 [2+2]|[2+2] · DB2 [2+1+1]|[2+1+1]';
    } else {
      // 10 kg/DB = 100% balanced 5 kg | 5 kg on BOTH dumbbells using all 6×2 kg + 8×1 kg!
      layout = 'DB1 [2+2+1]|[2+2+1] · DB2 [2+1+1+1]|[2+1+1+1]';
    }

    return {
      mode,
      platesKg,
      barWeightKg: handleKg,
      totalLoadKg: total,
      tonnageLoadKg: Number((total * 2).toFixed(1)),
      maxPlatesKg: 10,
      badgeText: `${layout} (= ${platesKg} kg discuri + ${handleKg} kg = ${total} kg/DB)`,
      atPlateCeiling: platesKg >= 10,
    };
  }

  if (mode === 'one-dumbbell') {
    const platesKg = snapToValid(requestedPlatesKg, VALID_SINGLE_LOAD_PLATES);
    const side = decomposeSingleSide(platesKg / 2);
    const total = Number((platesKg + handleKg).toFixed(1));
    return {
      mode,
      platesKg,
      barWeightKg: handleKg,
      totalLoadKg: total,
      tonnageLoadKg: total,
      maxPlatesKg: 20,
      badgeText:
        platesKg === 0
          ? `1 Ganteră goală (${handleKg} kg)`
          : `1 DB: ${fmtSide(side)} | ${fmtSide(side)} (= ${platesKg} kg discuri + ${handleKg} kg = ${total} kg)`,
      tip: platesKg > 16 ? 'Verifică dacă încap toate discurile în siguranță pe filet.' : undefined,
      atPlateCeiling: platesKg >= 20,
    };
  }

  // 'ez-bar' (Bara în Z)
  const platesKg = snapToValid(requestedPlatesKg, VALID_SINGLE_LOAD_PLATES);
  const side = decomposeSingleSide(platesKg / 2);
  const total = Number((platesKg + ezKg).toFixed(1));
  return {
    mode,
    platesKg,
    barWeightKg: ezKg,
    totalLoadKg: total,
    tonnageLoadKg: total,
    maxPlatesKg: 20,
    badgeText:
      platesKg === 0
        ? `Bara Z goală (${ezKg} kg)`
        : `Bara Z: ${fmtSide(side)} | ${fmtSide(side)} (= ${platesKg} kg discuri + ${ezKg} kg bară = ${total} kg)`,
    atPlateCeiling: platesKg >= 20,
  };
}
