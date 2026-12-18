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
  HabitId,
  OutreachContact,
  PhotoPackageItem,
  PlacedConstruction,
  PortfolioShot,
  ReadingSession,
  TimeCapsuleLetter,
  TravelLogEntry,
  UnlockedDistrictRecord,
  UserProfile,
  WorkoutEntry,
} from '../types/cronica';
import {
  idbDelete,
  idbGet,
  idbGetAll,
  idbPut,
  STORE_OUTBOX,
  STORE_SYNC_META,
} from './idb';
import { CURRENT_SCHEMA_VERSION } from './migrations';
import { syncPendingPhotosToCloud } from './photoStore';
import { getSupabaseClient } from './supabaseClient';

export type SyncTableName =
  | 'cronica_profiles'
  | 'daily_logs'
  | 'workouts'
  | 'books'
  | 'reading_sessions'
  | 'faculty_courses'
  | 'deep_work_sessions'
  | 'outreach_contacts'
  | 'financial_entries'
  | 'body_measurements'
  | 'chronicle_memories'
  | 'travel_entries'
  | 'placed_constructions'
  | 'unlocked_districts'
  | 'photo_packages'
  | 'portfolio_shots'
  | 'custom_campaigns'
  | 'cultural_experiences'
  | 'time_capsules'
  | 'activity_events';

export const ALL_SYNC_TABLES: SyncTableName[] = [
  'cronica_profiles',
  'daily_logs',
  'workouts',
  'books',
  'reading_sessions',
  'faculty_courses',
  'deep_work_sessions',
  'outreach_contacts',
  'financial_entries',
  'body_measurements',
  'chronicle_memories',
  'travel_entries',
  'placed_constructions',
  'unlocked_districts',
  'photo_packages',
  'portfolio_shots',
  'custom_campaigns',
  'cultural_experiences',
  'time_capsules',
  'activity_events',
];

export interface OutboxItem {
  /** Coalescing key: `${table}:${recordKey}` so repeated edits overwrite prior queued payload */
  dedupeKey: string;
  table: SyncTableName;
  recordKey: string;
  op: 'upsert' | 'delete';
  /** Domain entity snapshot (camelCase) for upsert, or minimal key info for delete */
  entity: unknown;
  updatedAt: string;
  retries: number;
  lastError?: string;
}

export interface OutboxStats {
  pendingCount: number;
  lastSyncAt: string | null;
  lastPullCursor: string | null;
  lastError: string | null;
}

export interface RowSyncResult {
  mergedState: CronicaState;
  pushedCount: number;
  pulledCount: number;
  photosUploaded: number;
  pendingCount: number;
  error?: string;
}

interface SyncMetaRecord {
  lastPullCursor?: string | null;
  lastSyncAt?: string | null;
  lastError?: string | null;
  seededUserIds?: string[];
}

const META_KEY = 'row_sync_meta_v4';

// =============================================================================
// 1. CONFLICT-FREE FIELD-LEVEL MERGE HELPERS (Phone + Open Laptop Safe!)
// =============================================================================

function mergeBoolMap(
  local: Record<string, boolean>,
  remote: Record<string, boolean>,
  remoteIsNewer: boolean
): Record<string, boolean> {
  const keys = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);
  const out: Record<string, boolean> = {};
  for (const k of keys) {
    const lv = local?.[k];
    const rv = remote?.[k];
    if (lv === undefined && rv !== undefined) out[k] = rv;
    else if (rv === undefined && lv !== undefined) out[k] = lv;
    else if (lv !== undefined && rv !== undefined) out[k] = remoteIsNewer ? rv : lv;
  }
  return out;
}

/**
 * Merges two DailyLog snapshots for the SAME calendar day from two devices
 * (e.g. phone morning check-in + stale laptop afternoon check-in) WITHOUT overwriting!
 */
export function mergeDailyLogs(local: DailyLog, remote: DailyLog): DailyLog {
  if (local.updatedAt === remote.updatedAt) return local;
  const remoteIsNewer = (remote.updatedAt || '') > (local.updatedAt || '');

  const habitKeys = new Set([
    ...Object.keys(local.habits || {}),
    ...Object.keys(remote.habits || {}),
  ]) as Set<HabitId>;
  const mergedHabits: Partial<Record<HabitId, boolean>> = {};
  for (const k of habitKeys) {
    const lv = local.habits?.[k];
    const rv = remote.habits?.[k];
    if (lv === undefined && rv !== undefined) mergedHabits[k] = rv;
    else if (rv === undefined && lv !== undefined) mergedHabits[k] = lv;
    else if (lv !== undefined && rv !== undefined) mergedHabits[k] = remoteIsNewer ? rv : lv;
  }

  // Water: preserve non-zero & higher cumulative daily total across devices
  const waterMl = Math.max(local.waterMl || 0, remote.waterMl || 0);

  // Union Greger Daily Dozen items & completed meals
  const gregerItems = Array.from(new Set([...(local.gregerItems || []), ...(remote.gregerItems || [])]));
  const mealsCompleted = Array.from(
    new Set([...(local.mealsCompleted || []), ...(remote.mealsCompleted || [])])
  );

  const pick = <T,>(lVal: T | undefined, rVal: T | undefined): T | undefined => {
    const lEmpty = lVal === undefined || lVal === null || lVal === '';
    const rEmpty = rVal === undefined || rVal === null || rVal === '';
    if (lEmpty && !rEmpty) return rVal;
    if (!lEmpty && rEmpty) return lVal;
    return remoteIsNewer ? rVal : lVal;
  };

  return {
    date: local.date || remote.date,
    planMode: remoteIsNewer ? remote.planMode : local.planMode,
    habits: mergedHabits,
    waterMl,
    gregerItems,
    mealsCompleted,
    sleepBedtime: pick(local.sleepBedtime, remote.sleepBedtime),
    sleepWaketime: pick(local.sleepWaketime, remote.sleepWaketime),
    sleepHours: pick(local.sleepHours, remote.sleepHours),
    sleepQuality: pick(local.sleepQuality, remote.sleepQuality),
    energyScore: pick(local.energyScore, remote.energyScore),
    socialMediaFreeHours: pick(local.socialMediaFreeHours, remote.socialMediaFreeHours),
    stepsKm: Math.max(local.stepsKm || 0, remote.stepsKm || 0) || undefined,
    moodScore: pick(local.moodScore, remote.moodScore),
    stressScore: pick(local.stressScore, remote.stressScore),
    backPainScore: pick(local.backPainScore, remote.backPainScore),
    kneeComfortScore: pick(local.kneeComfortScore, remote.kneeComfortScore),
    digestionScore: pick(local.digestionScore, remote.digestionScore),
    screenTimeMin: pick(local.screenTimeMin, remote.screenTimeMin),
    stepsCount: Math.max(local.stepsCount || 0, remote.stepsCount || 0) || undefined,
    sunlightMin: Math.max(local.sunlightMin || 0, remote.sunlightMin || 0) || undefined,
    caloriesEst: pick(local.caloriesEst, remote.caloriesEst),
    proteinGrams: pick(local.proteinGrams, remote.proteinGrams),
    carbsGrams: pick(local.carbsGrams, remote.carbsGrams),
    fatGrams: pick(local.fatGrams, remote.fatGrams),
    saturatedFatGrams: pick(local.saturatedFatGrams, remote.saturatedFatGrams),
    fiberGrams: pick(local.fiberGrams, remote.fiberGrams),
    mealsNutritionLog:
      local.mealsNutritionLog || remote.mealsNutritionLog
        ? { ...(remote.mealsNutritionLog || {}), ...(local.mealsNutritionLog || {}) }
        : undefined,
    caffeineCups: pick(local.caffeineCups, remote.caffeineCups),
    locationTag: pick(local.locationTag, remote.locationTag),
    dayTags: Array.from(new Set([...(local.dayTags || []), ...(remote.dayTags || [])])),
    notes: pick(local.notes, remote.notes),
    updatedAt: remoteIsNewer ? remote.updatedAt : local.updatedAt,
  };
}

