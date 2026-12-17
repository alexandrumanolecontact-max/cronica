import type {
  ActivityEvent,
  BodyMeasurement,
  BookItem,
  ChronicleMemory,
  CronicaState,
  CulturalExperience,
  CustomCampaign,
  DailyLog,
  DeepWorkSession,
  FacultyCourse,
  FinancialEntry,
  OutreachContact,
  PhotoPackageItem,
  PlacedConstruction,
  PortfolioShot,
  ReadingSession,
  SchemaMigrationRecord,
  TimeCapsuleLetter,
  TravelLogEntry,
  UnlockedDistrictRecord,
  WorkoutEntry,
} from '../types/cronica';
import { dataUrlToBlob, putPhotoRecord } from './photoStore';

/**
 * Monotonic schema version for Cronica Lifetime Storage.
 * History:
 *  • v1 — Initial release (7 buildings, daily logs, workouts, books, finances, base64 photos)
 *  • v2 — Active City Builder (placedConstructions, unlockedDistricts, photoPackages, portfolioShots, seasons)
 *  • v3 — Life Archive & RPG Campaigns (travelEntries, customCampaigns, Goodreads quotes/chapterNotes, PR tracking)
 *  • v4 — Lifetime Hardening (explicit schemaVersion, per-row updatedAt for normalized 17-table sync, binary Blob photoPath storage)
 *  • v5 — Living World & Cultural Archive (Taverna experiences, Wax-Sealed Time Capsules, Narrative Chronicle postscripts — 19 normalized tables)
 *  • v6 — Active Personal Coach (Editable 1-Year Periodized Fitness Plan, Custom Meal Swaps, Sleep Target Ladder)
 *  • v7 — Quantified-Self Telemetry & RPG Analytics (richer daily_logs & body_measurements + append-only activity_events stream — 20 normalized tables)
 *  • v8 — Smart Continuity Reminders & Daily Notifications (profile.reminderSettings synced in cronica_profiles)
 *  • v9 — 260-Session Non-Calendar 2027 Workout Engine (profile.workoutProgramState + session metadata on workouts)
 *  • v10 — 4-Phase Patella Stabilization & Return-to-Tennis Readiness Gate (profile.tennisKneeState)
 */
export const CURRENT_SCHEMA_VERSION = 10;

export interface MigrationResult {
  state: CronicaState;
  migratedFrom: number;
  extractedPhotos: number;
  changed: boolean;
}

export function detectSchemaVersion(raw: Partial<CronicaState> | null | undefined): number {
  if (!raw || typeof raw !== 'object') return CURRENT_SCHEMA_VERSION;
  if (typeof raw.schemaVersion === 'number' && Number.isFinite(raw.schemaVersion)) {
    return raw.schemaVersion;
  }
  if (typeof raw.version === 'number' && Number.isFinite(raw.version)) {
    return raw.version;
  }
  return 1;
}

function stamp<T extends { updatedAt?: string; createdAt?: string }>(
  item: T,
  fallbackIso: string
): T {
  if (item.updatedAt) return item;
  return {
    ...item,
    updatedAt: item.createdAt && item.createdAt.includes('T') ? item.createdAt : fallbackIso,
  };
}

/**
 * Pure, synchronous, idempotent schema upgrade pipeline (v1 → v2 → v3 → v4).
 * Never deletes historical records — only backfills missing fields & timestamps.
 */
export function runSyncSchemaUpgrades(
  rawInput: Partial<CronicaState>,
  defaults: CronicaState
): { state: CronicaState; migratedFrom: number; changed: boolean } {
  const fromVersion = detectSchemaVersion(rawInput);
  const fallbackIso =
    typeof rawInput.lastUpdatedAt === 'string' && rawInput.lastUpdatedAt
      ? rawInput.lastUpdatedAt
      : new Date().toISOString();

  // Start by merging top-level structure safely without erasing existing arrays
  let working: CronicaState = {
    ...defaults,
    ...rawInput,
    version: rawInput.version ?? fromVersion,
    schemaVersion: fromVersion,
    migrationHistory: Array.isArray(rawInput.migrationHistory) ? [...rawInput.migrationHistory] : [],
    profile: {
      ...defaults.profile,
      ...(rawInput.profile || {}),
      prepChecklist: { ...(rawInput.profile?.prepChecklist || {}) },
      photoPlanChecklist: { ...(rawInput.profile?.photoPlanChecklist || {}) },
      shoppingChecked: { ...(rawInput.profile?.shoppingChecked || {}) },
      mealPrepChecked: { ...(rawInput.profile?.mealPrepChecked || {}) },
      chroniclePostscripts: { ...(rawInput.profile?.chroniclePostscripts || {}) },
      customMealOverrides: { ...(rawInput.profile?.customMealOverrides || {}) },
      targetWakeTime: rawInput.profile?.targetWakeTime || defaults.profile.targetWakeTime || '06:30',
    },
    dailyLogs: { ...(rawInput.dailyLogs || {}) },
    workouts: Array.isArray(rawInput.workouts) ? [...rawInput.workouts] : [],
    books:
      Array.isArray(rawInput.books) && rawInput.books.length > 0
        ? [...rawInput.books]
        : [...defaults.books],
    readingSessions: Array.isArray(rawInput.readingSessions) ? [...rawInput.readingSessions] : [],
    facultyCourses: Array.isArray(rawInput.facultyCourses)
      ? [...rawInput.facultyCourses]
      : [...defaults.facultyCourses],
    deepWorkSessions: Array.isArray(rawInput.deepWorkSessions) ? [...rawInput.deepWorkSessions] : [],
    outreachContacts: Array.isArray(rawInput.outreachContacts) ? [...rawInput.outreachContacts] : [],
    financialEntries: Array.isArray(rawInput.financialEntries) ? [...rawInput.financialEntries] : [],
    measurements: Array.isArray(rawInput.measurements) ? [...rawInput.measurements] : [],
    memories:
      Array.isArray(rawInput.memories) && rawInput.memories.length > 0
        ? [...rawInput.memories]
        : [...defaults.memories],
    placedConstructions: { ...(rawInput.placedConstructions || {}) },
    unlockedDistricts: Array.isArray(rawInput.unlockedDistricts) ? [...rawInput.unlockedDistricts] : [],
    photoPackages:
      Array.isArray(rawInput.photoPackages) && rawInput.photoPackages.length > 0
        ? [...rawInput.photoPackages]
        : [...defaults.photoPackages],
    portfolioShots: Array.isArray(rawInput.portfolioShots) ? [...rawInput.portfolioShots] : [],
    travelEntries: Array.isArray(rawInput.travelEntries) ? [...rawInput.travelEntries] : [],
    customCampaigns: Array.isArray(rawInput.customCampaigns) ? [...rawInput.customCampaigns] : [],
    experiences: Array.isArray(rawInput.experiences) ? [...rawInput.experiences] : [],
    timeCapsules: Array.isArray(rawInput.timeCapsules) ? [...rawInput.timeCapsules] : [],
    activityEvents: Array.isArray(rawInput.activityEvents) ? [...rawInput.activityEvents] : [],
    lastUpdatedAt: fallbackIso,
  };

  let cur = fromVersion;

  // --- v1 → v2: Active City Builder & Seasons ---
  if (cur < 2) {
    working = {
      ...working,
      profile: {
        ...working.profile,
        seasonMode: working.profile.seasonMode || 'auto',
        previewAllDistricts: Boolean(working.profile.previewAllDistricts),
      },
      placedConstructions: working.placedConstructions || {},
      unlockedDistricts: working.unlockedDistricts || [],
      photoPackages:
        working.photoPackages.length > 0 ? working.photoPackages : [...defaults.photoPackages],
      portfolioShots: working.portfolioShots || [],
    };
    cur = 2;
  }

  // --- v2 → v3: Life Archive (Travel) + Goodreads Book Details + Campaigns ---
  if (cur < 3) {
    working = {
      ...working,
      books: working.books.map((b) => ({
        ...b,
        chapterNotes: Array.isArray(b.chapterNotes) ? b.chapterNotes : [],
        quotes: Array.isArray(b.quotes) ? b.quotes : [],
      })),
      travelEntries: working.travelEntries || [],
      customCampaigns: working.customCampaigns || [],
    };
    cur = 3;
  }

  // --- v3 → v4: Per-row `updatedAt` timestamps + explicit `schemaVersion: 4` ---
  if (cur < 4) {
    const stampedLogs: Record<string, DailyLog> = {};
    for (const [dateKey, log] of Object.entries(working.dailyLogs)) {
      stampedLogs[dateKey] = {
        ...log,
        date: log.date || dateKey,
        planMode: log.planMode === 'B' ? 'B' : 'A',
        habits: log.habits || {},
        waterMl: typeof log.waterMl === 'number' ? log.waterMl : 0,
        gregerItems: Array.isArray(log.gregerItems) ? log.gregerItems : [],
        mealsCompleted: Array.isArray(log.mealsCompleted) ? log.mealsCompleted : [],
        updatedAt: log.updatedAt || fallbackIso,
      };
    }

    const stampedConstructions: Record<string, PlacedConstruction> = {};
    for (const [slotId, c] of Object.entries(working.placedConstructions)) {
      stampedConstructions[slotId] = stamp<PlacedConstruction>(c, fallbackIso);
    }

    working = {
      ...working,
      version: CURRENT_SCHEMA_VERSION,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      profile: {
        ...working.profile,
        updatedAt: working.profile.updatedAt || fallbackIso,
      },
      dailyLogs: stampedLogs,
      workouts: working.workouts.map((w) => stamp<WorkoutEntry>(w, fallbackIso)),
      books: working.books.map((b) =>
        stamp<BookItem>(
          {
            ...b,
            chapterNotes: Array.isArray(b.chapterNotes) ? b.chapterNotes : [],
            quotes: Array.isArray(b.quotes) ? b.quotes : [],
          },
          fallbackIso
        )
      ),
      readingSessions: working.readingSessions.map((r) => stamp<ReadingSession>(r, fallbackIso)),
      facultyCourses: working.facultyCourses.map((f) => stamp<FacultyCourse>(f, fallbackIso)),
      deepWorkSessions: working.deepWorkSessions.map((d) => stamp<DeepWorkSession>(d, fallbackIso)),
      outreachContacts: working.outreachContacts.map((o) => stamp<OutreachContact>(o, fallbackIso)),
      financialEntries: working.financialEntries.map((f) => stamp<FinancialEntry>(f, fallbackIso)),
      measurements: working.measurements.map((m) => stamp<BodyMeasurement>(m, fallbackIso)),
      memories: working.memories.map((m) => stamp<ChronicleMemory>(m, fallbackIso)),
      placedConstructions: stampedConstructions,
      unlockedDistricts: working.unlockedDistricts.map((u) =>
        stamp<UnlockedDistrictRecord>(u, fallbackIso)
      ),
      photoPackages: working.photoPackages.map((p) => stamp<PhotoPackageItem>(p, fallbackIso)),
      portfolioShots: working.portfolioShots.map((s) => stamp<PortfolioShot>(s, fallbackIso)),
      travelEntries: working.travelEntries.map((t) => stamp<TravelLogEntry>(t, fallbackIso)),
      customCampaigns: working.customCampaigns.map((c) => stamp<CustomCampaign>(c, fallbackIso)),
    };
    cur = 4;
  }

  // --- v4 → v5: Cultural Experiences (Taverna), Wax-Sealed Time Capsules & Chronicle Postscripts ---
  if (cur < 5) {
    working = {
      ...working,
      profile: {
        ...working.profile,
        chroniclePostscripts: { ...(working.profile.chroniclePostscripts || {}) },
      },
      experiences: (working.experiences || []).map((e) => stamp<CulturalExperience>(e, fallbackIso)),
      timeCapsules: (working.timeCapsules || []).map((tc) => stamp<TimeCapsuleLetter>(tc, fallbackIso)),
    };
    cur = 5;
  }

  // --- v5 → v6: Editable 1-Year Fitness Plan, Meal Swaps & Target Wake Time ---
  if (cur < 6) {
    working = {
      ...working,
      profile: {
        ...working.profile,
        customMealOverrides: { ...(working.profile.customMealOverrides || {}) },
        targetWakeTime: working.profile.targetWakeTime || '06:30',
      },
    };
    cur = 6;
  }

  // --- v6 → v7: Quantified-Self Telemetry & Append-Only Activity Event Stream ---
  if (cur < 7) {
    working = {
      ...working,
      activityEvents: (working.activityEvents || []).map((ev) => stamp<ActivityEvent>(ev, fallbackIso)),
    };
    cur = 7;
  }

  // --- v7 → v8: Smart Continuity Reminders & Daily Notification Rules ---
  if (cur < 8) {
    working = {
      ...working,
      profile: {
        ...working.profile,
        reminderSettings: working.profile.reminderSettings ?? defaults.profile.reminderSettings,
      },
    };
    cur = 8;
  }

  // --- v8 → v9: 260-Session 2027 Workout Program Queue & Equipment Weights ---
  if (cur < 9) {
    const existingProg = working.profile.workoutProgramState;
    working = {
      ...working,
      profile: {
        ...working.profile,
        workoutProgramState: {
          currentSessionNumber:
            typeof existingProg?.currentSessionNumber === 'number' && existingProg.currentSessionNumber >= 1
              ? Math.min(260, Math.round(existingProg.currentSessionNumber))
              : 1,
          completedSessionNumbers: Array.isArray(existingProg?.completedSessionNumbers)
            ? existingProg.completedSessionNumbers
            : [],
          restDaysLogged: Array.isArray(existingProg?.restDaysLogged) ? existingProg.restDaysLogged : [],
          dumbbellHandleKg:
            typeof existingProg?.dumbbellHandleKg === 'number' && existingProg.dumbbellHandleKg >= 0
              ? existingProg.dumbbellHandleKg
              : 1.5,
          ezBarKg:
            typeof existingProg?.ezBarKg === 'number' && existingProg.ezBarKg >= 0 ? existingProg.ezBarKg : 5.5,
        },
      },
    };
    cur = 9;
  }

  // --- v9 → v10: 4-Phase Patella Stabilization & Return-to-Tennis Protocol ---
  if (cur < 10) {
    const tk = working.profile.tennisKneeState;
    working = {
      ...working,
      profile: {
        ...working.profile,
        tennisKneeState: {
          currentPhase:
            tk?.currentPhase === 1 || tk?.currentPhase === 2 || tk?.currentPhase === 3 || tk?.currentPhase === 4
              ? tk.currentPhase
              : 1,
          completedDrillsCount:
            typeof tk?.completedDrillsCount === 'number' && tk.completedDrillsCount >= 0
              ? Math.round(tk.completedDrillsCount)
              : 0,
          recentStabilityLog: Array.isArray(tk?.recentStabilityLog) ? tk.recentStabilityLog : [],
          greenLightTests: {
            lateral_step_down: Boolean(tk?.greenLightTests?.lateral_step_down),
            single_leg_wall_sit: Boolean(tk?.greenLightTests?.single_leg_wall_sit),
            single_leg_hop_stick: Boolean(tk?.greenLightTests?.single_leg_hop_stick),
            lateral_skater_stick: Boolean(tk?.greenLightTests?.lateral_skater_stick),
          },
          onCourtStage: {
            s19_20_mini: Boolean(tk?.onCourtStage?.s19_20_mini),
            s21_22_rally: Boolean(tk?.onCourtStage?.s21_22_rally),
            s23_24_match: Boolean(tk?.onCourtStage?.s23_24_match),
          },
        },
      },
    };
    cur = 10;
  }

  // Always guarantee schemaVersion & version match CURRENT_SCHEMA_VERSION
  working.schemaVersion = CURRENT_SCHEMA_VERSION;
  working.version = CURRENT_SCHEMA_VERSION;

  return {
    state: working,
    migratedFrom: fromVersion,
    changed: fromVersion < CURRENT_SCHEMA_VERSION,
  };
}