export function mergeUserProfiles(local: UserProfile, remote: UserProfile): UserProfile {
  const remoteIsNewer = (remote.updatedAt || '') > (local.updatedAt || '');
  const base = remoteIsNewer ? { ...local, ...remote } : { ...remote, ...local };
  return {
    ...base,
    // Keep device-local UI preview overrides intact
    previewTierOverride: local.previewTierOverride,
    previewAllDistricts: local.previewAllDistricts,
    prepChecklist: mergeBoolMap(local.prepChecklist, remote.prepChecklist, remoteIsNewer),
    photoPlanChecklist: mergeBoolMap(local.photoPlanChecklist, remote.photoPlanChecklist, remoteIsNewer),
    shoppingChecked: mergeBoolMap(local.shoppingChecked, remote.shoppingChecked, remoteIsNewer),
    mealPrepChecked: mergeBoolMap(local.mealPrepChecked, remote.mealPrepChecked, remoteIsNewer),
    chroniclePostscripts: {
      ...(remoteIsNewer ? local.chroniclePostscripts : remote.chroniclePostscripts),
      ...(remoteIsNewer ? remote.chroniclePostscripts : local.chroniclePostscripts),
    },
    customMealOverrides: {
      ...(remoteIsNewer ? local.customMealOverrides : remote.customMealOverrides),
      ...(remoteIsNewer ? remote.customMealOverrides : local.customMealOverrides),
    },
    fitnessPlan: remoteIsNewer ? remote.fitnessPlan ?? local.fitnessPlan : local.fitnessPlan ?? remote.fitnessPlan,
    targetWakeTime: remoteIsNewer
      ? remote.targetWakeTime || local.targetWakeTime
      : local.targetWakeTime || remote.targetWakeTime,
    reminderSettings: remoteIsNewer
      ? remote.reminderSettings ?? local.reminderSettings
      : local.reminderSettings ?? remote.reminderSettings,
    workoutProgramState: (() => {
      const lp = local.workoutProgramState;
      const rp = remote.workoutProgramState;
      if (!lp && !rp) return undefined;
      if (!lp) return rp;
      if (!rp) return lp;
      const completed = Array.from(
        new Set([...(lp.completedSessionNumbers || []), ...(rp.completedSessionNumbers || [])])
      ).sort((a, b) => a - b);
      const restDays = Array.from(
        new Set([...(lp.restDaysLogged || []), ...(rp.restDaysLogged || [])])
      ).sort();
      return {
        currentSessionNumber: Math.min(
          260,
          Math.max(lp.currentSessionNumber || 1, rp.currentSessionNumber || 1)
        ),
        completedSessionNumbers: completed,
        restDaysLogged: restDays,
        dumbbellHandleKg: remoteIsNewer ? rp.dumbbellHandleKg : lp.dumbbellHandleKg,
        ezBarKg: remoteIsNewer ? rp.ezBarKg : lp.ezBarKg,
      };
    })(),
    tennisKneeState: (() => {
      const lt = local.tennisKneeState;
      const rt = remote.tennisKneeState;
      if (!lt && !rt) return undefined;
      if (!lt) return rt;
      if (!rt) return lt;
      const newer = remoteIsNewer ? rt : lt;
      const logMap = new Map<string, { date: string; stable: boolean; phase: 1 | 2 | 3 | 4 }>();
      for (const item of [...(lt.recentStabilityLog || []), ...(rt.recentStabilityLog || [])]) {
        logMap.set(`${item.date}:${item.phase}`, item);
      }
      const mergedLog = Array.from(logMap.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-15);
      return {
        currentPhase: newer.currentPhase,
        completedDrillsCount: Math.max(lt.completedDrillsCount || 0, rt.completedDrillsCount || 0),
        recentStabilityLog: mergedLog,
        greenLightTests: {
          lateral_step_down: Boolean(lt.greenLightTests?.lateral_step_down || rt.greenLightTests?.lateral_step_down),
          single_leg_wall_sit: Boolean(lt.greenLightTests?.single_leg_wall_sit || rt.greenLightTests?.single_leg_wall_sit),
          single_leg_hop_stick: Boolean(lt.greenLightTests?.single_leg_hop_stick || rt.greenLightTests?.single_leg_hop_stick),
          lateral_skater_stick: Boolean(lt.greenLightTests?.lateral_skater_stick || rt.greenLightTests?.lateral_skater_stick),
        },
        onCourtStage: {
          s19_20_mini: Boolean(lt.onCourtStage?.s19_20_mini || rt.onCourtStage?.s19_20_mini),
          s21_22_rally: Boolean(lt.onCourtStage?.s21_22_rally || rt.onCourtStage?.s21_22_rally),
          s23_24_match: Boolean(lt.onCourtStage?.s23_24_match || rt.onCourtStage?.s23_24_match),
        },
      };
    })(),
    updatedAt: remoteIsNewer ? remote.updatedAt : local.updatedAt,
  };
}

function mergeArrayById<T extends { id: string; updatedAt?: string }>(
  localList: T[],
  remoteRows: { item: T; updatedAt: string; deletedAt?: string | null }[]
): T[] {
  const map = new Map<string, T>();
  for (const item of localList) {
    map.set(item.id, item);
  }
  for (const row of remoteRows) {
    const existing = map.get(row.item.id);
    const localTs = existing?.updatedAt || '';
    if (row.deletedAt) {
      if (!existing || row.deletedAt >= localTs) {
        map.delete(row.item.id);
      }
      continue;
    }
    if (!existing || row.updatedAt >= localTs) {
      map.set(row.item.id, { ...row.item, updatedAt: row.updatedAt });
    }
  }
  return Array.from(map.values());
}

// =============================================================================
// 2. OUTBOX DIFF ENQUEUEING (IndexedDB `outbox` store)
// =============================================================================

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function diffArray<T extends { id: string; updatedAt?: string }>(
  table: SyncTableName,
  prevArr: T[],
  nextArr: T[],
  nowIso: string
): OutboxItem[] {
  const ops: OutboxItem[] = [];
  const prevMap = new Map(prevArr.map((x) => [x.id, x]));
  const nextMap = new Map(nextArr.map((x) => [x.id, x]));

  for (const [id, nextItem] of nextMap) {
    const prevItem = prevMap.get(id);
    if (!prevItem || !sameJson(prevItem, nextItem)) {
      ops.push({
        dedupeKey: `${table}:${id}`,
        table,
        recordKey: id,
        op: 'upsert',
        entity: { ...nextItem, updatedAt: nextItem.updatedAt || nowIso },
        updatedAt: nextItem.updatedAt || nowIso,
        retries: 0,
      });
    }
  }

  for (const id of prevMap.keys()) {
    if (!nextMap.has(id)) {
      ops.push({
        dedupeKey: `${table}:${id}`,
        table,
        recordKey: id,
        op: 'delete',
        entity: { id },
        updatedAt: nowIso,
        retries: 0,
      });
    }
  }

  return ops;
}

/**
 * Compares `prev` and `next` states and writes ONLY changed/deleted rows
 * into the persistent IndexedDB `outbox` queue. Coalesces rapid edits per row.
 */
export async function enqueueStateDiff(
  prev: CronicaState,
  next: CronicaState
): Promise<number> {
  if (typeof indexedDB === 'undefined') return 0;
  const nowIso = new Date().toISOString();
  const items: OutboxItem[] = [];

  if (!sameJson(prev.profile, next.profile)) {
    items.push({
      dedupeKey: 'cronica_profiles:profile',
      table: 'cronica_profiles',
      recordKey: 'profile',
      op: 'upsert',
      entity: { ...next.profile, updatedAt: next.profile.updatedAt || nowIso },
      updatedAt: next.profile.updatedAt || nowIso,
      retries: 0,
    });
  }

  // Daily logs map (keyed by date)
  const logDates = new Set([...Object.keys(prev.dailyLogs), ...Object.keys(next.dailyLogs)]);
  for (const date of logDates) {
    const p = prev.dailyLogs[date];
    const n = next.dailyLogs[date];
    if (n && (!p || !sameJson(p, n))) {
      items.push({
        dedupeKey: `daily_logs:${date}`,
        table: 'daily_logs',
        recordKey: date,
        op: 'upsert',
        entity: { ...n, updatedAt: n.updatedAt || nowIso },
        updatedAt: n.updatedAt || nowIso,
        retries: 0,
      });
    } else if (p && !n) {
      items.push({
        dedupeKey: `daily_logs:${date}`,
        table: 'daily_logs',
        recordKey: date,
        op: 'delete',
        entity: { date },
        updatedAt: nowIso,
        retries: 0,
      });
    }
  }

  // Placed constructions map (keyed by slotId)
  const slotIds = new Set([
    ...Object.keys(prev.placedConstructions),
    ...Object.keys(next.placedConstructions),
  ]);
  for (const slotId of slotIds) {
    const p = prev.placedConstructions[slotId];
    const n = next.placedConstructions[slotId];
    if (n && (!p || !sameJson(p, n))) {
      items.push({
        dedupeKey: `placed_constructions:${slotId}`,
        table: 'placed_constructions',
        recordKey: slotId,
        op: 'upsert',
        entity: { ...n, updatedAt: n.updatedAt || nowIso },
        updatedAt: n.updatedAt || nowIso,
        retries: 0,
      });
    } else if (p && !n) {
      items.push({
        dedupeKey: `placed_constructions:${slotId}`,
        table: 'placed_constructions',
        recordKey: slotId,
        op: 'delete',
        entity: { slotId },
        updatedAt: nowIso,
        retries: 0,
      });
    }
  }

  // Unlocked districts (keyed by districtId)
  const prevDist = new Map(prev.unlockedDistricts.map((d) => [d.districtId, d]));
  const nextDist = new Map(next.unlockedDistricts.map((d) => [d.districtId, d]));
  for (const [districtId, n] of nextDist) {
    const p = prevDist.get(districtId);
    if (!p || !sameJson(p, n)) {
      items.push({
        dedupeKey: `unlocked_districts:${districtId}`,
        table: 'unlocked_districts',
        recordKey: districtId,
        op: 'upsert',
        entity: { ...n, updatedAt: n.updatedAt || nowIso },
        updatedAt: n.updatedAt || nowIso,
        retries: 0,
      });
    }
  }
  for (const districtId of prevDist.keys()) {
    if (!nextDist.has(districtId)) {
      items.push({
        dedupeKey: `unlocked_districts:${districtId}`,
        table: 'unlocked_districts',
        recordKey: districtId,
        op: 'delete',
        entity: { districtId },
        updatedAt: nowIso,
        retries: 0,
      });
    }
  }

  // Standard ID-keyed domain arrays
  items.push(
    ...diffArray('workouts', prev.workouts, next.workouts, nowIso),
    ...diffArray('books', prev.books, next.books, nowIso),
    ...diffArray('reading_sessions', prev.readingSessions, next.readingSessions, nowIso),
    ...diffArray('faculty_courses', prev.facultyCourses, next.facultyCourses, nowIso),
    ...diffArray('deep_work_sessions', prev.deepWorkSessions, next.deepWorkSessions, nowIso),
    ...diffArray('outreach_contacts', prev.outreachContacts, next.outreachContacts, nowIso),
    ...diffArray('financial_entries', prev.financialEntries, next.financialEntries, nowIso),
    ...diffArray('body_measurements', prev.measurements, next.measurements, nowIso),
    ...diffArray('chronicle_memories', prev.memories, next.memories, nowIso),
    ...diffArray('travel_entries', prev.travelEntries, next.travelEntries, nowIso),
    ...diffArray('photo_packages', prev.photoPackages, next.photoPackages, nowIso),
    ...diffArray('portfolio_shots', prev.portfolioShots, next.portfolioShots, nowIso),
    ...diffArray('custom_campaigns', prev.customCampaigns, next.customCampaigns, nowIso),
    ...diffArray('cultural_experiences', prev.experiences || [], next.experiences || [], nowIso),
    ...diffArray('time_capsules', prev.timeCapsules || [], next.timeCapsules || [], nowIso),
    ...diffArray('activity_events', prev.activityEvents || [], next.activityEvents || [], nowIso)
  );

  for (const item of items) {
    await idbPut(STORE_OUTBOX, item);
  }
  return items.length;
}

/**
 * Queues every existing local row into the outbox once (used when a user signs in
 * to Supabase for the very first time or imports a backup JSON).
 */
export async function enqueueFullStateSnapshot(state: CronicaState): Promise<number> {
  const emptyBaseline: CronicaState = {
    ...state,
    profile: { ...state.profile, displayName: '__EMPTY_DIFF_SEED__' },
    dailyLogs: {},
    workouts: [],
    books: [],
    readingSessions: [],
    facultyCourses: [],
    deepWorkSessions: [],
    outreachContacts: [],
    financialEntries: [],
    measurements: [],
    memories: [],
    placedConstructions: {},
    unlockedDistricts: [],
    photoPackages: [],
    portfolioShots: [],
    travelEntries: [],
    customCampaigns: [],
    experiences: [],
    timeCapsules: [],
    activityEvents: [],
  };
  return enqueueStateDiff(emptyBaseline, state);
}

export async function getOutboxStats(): Promise<OutboxStats> {
  if (typeof indexedDB === 'undefined') {
    return { pendingCount: 0, lastSyncAt: null, lastPullCursor: null, lastError: null };
  }
  try {
    const [pending, meta] = await Promise.all([
      idbGetAll<OutboxItem>(STORE_OUTBOX),
      idbGet<SyncMetaRecord>(STORE_SYNC_META, META_KEY),
    ]);
    return {
      pendingCount: pending.length,
      lastSyncAt: meta?.lastSyncAt || null,
      lastPullCursor: meta?.lastPullCursor || null,
      lastError: meta?.lastError || null,
    };
  } catch {
    return { pendingCount: 0, lastSyncAt: null, lastPullCursor: null, lastError: null };
  }
}

// =============================================================================
// 3. SQL ROW MAPPERS (camelCase TypeScript ↔ snake_case PostgreSQL)
// =============================================================================