/**
 * Extracts any legacy inline Base64 (`data:image/...`) strings found in memories,
 * bi-weekly body measurements, or Atelier Foto portfolio shots into the dedicated
 * binary IndexedDB `photos` Blob store, leaving only lightweight `photoPath` strings in JSON state.
 */
export async function extractLegacyBase64Photos(
  state: CronicaState
): Promise<{ state: CronicaState; extractedCount: number }> {
  // Guard for non-browser environments (e.g. Node unit tests without IndexedDB)
  if (typeof indexedDB === 'undefined') {
    return { state, extractedCount: 0 };
  }

  let extractedCount = 0;

  const memories: ChronicleMemory[] = [];
  for (const m of state.memories) {
    if (m.photoDataUrl && m.photoDataUrl.startsWith('data:image/')) {
      try {
        const photoPath = m.photoPath || `memories/${m.id}.jpg`;
        const blob = dataUrlToBlob(m.photoDataUrl);
        await putPhotoRecord(photoPath, blob, false);
        memories.push({
          ...m,
          photoPath,
          photoDataUrl: undefined,
          updatedAt: new Date().toISOString(),
        });
        extractedCount++;
        continue;
      } catch {
        // Keep legacy dataUrl intact if browser conversion fails
      }
    }
    memories.push(m);
  }

  const measurements: BodyMeasurement[] = [];
  for (const m of state.measurements) {
    let next = m;
    let touched = false;
    if (m.photoFrontDataUrl && m.photoFrontDataUrl.startsWith('data:image/')) {
      try {
        const photoFrontPath = m.photoFrontPath || `measurements/${m.id}-front.jpg`;
        const blob = dataUrlToBlob(m.photoFrontDataUrl);
        await putPhotoRecord(photoFrontPath, blob, false);
        next = { ...next, photoFrontPath, photoFrontDataUrl: undefined };
        touched = true;
        extractedCount++;
      } catch {
        // keep intact
      }
    }
    if (m.photoSideDataUrl && m.photoSideDataUrl.startsWith('data:image/')) {
      try {
        const photoSidePath = m.photoSidePath || `measurements/${m.id}-side.jpg`;
        const blob = dataUrlToBlob(m.photoSideDataUrl);
        await putPhotoRecord(photoSidePath, blob, false);
        next = { ...next, photoSidePath, photoSideDataUrl: undefined };
        touched = true;
        extractedCount++;
      } catch {
        // keep intact
      }
    }
    if (touched) {
      next = { ...next, updatedAt: new Date().toISOString() };
    }
    measurements.push(next);
  }

  const portfolioShots: PortfolioShot[] = [];
  for (const s of state.portfolioShots) {
    if (s.photoDataUrl && s.photoDataUrl.startsWith('data:image/')) {
      try {
        const photoPath = s.photoPath || `portfolio/${s.id}.jpg`;
        const blob = dataUrlToBlob(s.photoDataUrl);
        await putPhotoRecord(photoPath, blob, false);
        portfolioShots.push({
          ...s,
          photoPath,
          photoDataUrl: undefined,
          updatedAt: new Date().toISOString(),
        });
        extractedCount++;
        continue;
      } catch {
        // keep intact
      }
    }
    portfolioShots.push(s);
  }

  const experiences: CulturalExperience[] = [];
  for (const exp of state.experiences || []) {
    if (exp.photoDataUrl && exp.photoDataUrl.startsWith('data:image/')) {
      try {
        const photoPath = exp.photoPath || `experiences/${exp.id}.jpg`;
        const blob = dataUrlToBlob(exp.photoDataUrl);
        await putPhotoRecord(photoPath, blob, false);
        experiences.push({
          ...exp,
          photoPath,
          photoDataUrl: undefined,
          updatedAt: new Date().toISOString(),
        });
        extractedCount++;
        continue;
      } catch {
        // keep intact
      }
    }
    experiences.push(exp);
  }

  if (extractedCount === 0) {
    return { state, extractedCount: 0 };
  }

  return {
    state: {
      ...state,
      memories,
      measurements,
      portfolioShots,
      experiences,
      lastUpdatedAt: new Date().toISOString(),
    },
    extractedCount,
  };
}

/**
 * Complete async migration entrypoint invoked on boot and on JSON backup import.
 */
export async function migrateCronicaState(
  rawInput: Partial<CronicaState>,
  defaults: CronicaState
): Promise<MigrationResult> {
  const { state: upgraded, migratedFrom, changed } = runSyncSchemaUpgrades(rawInput, defaults);
  const { state: cleaned, extractedCount } = await extractLegacyBase64Photos(upgraded);

  const anyChange = changed || extractedCount > 0;
  if (!anyChange) {
    return {
      state: cleaned,
      migratedFrom,
      extractedPhotos: 0,
      changed: false,
    };
  }

  const record: SchemaMigrationRecord = {
    from: migratedFrom,
    to: CURRENT_SCHEMA_VERSION,
    at: new Date().toISOString(),
    extractedPhotos: extractedCount > 0 ? extractedCount : undefined,
    note:
      extractedCount > 0
        ? `Upgrade automat v${migratedFrom} → v${CURRENT_SCHEMA_VERSION} + ${extractedCount} poze extrase în IndexedDB Blob.`
        : `Upgrade automat de schemă v${migratedFrom} → v${CURRENT_SCHEMA_VERSION} fără pierderi de date.`,
  };

  return {
    state: {
      ...cleaned,
      migrationHistory: [...(cleaned.migrationHistory || []).slice(-9), record],
    },
    migratedFrom,
    extractedPhotos: extractedCount,
    changed: true,
  };
}