function clampInt(val: number | undefined, min: number, max: number): number | null {
  if (val === undefined || val === null || !Number.isFinite(val)) return null;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function getConflictColumns(table: SyncTableName): string {
  switch (table) {
    case 'cronica_profiles':
      return 'user_id';
    case 'daily_logs':
      return 'user_id,log_date';
    case 'placed_constructions':
      return 'user_id,slot_id';
    case 'unlocked_districts':
      return 'user_id,district_id';
    default:
      return 'user_id,id';
  }
}

function getDeleteKeyColumn(table: SyncTableName): string {
  switch (table) {
    case 'daily_logs':
      return 'log_date';
    case 'placed_constructions':
      return 'slot_id';
    case 'unlocked_districts':
      return 'district_id';
    default:
      return 'id';
  }
}

function toSqlRow(table: SyncTableName, userId: string, entity: unknown, updatedAt: string): Record<string, unknown> {
  switch (table) {
    case 'cronica_profiles': {
      const p = entity as UserProfile;
      return {
        user_id: userId,
        schema_version: CURRENT_SCHEMA_VERSION,
        display_name: p.displayName || 'Cronicar',
        city_name: p.cityName || 'Valea Cetății',
        location: p.location || 'Iași, România',
        challenge_start_date: p.challengeStartDate || '2027-01-04',
        house_fund_goal_ron: p.houseFundGoalRon ?? 50000,
        starting_weight_kg: p.startingWeightKg ?? 80,
        target_weight_kg: p.targetWeightKg ?? 73,
        height_cm: Math.round(p.heightCm ?? 179),
        atmosphere_mode: p.atmosphereMode || 'auto',
        season_mode: p.seasonMode || 'auto',
        prep_checklist: p.prepChecklist || {},
        photo_plan_checklist: p.photoPlanChecklist || {},
        shopping_checked: p.shoppingChecked || {},
        meal_prep_checked: p.mealPrepChecked || {},
        chronicle_postscripts: p.chroniclePostscripts || {},
        fitness_plan: p.fitnessPlan ?? null,
        custom_meal_overrides: p.customMealOverrides || {},
        target_wake_time: p.targetWakeTime || '06:30',
        reminder_settings: p.reminderSettings ?? null,
        workout_program_state: p.workoutProgramState ?? null,
        tennis_knee_state: p.tennisKneeState ?? null,
        updated_at: updatedAt,
      };
    }
    case 'daily_logs': {
      const d = entity as DailyLog;
      return {
        user_id: userId,
        log_date: d.date,
        plan_mode: d.planMode === 'B' ? 'B' : 'A',
        habits: d.habits || {},
        water_ml: clampInt(d.waterMl ?? 0, 0, 10000) ?? 0,
        greger_items: d.gregerItems || [],
        meals_completed: d.mealsCompleted || [],
        sleep_bedtime: d.sleepBedtime ?? null,
        sleep_waketime: d.sleepWaketime ?? null,
        sleep_hours: d.sleepHours ?? null,
        sleep_quality: clampInt(d.sleepQuality, 1, 5),
        energy_score: clampInt(d.energyScore, 1, 10),
        social_media_free_hours: d.socialMediaFreeHours ?? 0,
        steps_km: d.stepsKm ?? 0,
        mood_score: clampInt(d.moodScore, 1, 10),
        stress_score: clampInt(d.stressScore, 1, 10),
        back_pain_score: clampInt(d.backPainScore, 0, 10),
        knee_comfort_score: clampInt(d.kneeComfortScore, 1, 10),
        digestion_score: clampInt(d.digestionScore, 1, 10),
        screen_time_min: clampInt(d.screenTimeMin, 0, 1440),
        steps_count: clampInt(d.stepsCount, 0, 100000),
        sunlight_min: clampInt(d.sunlightMin, 0, 720),
        calories_est: clampInt(d.caloriesEst, 0, 10000),
        protein_grams: clampInt(d.proteinGrams, 0, 500),
        saturated_fat_grams: d.saturatedFatGrams ?? null,
        caffeine_cups: clampInt(d.caffeineCups, 0, 20),
        location_tag: d.locationTag ?? '',
        day_tags: d.dayTags || [],
        notes: d.notes ?? '',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'workouts': {
      const w = entity as WorkoutEntry;
      return {
        id: w.id,
        user_id: userId,
        workout_date: w.date,
        template_id: w.templateId,
        title: w.title,
        duration_min: Math.max(1, Math.round(w.durationMin || 45)),
        total_volume_kg: w.totalVolumeKg || 0,
        treadmill_km: w.treadmillKm ?? 0,
        treadmill_incline: w.treadmillIncline ?? 0,
        knee_pain_free: w.kneePainFree ?? true,
        exercises: w.exercises || [],
        pr_broken_names: w.prBrokenNames || [],
        session_number: clampInt(w.sessionNumber, 1, 260),
        session_type: w.sessionType ?? null,
        cycle_number: clampInt(w.cycleNumber, 1, 52),
        phase_number: clampInt(w.phaseNumber, 1, 4),
        is_deload: Boolean(w.isDeload),
        warmup_done: Boolean(w.warmupDone),
        cooldown_done: Boolean(w.cooldownDone),
        notes: w.notes ?? '',
        created_at: w.createdAt || updatedAt,
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'books': {
      const b = entity as BookItem;
      return {
        id: b.id,
        user_id: userId,
        title: b.title,
        author: b.author || '',
        category: b.category || 'Dezvoltare',
        total_pages: Math.max(1, Math.round(b.totalPages || 1)),
        current_page: Math.max(0, Math.round(b.currentPage || 0)),
        status: b.status || 'reading',
        cover_color: b.coverColor || '#4A6678',
        started_at: b.startedAt || null,
        finished_at: b.finishedAt || null,
        rating: clampInt(b.rating, 1, 5),
        notes: b.notes ?? '',
        chapter_notes: b.chapterNotes || [],
        quotes: b.quotes || [],
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'reading_sessions': {
      const r = entity as ReadingSession;
      return {
        id: r.id,
        user_id: userId,
        book_id: r.bookId,
        book_title: r.bookTitle || '',
        session_date: r.date,
        pages_read: Math.max(1, Math.round(r.pagesRead || 1)),
        duration_min: Math.max(1, Math.round(r.durationMin || 15)),
        note: r.note ?? '',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'faculty_courses': {
      const f = entity as FacultyCourse;
      return {
        id: f.id,
        user_id: userId,
        name: f.name,
        day_of_week: clampInt(f.dayOfWeek, 1, 7) ?? 1,
        time_slot: f.timeSlot || '',
        course_type: f.type || 'laborator',
        mandatory: f.mandatory ?? true,
        completed_sessions: Math.max(0, Math.round(f.completedSessions || 0)),
        notes: f.notes ?? '',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'deep_work_sessions': {
      const d = entity as DeepWorkSession;
      return {
        id: d.id,
        user_id: userId,
        session_date: d.date,
        category: d.category || 'fotografie',
        duration_min: Math.max(1, Math.round(d.durationMin || 25)),
        goal: d.goal || '',
        completed: d.completed ?? true,
        created_at: d.createdAt || updatedAt,
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'outreach_contacts': {
      const o = entity as OutreachContact;
      return {
        id: o.id,
        user_id: userId,
        name: o.name,
        contact_type: o.contactType || 'fotografie',
        location: o.location || 'Iași',
        status: o.status || 'contactat',
        estimated_value_ron: o.estimatedValueRon ?? 0,
        contacted_at: o.contactedAt || null,
        notes: o.notes ?? '',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'financial_entries': {
      const f = entity as FinancialEntry;
      return {
        id: f.id,
        user_id: userId,
        entry_date: f.date,
        entry_type: f.type,
        amount_ron: f.amountRon ?? 0,
        description: f.description || '',
        invoice_ref: f.invoiceRef ?? null,
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'body_measurements': {
      const m = entity as BodyMeasurement;
      return {
        id: m.id,
        user_id: userId,
        measured_date: m.date,
        weight_kg: m.weightKg ?? null,
        waist_cm: m.waistCm ?? null,
        ldl_cholesterol: m.ldlCholesterol ?? null,
        total_cholesterol: m.totalCholesterol ?? null,
        hdl_cholesterol: m.hdlCholesterol ?? null,
        triglycerides: m.triglycerides ?? null,
        energy_avg: m.energyAvg ?? null,
        body_fat_pct: m.bodyFatPct ?? null,
        chest_cm: m.chestCm ?? null,
        arm_cm: m.armCm ?? null,
        thigh_cm: m.thighCm ?? null,
        resting_hr: clampInt(m.restingHr, 30, 220),
        blood_pressure_sys: clampInt(m.bloodPressureSys, 70, 250),
        blood_pressure_dia: clampInt(m.bloodPressureDia, 40, 160),
        glucose_mg_dl: m.glucoseMgDl ?? null,
        photo_front_path: m.photoFrontPath ?? null,
        photo_side_path: m.photoSidePath ?? null,
        notes: m.notes ?? '',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'chronicle_memories': {
      const m = entity as ChronicleMemory;
      return {
        id: m.id,
        user_id: userId,
        memory_date: m.date,
        title: m.title,
        location: m.location || 'Iași',
        category: m.category || 'amintire',
        body: m.body || '',
        photo_path: m.photoPath ?? null,
        km_traveled: m.kmTraveled ?? 0,
        auto_generated: Boolean(m.autoGenerated),
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'travel_entries': {
      const t = entity as TravelLogEntry;
      return {
        id: t.id,
        user_id: userId,
        travel_date: t.date,
        mode: t.mode || 'visit',
        distance_km: t.distanceKm ?? 0,
        duration_min: t.durationMin ?? null,
        place_name: t.placeName || '',
        city: t.city ?? null,
        country: t.country ?? null,
        lat: t.lat ?? null,
        lng: t.lng ?? null,
        path_points: t.pathPoints ?? null,
        source: t.source || 'manual',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'placed_constructions': {
      const c = entity as PlacedConstruction;
      return {
        slot_id: c.slotId,
        user_id: userId,
        item_id: c.itemId,
        level: clampInt(c.level ?? 1, 1, 3) ?? 1,
        built_at_date: c.builtAtDate,
        cost_paid: c.costPaid || { wood: 0, stone: 0, gold: 0, scrolls: 0 },
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'unlocked_districts': {
      const u = entity as UnlockedDistrictRecord;
      return {
        district_id: u.districtId,
        user_id: userId,
        unlocked_at_date: u.unlockedAtDate,
        cost_paid: u.costPaid || { wood: 0, stone: 0, gold: 0, scrolls: 0 },
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'photo_packages': {
      const p = entity as PhotoPackageItem;
      return {
        id: p.id,
        user_id: userId,
        name: p.name,
        price_ron: p.priceRon ?? 0,
        deliverables: p.deliverables || '',
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'portfolio_shots': {
      const s = entity as PortfolioShot;
      return {
        id: s.id,
        user_id: userId,
        title: s.title,
        category: s.category || 'Evenimente',
        photo_path: s.photoPath || '',
        shot_date: s.date,
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'custom_campaigns': {
      const c = entity as CustomCampaign;
      return {
        id: c.id,
        user_id: userId,
        title: c.title,
        horizon_days: Math.max(7, Math.round(c.horizonDays || 60)),
        domain: c.domain || 'guild',
        created_date: c.createdAt,
        milestones: c.milestones || [],
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'cultural_experiences': {
      const e = entity as CulturalExperience;
      return {
        id: e.id,
        user_id: userId,
        experience_date: e.date,
        category: e.category || 'iesire',
        title: e.title,
        rating: clampInt(e.rating, 1, 5) ?? 4,
        with_whom: e.withWhom || '',
        location: e.location || '',
        notes: e.notes || '',
        photo_path: e.photoPath ?? null,
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'time_capsules': {
      const tc = entity as TimeCapsuleLetter;
      return {
        id: tc.id,
        user_id: userId,
        title: tc.title,
        written_at: tc.writtenAt,
        unlock_date: tc.unlockDate,
        body: tc.body || '',
        seal_color: tc.sealColor || 'crimson',
        snapshot: tc.snapshot || {},
        opened_at: tc.openedAt ?? null,
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
    case 'activity_events': {
      const ev = entity as ActivityEvent;
      return {
        id: ev.id,
        user_id: userId,
        occurred_at: ev.occurredAt || updatedAt,
        event_date: ev.date,
        hour_of_day: clampInt(ev.hourOfDay, 0, 23) ?? 12,
        day_of_week: clampInt(ev.dayOfWeek, 1, 7) ?? 1,
        category: ev.category || 'telemetry',
        action: ev.action || 'logged',
        label: ev.label || '',
        value_num: ev.valueNum ?? null,
        unit: ev.unit ?? '',
        xp_delta: Math.round(ev.xpDelta || 0),
        meta: ev.meta || {},
        updated_at: updatedAt,
        deleted_at: null,
      };
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqlRow = Record<string, any>;

export interface RemoteDeltaPayload {
  cronica_profiles?: SqlRow[];
  daily_logs?: SqlRow[];
  workouts?: SqlRow[];
  books?: SqlRow[];
  reading_sessions?: SqlRow[];
  faculty_courses?: SqlRow[];
  deep_work_sessions?: SqlRow[];
  outreach_contacts?: SqlRow[];
  financial_entries?: SqlRow[];
  body_measurements?: SqlRow[];
  chronicle_memories?: SqlRow[];
  travel_entries?: SqlRow[];
  placed_constructions?: SqlRow[];
  unlocked_districts?: SqlRow[];
  photo_packages?: SqlRow[];
  portfolio_shots?: SqlRow[];
  custom_campaigns?: SqlRow[];
  cultural_experiences?: SqlRow[];
  time_capsules?: SqlRow[];
  activity_events?: SqlRow[];
}

/**
 * Pure conflict-free merger: folds normalized remote PostgreSQL delta rows
 * into local CronicaState without overwriting un-synced edits on other rows or habits.
 */
export function mergeRemoteDeltaIntoLocal(
  local: CronicaState,
  delta: RemoteDeltaPayload
): { state: CronicaState; pulledCount: number } {
  let pulledCount = 0;
  let profile = local.profile;

  if (delta.cronica_profiles && delta.cronica_profiles.length > 0) {
    const r = delta.cronica_profiles[0];
    pulledCount++;
    const remoteProfile: UserProfile = {
      displayName: r.display_name || local.profile.displayName,
      cityName: r.city_name || local.profile.cityName,
      location: r.location || local.profile.location,
      challengeStartDate: r.challenge_start_date || local.profile.challengeStartDate,
      houseFundGoalRon: Number(r.house_fund_goal_ron ?? local.profile.houseFundGoalRon),
      startingWeightKg: Number(r.starting_weight_kg ?? local.profile.startingWeightKg),
      targetWeightKg: Number(r.target_weight_kg ?? local.profile.targetWeightKg),
      heightCm: Number(r.height_cm ?? local.profile.heightCm),
      atmosphereMode: r.atmosphere_mode || local.profile.atmosphereMode,
      seasonMode: r.season_mode || local.profile.seasonMode,
      previewTierOverride: local.profile.previewTierOverride,
      previewAllDistricts: local.profile.previewAllDistricts,
      prepChecklist: r.prep_checklist || {},
      photoPlanChecklist: r.photo_plan_checklist || {},
      shoppingChecked: r.shopping_checked || {},
      mealPrepChecked: r.meal_prep_checked || {},
      chroniclePostscripts: r.chronicle_postscripts || {},
      fitnessPlan: r.fitness_plan || undefined,
      customMealOverrides: r.custom_meal_overrides || {},
      targetWakeTime: r.target_wake_time || '06:30',
      reminderSettings: r.reminder_settings || undefined,
      workoutProgramState: r.workout_program_state || undefined,
      tennisKneeState: r.tennis_knee_state || undefined,
      updatedAt: r.updated_at,
    };
    profile = mergeUserProfiles(local.profile, remoteProfile);
  }

  // Daily logs: per-date field-level merge!
  const dailyLogs: Record<string, DailyLog> = { ...local.dailyLogs };
  for (const r of delta.daily_logs || []) {
    pulledCount++;
    const date = String(r.log_date);
    if (r.deleted_at) {
      if (!dailyLogs[date] || r.deleted_at >= (dailyLogs[date].updatedAt || '')) {
        delete dailyLogs[date];
      }
      continue;
    }
    const remoteLog: DailyLog = {
      date,
      planMode: r.plan_mode === 'B' ? 'B' : 'A',
      habits: r.habits || {},
      waterMl: Number(r.water_ml || 0),
      gregerItems: Array.isArray(r.greger_items) ? r.greger_items : [],
      mealsCompleted: Array.isArray(r.meals_completed) ? r.meals_completed : [],
      sleepBedtime: r.sleep_bedtime || undefined,
      sleepWaketime: r.sleep_waketime || undefined,
      sleepHours: r.sleep_hours !== null && r.sleep_hours !== undefined ? Number(r.sleep_hours) : undefined,
      sleepQuality: r.sleep_quality !== null && r.sleep_quality !== undefined ? Number(r.sleep_quality) : undefined,
      energyScore: r.energy_score !== null && r.energy_score !== undefined ? Number(r.energy_score) : undefined,
      socialMediaFreeHours:
        r.social_media_free_hours !== null && r.social_media_free_hours !== undefined
          ? Number(r.social_media_free_hours)
          : undefined,
      stepsKm: r.steps_km !== null && r.steps_km !== undefined ? Number(r.steps_km) : undefined,
      moodScore: r.mood_score !== null && r.mood_score !== undefined ? Number(r.mood_score) : undefined,
      stressScore: r.stress_score !== null && r.stress_score !== undefined ? Number(r.stress_score) : undefined,
      backPainScore: r.back_pain_score !== null && r.back_pain_score !== undefined ? Number(r.back_pain_score) : undefined,
      kneeComfortScore:
        r.knee_comfort_score !== null && r.knee_comfort_score !== undefined ? Number(r.knee_comfort_score) : undefined,
      digestionScore:
        r.digestion_score !== null && r.digestion_score !== undefined ? Number(r.digestion_score) : undefined,
      screenTimeMin:
        r.screen_time_min !== null && r.screen_time_min !== undefined ? Number(r.screen_time_min) : undefined,
      stepsCount: r.steps_count !== null && r.steps_count !== undefined ? Number(r.steps_count) : undefined,
      sunlightMin: r.sunlight_min !== null && r.sunlight_min !== undefined ? Number(r.sunlight_min) : undefined,
      caloriesEst: r.calories_est !== null && r.calories_est !== undefined ? Number(r.calories_est) : undefined,
      proteinGrams: r.protein_grams !== null && r.protein_grams !== undefined ? Number(r.protein_grams) : undefined,
      saturatedFatGrams:
        r.saturated_fat_grams !== null && r.saturated_fat_grams !== undefined ? Number(r.saturated_fat_grams) : undefined,
      caffeineCups: r.caffeine_cups !== null && r.caffeine_cups !== undefined ? Number(r.caffeine_cups) : undefined,
      locationTag: r.location_tag || undefined,
      dayTags: Array.isArray(r.day_tags) ? r.day_tags : undefined,
      notes: r.notes || undefined,
      updatedAt: r.updated_at,
    };
    dailyLogs[date] = dailyLogs[date] ? mergeDailyLogs(dailyLogs[date], remoteLog) : remoteLog;
  }

  // Placed constructions (keyed by slotId)
  const placedConstructions: Record<string, PlacedConstruction> = { ...local.placedConstructions };
  for (const r of delta.placed_constructions || []) {
    pulledCount++;
    const slotId = String(r.slot_id);
    const existing = placedConstructions[slotId];
    if (r.deleted_at) {
      if (!existing || r.deleted_at >= (existing.updatedAt || '')) {
        delete placedConstructions[slotId];
      }
      continue;
    }
    if (!existing || r.updated_at >= (existing.updatedAt || '')) {
      placedConstructions[slotId] = {
        slotId,
        itemId: r.item_id,
        level: (Number(r.level || 1) as 1 | 2 | 3),
        builtAtDate: r.built_at_date,
        costPaid: r.cost_paid || { wood: 0, stone: 0, gold: 0, scrolls: 0 },
        updatedAt: r.updated_at,
      };
    }
  }

  // Unlocked districts (keyed by districtId)
  const distMap = new Map(local.unlockedDistricts.map((d) => [d.districtId, d]));
  for (const r of delta.unlocked_districts || []) {
    pulledCount++;
    const districtId = r.district_id as UnlockedDistrictRecord['districtId'];
    const existing = distMap.get(districtId);
    if (r.deleted_at) {
      if (!existing || r.deleted_at >= (existing.updatedAt || '')) {
        distMap.delete(districtId);
      }
      continue;
    }
    if (!existing || r.updated_at >= (existing.updatedAt || '')) {
      distMap.set(districtId, {
        districtId,
        unlockedAtDate: r.unlocked_at_date,
        costPaid: r.cost_paid || { wood: 0, stone: 0, gold: 0, scrolls: 0 },
        updatedAt: r.updated_at,
      });
    }
  }

  const workouts = mergeArrayById<WorkoutEntry>(
    local.workouts,
    (delta.workouts || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.workout_date,
          templateId: r.template_id,
          title: r.title,
          durationMin: Number(r.duration_min || 45),
          totalVolumeKg: Number(r.total_volume_kg || 0),
          treadmillKm: r.treadmill_km ? Number(r.treadmill_km) : undefined,
          treadmillIncline: r.treadmill_incline ? Number(r.treadmill_incline) : undefined,
          kneePainFree: r.knee_pain_free ?? true,
          exercises: Array.isArray(r.exercises) ? r.exercises : [],
          prBrokenNames: Array.isArray(r.pr_broken_names) && r.pr_broken_names.length > 0 ? r.pr_broken_names : undefined,
          sessionNumber: r.session_number !== null && r.session_number !== undefined ? Number(r.session_number) : undefined,
          sessionType: r.session_type || undefined,
          cycleNumber: r.cycle_number !== null && r.cycle_number !== undefined ? Number(r.cycle_number) : undefined,
          phaseNumber: r.phase_number !== null && r.phase_number !== undefined ? (Number(r.phase_number) as 1 | 2 | 3 | 4) : undefined,
          isDeload: typeof r.is_deload === 'boolean' ? r.is_deload : undefined,
          warmupDone: typeof r.warmup_done === 'boolean' ? r.warmup_done : undefined,
          cooldownDone: typeof r.cooldown_done === 'boolean' ? r.cooldown_done : undefined,
          notes: r.notes || undefined,
          createdAt: r.created_at || r.updated_at,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const books = mergeArrayById<BookItem>(
    local.books,
    (delta.books || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          title: r.title,
          author: r.author || '',
          category: r.category || 'Dezvoltare',
          totalPages: Number(r.total_pages || 300),
          currentPage: Number(r.current_page || 0),
          status: r.status || 'reading',
          coverColor: r.cover_color || '#4A6678',
          startedAt: r.started_at || undefined,
          finishedAt: r.finished_at || undefined,
          rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : undefined,
          notes: r.notes || '',
          chapterNotes: Array.isArray(r.chapter_notes) ? r.chapter_notes : [],
          quotes: Array.isArray(r.quotes) ? r.quotes : [],
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const readingSessions = mergeArrayById<ReadingSession>(
    local.readingSessions,
    (delta.reading_sessions || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          bookId: r.book_id,
          bookTitle: r.book_title || '',
          date: r.session_date,
          pagesRead: Number(r.pages_read || 1),
          durationMin: Number(r.duration_min || 15),
          note: r.note || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const facultyCourses = mergeArrayById<FacultyCourse>(
    local.facultyCourses,
    (delta.faculty_courses || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          name: r.name,
          dayOfWeek: Number(r.day_of_week || 1),
          timeSlot: r.time_slot || '',
          type: r.course_type || 'laborator',
          mandatory: r.mandatory ?? true,
          completedSessions: Number(r.completed_sessions || 0),
          notes: r.notes || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const deepWorkSessions = mergeArrayById<DeepWorkSession>(
    local.deepWorkSessions,
    (delta.deep_work_sessions || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.session_date,
          category: r.category || 'fotografie',
          durationMin: Number(r.duration_min || 25),
          goal: r.goal || '',
          completed: r.completed ?? true,
          createdAt: r.created_at || r.updated_at,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const outreachContacts = mergeArrayById<OutreachContact>(
    local.outreachContacts,
    (delta.outreach_contacts || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          name: r.name,
          contactType: r.contact_type || 'fotografie',
          location: r.location || 'Iași',
          status: r.status || 'contactat',
          estimatedValueRon: Number(r.estimated_value_ron || 0),
          contactedAt: r.contacted_at || undefined,
          notes: r.notes || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const financialEntries = mergeArrayById<FinancialEntry>(
    local.financialEntries,
    (delta.financial_entries || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.entry_date,
          type: r.entry_type,
          amountRon: Number(r.amount_ron || 0),
          description: r.description || '',
          invoiceRef: r.invoice_ref || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const measurements = mergeArrayById<BodyMeasurement>(
    local.measurements,
    (delta.body_measurements || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.measured_date,
          weightKg: r.weight_kg !== null && r.weight_kg !== undefined ? Number(r.weight_kg) : undefined,
          waistCm: r.waist_cm !== null && r.waist_cm !== undefined ? Number(r.waist_cm) : undefined,
          ldlCholesterol:
            r.ldl_cholesterol !== null && r.ldl_cholesterol !== undefined ? Number(r.ldl_cholesterol) : undefined,
          totalCholesterol:
            r.total_cholesterol !== null && r.total_cholesterol !== undefined ? Number(r.total_cholesterol) : undefined,
          hdlCholesterol:
            r.hdl_cholesterol !== null && r.hdl_cholesterol !== undefined ? Number(r.hdl_cholesterol) : undefined,
          triglycerides:
            r.triglycerides !== null && r.triglycerides !== undefined ? Number(r.triglycerides) : undefined,
          energyAvg: r.energy_avg !== null && r.energy_avg !== undefined ? Number(r.energy_avg) : undefined,
          bodyFatPct: r.body_fat_pct !== null && r.body_fat_pct !== undefined ? Number(r.body_fat_pct) : undefined,
          chestCm: r.chest_cm !== null && r.chest_cm !== undefined ? Number(r.chest_cm) : undefined,
          armCm: r.arm_cm !== null && r.arm_cm !== undefined ? Number(r.arm_cm) : undefined,
          thighCm: r.thigh_cm !== null && r.thigh_cm !== undefined ? Number(r.thigh_cm) : undefined,
          restingHr: r.resting_hr !== null && r.resting_hr !== undefined ? Number(r.resting_hr) : undefined,
          bloodPressureSys:
            r.blood_pressure_sys !== null && r.blood_pressure_sys !== undefined
              ? Number(r.blood_pressure_sys)
              : undefined,
          bloodPressureDia:
            r.blood_pressure_dia !== null && r.blood_pressure_dia !== undefined
              ? Number(r.blood_pressure_dia)
              : undefined,
          glucoseMgDl: r.glucose_mg_dl !== null && r.glucose_mg_dl !== undefined ? Number(r.glucose_mg_dl) : undefined,
          photoFrontPath: r.photo_front_path || undefined,
          photoSidePath: r.photo_side_path || undefined,
          notes: r.notes || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const memories = mergeArrayById<ChronicleMemory>(
    local.memories,
    (delta.chronicle_memories || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.memory_date,
          title: r.title,
          location: r.location || 'Iași',
          category: r.category || 'amintire',
          body: r.body || '',
          photoPath: r.photo_path || undefined,
          kmTraveled: r.km_traveled ? Number(r.km_traveled) : undefined,
          autoGenerated: Boolean(r.auto_generated),
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const travelEntries = mergeArrayById<TravelLogEntry>(
    local.travelEntries,
    (delta.travel_entries || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.travel_date,
          mode: r.mode || 'visit',
          distanceKm: Number(r.distance_km || 0),
          durationMin: r.duration_min !== null && r.duration_min !== undefined ? Number(r.duration_min) : undefined,
          placeName: r.place_name || '',
          city: r.city || undefined,
          country: r.country || undefined,
          lat: r.lat !== null && r.lat !== undefined ? Number(r.lat) : undefined,
          lng: r.lng !== null && r.lng !== undefined ? Number(r.lng) : undefined,
          pathPoints: Array.isArray(r.path_points) ? r.path_points : undefined,
          source: r.source || 'manual',
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const photoPackages = mergeArrayById<PhotoPackageItem>(
    local.photoPackages,
    (delta.photo_packages || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          name: r.name,
          priceRon: Number(r.price_ron || 0),
          deliverables: r.deliverables || '',
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const portfolioShots = mergeArrayById<PortfolioShot>(
    local.portfolioShots,
    (delta.portfolio_shots || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          title: r.title,
          category: r.category || 'Evenimente',
          photoPath: r.photo_path || undefined,
          date: r.shot_date,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const customCampaigns = mergeArrayById<CustomCampaign>(
    local.customCampaigns,
    (delta.custom_campaigns || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          title: r.title,
          horizonDays: Number(r.horizon_days || 60),
          domain: r.domain || 'guild',
          createdAt: r.created_date,
          milestones: Array.isArray(r.milestones) ? r.milestones : [],
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const experiences = mergeArrayById<CulturalExperience>(
    local.experiences || [],
    (delta.cultural_experiences || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          date: r.experience_date,
          category: r.category || 'iesire',
          title: r.title,
          rating: Number(r.rating || 4),
          withWhom: r.with_whom || undefined,
          location: r.location || undefined,
          notes: r.notes || undefined,
          photoPath: r.photo_path || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const timeCapsules = mergeArrayById<TimeCapsuleLetter>(
    local.timeCapsules || [],
    (delta.time_capsules || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          title: r.title,
          writtenAt: r.written_at,
          unlockDate: r.unlock_date,
          body: r.body || '',
          sealColor: r.seal_color || 'crimson',
          snapshot: r.snapshot || {
            townHallLevel: 1,
            townHallTitle: 'Coliba din Poiană',
            weightKg: 80,
            streak: 0,
            population: 1,
            totalWorkouts: 0,
            totalPagesRead: 0,
          },
          openedAt: r.opened_at || undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  const activityEvents = mergeArrayById<ActivityEvent>(
    local.activityEvents || [],
    (delta.activity_events || []).map((r) => {
      pulledCount++;
      return {
        updatedAt: r.updated_at,
        deletedAt: r.deleted_at,
        item: {
          id: r.id,
          occurredAt: r.occurred_at || r.updated_at,
          date: r.event_date,
          hourOfDay: Number(r.hour_of_day ?? 12),
          dayOfWeek: Number(r.day_of_week ?? 1),
          category: r.category || 'telemetry',
          action: r.action || 'logged',
          label: r.label || '',
          valueNum: r.value_num !== null && r.value_num !== undefined ? Number(r.value_num) : undefined,
          unit: r.unit || undefined,
          xpDelta: Number(r.xp_delta || 0),
          meta: r.meta && typeof r.meta === 'object' ? r.meta : undefined,
          updatedAt: r.updated_at,
        },
      };
    })
  );

  // Keep chronological newest-first sorting on timeline arrays
  workouts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  readingSessions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  deepWorkSessions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  financialEntries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  measurements.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  memories.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  travelEntries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  experiences.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  timeCapsules.sort((a, b) => (b.writtenAt || '').localeCompare(a.writtenAt || ''));
  activityEvents.sort((a, b) => (b.occurredAt || '').localeCompare(a.occurredAt || ''));

  return {
    pulledCount,
    state: {
      ...local,
      profile,
      dailyLogs,
      workouts,
      books,
      readingSessions,
      facultyCourses,
      deepWorkSessions,
      outreachContacts,
      financialEntries,
      measurements,
      memories,
      placedConstructions,
      unlockedDistricts: Array.from(distMap.values()),
      photoPackages,
      portfolioShots,
      travelEntries,
      customCampaigns,
      experiences,
      timeCapsules,
      activityEvents: activityEvents.slice(0, 5000),
      lastUpdatedAt: new Date().toISOString(),
    },
  };
}

// =============================================================================
// 4. BIDIRECTIONAL SYNC ENGINE (Photos → Outbox Push → Delta Pull → Merge)
// =============================================================================

let activeSyncPromise: Promise<RowSyncResult> | null = null;

export async function syncRowLevelWithSupabase(
  userId: string,
  localState: CronicaState
): Promise<RowSyncResult> {
  if (activeSyncPromise) return activeSyncPromise;
  activeSyncPromise = runSyncInternal(userId, localState).finally(() => {
    activeSyncPromise = null;
  });
  return activeSyncPromise;
}

async function runSyncInternal(
  userId: string,
  localState: CronicaState
): Promise<RowSyncResult> {
  const sb = getSupabaseClient();
  if (!sb) {
    const stats = await getOutboxStats();
    return {
      mergedState: localState,
      pushedCount: 0,
      pulledCount: 0,
      photosUploaded: 0,
      pendingCount: stats.pendingCount,
      error: 'Supabase neconfigurat',
    };
  }

  const meta = (await idbGet<SyncMetaRecord>(STORE_SYNC_META, META_KEY)) || {};

  // First-time cloud onboarding for this user: queue all local rows so nothing stays local-only
  const seededUsers = new Set(meta.seededUserIds || []);
  if (!seededUsers.has(userId)) {
    await enqueueFullStateSnapshot(localState);
    seededUsers.add(userId);
    await idbPut(STORE_SYNC_META, { ...meta, seededUserIds: Array.from(seededUsers) }, META_KEY);
  }

  let photosUploaded = 0;
  let pushedCount = 0;
  let lastErr: string | undefined;

  // Step A: Upload any pending binary photo blobs to Supabase Storage BEFORE pushing rows referencing them
  try {
    photosUploaded = await syncPendingPhotosToCloud(userId);
  } catch {
    // Non-fatal: photos stay queued in IndexedDB with uploadedToCloud=false
  }

  // Step B: Pull incremental delta FIRST so if another device updated the same daily_log,
  // we can merge before flushing or immediately reconcile cleanly!
  const pullStartedAt = new Date().toISOString();
  const delta: RemoteDeltaPayload = {};
  let pullFailed = false;

  await Promise.all(
    ALL_SYNC_TABLES.map(async (table) => {
      let query = sb.from(table).select('*').eq('user_id', userId);
      if (meta.lastPullCursor) {
        query = query.gt('updated_at', meta.lastPullCursor);
      }
      const { data, error } = await query;
      if (error) {
        pullFailed = true;
        lastErr = lastErr || `${table}: ${error.message}`;
        return;
      }
      if (data && data.length > 0) {
        delta[table] = data;
      }
    })
  );

  // Merge remote delta into local state (per-row + field-level daily_log merge!)
  const { state: mergedState, pulledCount } = mergeRemoteDeltaIntoLocal(localState, delta);

  // Step C: Flush persistent Outbox queue row-by-row to normalized tables
  const outboxItems = await idbGetAll<OutboxItem>(STORE_OUTBOX);
  for (const item of outboxItems) {
    try {
      if (item.op === 'upsert') {
        // For daily_logs & profile, push the freshly MERGED record so we never clobber another device!
        let entityToPush = item.entity;
        let pushTs = item.updatedAt;
        if (item.table === 'daily_logs' && mergedState.dailyLogs[item.recordKey]) {
          entityToPush = mergedState.dailyLogs[item.recordKey];
          pushTs = new Date().toISOString();
        } else if (item.table === 'cronica_profiles') {
          entityToPush = mergedState.profile;
          pushTs = new Date().toISOString();
        }

        const row = toSqlRow(item.table, userId, entityToPush, pushTs);
        const { error } = await sb
          .from(item.table)
          .upsert(row, { onConflict: getConflictColumns(item.table) });

        if (error) {
          lastErr = `${item.table}: ${error.message}`;
          await idbPut(STORE_OUTBOX, {
            ...item,
            retries: (item.retries || 0) + 1,
            lastError: error.message,
          });
        } else {
          await idbDelete(STORE_OUTBOX, item.dedupeKey);
          pushedCount++;
        }
      } else if (item.op === 'delete' && item.table !== 'cronica_profiles') {
        // Soft-delete tombstone so other devices learn about the deletion on their next delta pull
        const keyCol = getDeleteKeyColumn(item.table);
        const { error } = await sb
          .from(item.table)
          .update({ deleted_at: item.updatedAt, updated_at: item.updatedAt })
          .eq('user_id', userId)
          .eq(keyCol, item.recordKey);

        if (error) {
          lastErr = `${item.table}: ${error.message}`;
          await idbPut(STORE_OUTBOX, {
            ...item,
            retries: (item.retries || 0) + 1,
            lastError: error.message,
          });
        } else {
          await idbDelete(STORE_OUTBOX, item.dedupeKey);
          pushedCount++;
        }
      }
    } catch (err) {
      lastErr = String(err);
      await idbPut(STORE_OUTBOX, {
        ...item,
        retries: (item.retries || 0) + 1,
        lastError: String(err),
      });
    }
  }

  const remainingOutbox = await idbGetAll<OutboxItem>(STORE_OUTBOX);
  const nextMeta: SyncMetaRecord = {
    seededUserIds: Array.from(seededUsers),
    lastPullCursor: pullFailed ? meta.lastPullCursor : pullStartedAt,
    lastSyncAt: !lastErr ? new Date().toISOString() : meta.lastSyncAt,
    lastError: lastErr || null,
  };
  await idbPut(STORE_SYNC_META, nextMeta, META_KEY);

  return {
    mergedState,
    pushedCount,
    pulledCount,
    photosUploaded,
    pendingCount: remainingOutbox.length,
    error: lastErr,
  };
}
