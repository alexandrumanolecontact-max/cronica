export type BuildingId =
  | 'citadel'
  | 'library'
  | 'barracks'
  | 'guild'
  | 'apothecary'
  | 'clocktower'
  | 'chronicle';

export type SecondaryModuleId = 'blacksmith' | 'photo_studio' | 'watermill' | 'tennis_court';

export type BuildableItemId =
  | SecondaryModuleId
  | 'stone_wall'
  | 'stone_gate'
  | 'watchtower'
  | 'stone_bridge'
  | 'cherry_tree'
  | 'alpine_pines'
  | 'orchard'
  | 'street_lantern'
  | 'park_bench'
  | 'plaza_fountain'
  | 'monument_statue'
  | 'villager_cottage';

export type DistrictId =
  | 'central_meadow'
  | 'east_quarter'
  | 'northern_highlands'
  | 'imperial_ring';

export type AtmosphereMode = 'auto' | 'dawn' | 'day' | 'golden' | 'night';
export type SeasonMode = 'auto' | 'spring' | 'summer' | 'autumn' | 'winter';
export type ResolvedSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export interface ResourceCost {
  wood: number;
  stone: number;
  gold: number;
  scrolls: number;
}

export interface PlacedConstruction {
  slotId: string;
  itemId: BuildableItemId;
  /** Visual & functional upgrade tier (1 = Base, 2 = Enhanced, 3 = Grand Master) */
  level?: 1 | 2 | 3;
  builtAtDate: string; // YYYY-MM-DD (used by City Timelapse!)
  costPaid: ResourceCost;
  updatedAt?: string;
}

export interface UnlockedDistrictRecord {
  districtId: DistrictId;
  unlockedAtDate: string; // YYYY-MM-DD
  costPaid: ResourceCost;
  updatedAt?: string;
}

export interface PhotoPackageItem {
  id: string;
  name: string;
  priceRon: number;
  deliverables: string;
  updatedAt?: string;
}

export interface PortfolioShot {
  id: string;
  title: string;
  category: string;
  /** v4.0: Lightweight Storage / IndexedDB Blob key (e.g. 'portfolio/abc.jpg') */
  photoPath?: string;
  /** @deprecated Legacy v1–v3 Base64 string — auto-extracted to Blob by migrations.ts */
  photoDataUrl?: string;
  date: string;
  updatedAt?: string;
}

export type HabitId =
  | 'water_morning'
  | 'back_routine'
  | 'airplane_morning'
  | 'menu_respected'
  | 'no_junk'
  | 'water_full'
  | 'workout_cardio'
  | 'deep_work'
  | 'phone_away_evening'
  | 'evening_skincare'
  | 'reading_15min';

export interface LoggedMealNutrition {
  mealId: string;
  title: string;
  slotLabel: string;
  kcal: number;
  proteina: number;
  carbohidrati: number;
  grasimiTotale: number;
  grasimiSaturate: number;
  fibre: number;
  loggedAt?: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  planMode: 'A' | 'B';
  habits: Partial<Record<HabitId, boolean>>;
  waterMl: number;
  gregerItems: string[];
  mealsCompleted: string[];
  sleepBedtime?: string;
  sleepWaketime?: string;
  sleepHours?: number;
  sleepQuality?: number;
  energyScore?: number;
  socialMediaFreeHours?: number;
  stepsKm?: number;
  /** v7.0 Quantified-Self Telemetry (all optional — zero friction, huge long-term analytics value!) */
  moodScore?: number;          // 1..10 (Moral / stare de spirit)
  stressScore?: number;        // 1..10 (Nivel stres — vrei să scadă)
  backPainScore?: number;      // 0..10 (0 = zero durere coloană)
  kneeComfortScore?: number;   // 1..10 (Stabilitate & confort rotule/genunchi)
  digestionScore?: number;     // 1..10 (Confort digestiv — istoric subocluzie)
  screenTimeMin?: number;      // Minute pe telefon / social media
  stepsCount?: number;         // Pași reali pe zi
  sunlightMin?: number;        // Minute lumină naturală / afară
  caloriesEst?: number;        // Kcal estimate/zi
  proteinGrams?: number;       // Grame proteină/zi
  carbsGrams?: number;         // Grame carbohidrați/zi
  fatGrams?: number;           // Grame grăsimi totale/zi
  saturatedFatGrams?: number;  // Grame grăsimi saturate/zi (anti-LDL)
  fiberGrams?: number;         // Grame fibre/zi (longevitate Greger)
  /** Snapshot exact cu valorile nutriționale ale fiecărei mese bifate în ziua respectivă */
  mealsNutritionLog?: Record<string, LoggedMealNutrition>;
  caffeineCups?: number;       // Cafele / ceai verde
  locationTag?: string;        // ex. 'Iași — Acasă', 'Facultate', 'Eveniment Foto'
  dayTags?: string[];          // ex. ['productiv', 'sala_buna', 'cu_iubita']
  notes?: string;
  updatedAt: string;
}

export interface LoggedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  done: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  name: string;
  targetSets: number;
  targetReps: string;
  sets: LoggedSet[];
  readyToProgress?: boolean;
}

export type SessionType2027 = 'A' | 'B' | 'C' | 'D' | 'E';

export interface WorkoutProgramState {
  currentSessionNumber: number; // 1..260
  completedSessionNumbers: number[];
  restDaysLogged: string[]; // YYYY-MM-DD (Europe/Bucharest)
  dumbbellHandleKg: number; // default 1.5 kg per handle
  ezBarKg: number; // default 5.5 kg empty EZ-bar
}

export interface TennisKneeStabilityEntry {
  date: string; // YYYY-MM-DD (Europe/Bucharest)
  stable: boolean;
  phase: 1 | 2 | 3 | 4;
}

export interface TennisKneeState {
  currentPhase: 1 | 2 | 3 | 4;
  completedDrillsCount: number;
  recentStabilityLog: TennisKneeStabilityEntry[];
  greenLightTests: {
    lateral_step_down: boolean;
    single_leg_wall_sit: boolean;
    single_leg_hop_stick: boolean;
    lateral_skater_stick: boolean;
  };
  onCourtStage: {
    s19_20_mini: boolean;
    s21_22_rally: boolean;
    s23_24_match: boolean;
  };
}

export interface WorkoutEntry {
  id: string;
  date: string;
  templateId: 'upper_a' | 'lower_a' | 'treadmill' | 'upper_b' | 'lower_b' | 'active_walk' | 'tennis' | 'back_only';
  title: string;
  durationMin: number;
  totalVolumeKg: number;
  treadmillKm?: number;
  treadmillIncline?: number;
  kneePainFree: boolean;
  exercises: LoggedExercise[];
  prBrokenNames?: string[];
  /** v10.0 Session Queue 2027 (#1..#260) metadata */
  sessionNumber?: number;
  sessionType?: SessionType2027;
  cycleNumber?: number;
  phaseNumber?: 1 | 2 | 3 | 4;
  isDeload?: boolean;
  warmupDone?: boolean;
  cooldownDone?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BookChapterNote {
  id: string;
  chapter: string;
  text: string;
  date: string;
}

export interface BookQuote {
  id: string;
  text: string;
  page?: number;
  date: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  totalPages: number;
  currentPage: number;
  status: 'queued' | 'reading' | 'finished';
  coverColor: string;
  startedAt?: string;
  finishedAt?: string;
  rating?: number;
  notes: string;
  chapterNotes?: BookChapterNote[];
  quotes?: BookQuote[];
  updatedAt?: string;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  bookTitle: string;
  date: string;
  pagesRead: number;
  durationMin: number;
  note?: string;
  updatedAt?: string;
}

export interface FacultyCourse {
  id: string;
  name: string;
  dayOfWeek: number;
  timeSlot: string;
  type: 'curs' | 'laborator' | 'proiect' | 'examen';
  mandatory: boolean;
  completedSessions: number;
  notes?: string;
  updatedAt?: string;
}

export interface DeepWorkSession {
  id: string;
  date: string;
  category: 'fotografie' | 'qa' | 'facultate' | 'business' | 'altele';
  durationMin: number;
  goal: string;
  completed: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface OutreachContact {
  id: string;
  name: string;
  contactType: 'fotografie' | 'qa' | 'parteneriat';
  location: string;
  status: 'de_contactat' | 'contactat' | 'discutie' | 'oferta' | 'rezervat' | 'refuzat';
  estimatedValueRon: number;
  contactedAt?: string;
  notes?: string;
  updatedAt?: string;
}

export interface FinancialEntry {
  id: string;
  date: string;
  type:
    | 'venit_foto'
    | 'venit_qa'
    | 'venit_altul'
    | 'economii_casa'
    | 'cheltuiala_echipament'
    | 'cheltuiala_altul';
  amountRon: number;
  description: string;
  invoiceRef?: string;
  updatedAt?: string;
}

export interface CustomCampaign {
  id: string;
  title: string;
  horizonDays: number;
  domain: 'citadel' | 'barracks' | 'apothecary' | 'library' | 'guild' | 'clocktower';
  createdAt: string;
  milestones: { id: string; label: string; done: boolean }[];
  updatedAt?: string;
}

export interface BodyMeasurement {
  id: string;
  date: string;
  weightKg?: number;
  waistCm?: number;
  ldlCholesterol?: number;
  totalCholesterol?: number;
  hdlCholesterol?: number;
  triglycerides?: number;
  energyAvg?: number;
  /** v7.0 Extended Athletic & Clinical Biomarkers */
  bodyFatPct?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  restingHr?: number;
  bloodPressureSys?: number;
  bloodPressureDia?: number;
  glucoseMgDl?: number;
  /** v4.0: Lightweight Storage / IndexedDB Blob keys */
  photoFrontPath?: string;
  photoSidePath?: string;
  /** @deprecated Legacy Base64 — auto-extracted to Blob by migrations.ts */
  photoFrontDataUrl?: string;
  /** @deprecated Legacy Base64 — auto-extracted to Blob by migrations.ts */
  photoSideDataUrl?: string;
  notes?: string;
  updatedAt?: string;
}

export type ActivityEventCategory =
  | 'habit'
  | 'water'
  | 'workout'
  | 'reading'
  | 'deep_work'
  | 'nutrition'
  | 'sleep'
  | 'finance'
  | 'outreach'
  | 'building'
  | 'culture'
  | 'measurement'
  | 'telemetry';

/**
 * v7.0 Future-Proof Append-Only Granular Telemetry Event Stream.
 * Automatically captures timestamped user actions with hour/day/value/metadata
 * for circadian heatmaps, weekly/monthly RPG analytics, CSV export, and future updates.
 */
export interface ActivityEvent {
  id: string;
  occurredAt: string; // Full ISO timestamp
  date: string;       // YYYY-MM-DD
  hourOfDay: number;  // 0..23 (local Iași hour)
  dayOfWeek: number;  // 1=Luni .. 7=Duminică
  category: ActivityEventCategory;
  action: string;     // e.g. 'habit_done', 'workout_logged', 'building_upgraded'
  label: string;      // Human-readable Romanian description
  valueNum?: number;  // Numeric metric (ml, kg, pages, min, RON, etc.)
  unit?: string;      // 'ml' | 'kg' | 'pag' | 'min' | 'RON' | 'lv' ...
  xpDelta: number;
  meta?: Record<string, string | number | boolean>;
  updatedAt?: string;
}

export interface ChronicleMemory {
  id: string;
  date: string;
  title: string;
  location: string;
  category: 'amintire' | 'milestone' | 'calatorie' | 'progres' | 'foto';
  body: string;
  /** v4.0: Lightweight Storage / IndexedDB Blob key */
  photoPath?: string;
  /** @deprecated Legacy Base64 — auto-extracted to Blob by migrations.ts */
  photoDataUrl?: string;
  kmTraveled?: number;
  autoGenerated?: boolean;
  updatedAt?: string;
}

export type TravelMode = 'walking' | 'driving' | 'cycling' | 'transit' | 'flight' | 'visit';

export interface TravelLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mode: TravelMode;
  distanceKm: number;
  durationMin?: number;
  placeName: string;
  city?: string;
  country?: string;
  lat?: number;
  lng?: number;
  /** Optional simplified polyline of [lat, lng] points for GPX/route drawing */
  pathPoints?: [number, number][];
  source: 'google_timeline' | 'gpx' | 'manual' | 'demo';
  updatedAt?: string;
}

export type ExperienceCategory =
  | 'film'
  | 'serial'
  | 'restaurant'
  | 'joc'
  | 'iesire'
  | 'vacanta';

export interface CulturalExperience {
  id: string;
  date: string; // YYYY-MM-DD
  category: ExperienceCategory;
  title: string;
  rating: number; // 1..5
  withWhom?: string;
  location?: string;
  notes?: string;
  /** v4+ Binary IndexedDB Blob + Supabase Storage path */
  photoPath?: string;
  /** @deprecated Legacy Base64 fallback */
  photoDataUrl?: string;
  updatedAt?: string;
}

export interface TimeCapsuleSnapshot {
  townHallLevel: number;
  townHallTitle: string;
  weightKg: number;
  streak: number;
  population: number;
  activeBookTitle?: string;
  totalWorkouts: number;
  totalPagesRead: number;
}

export interface TimeCapsuleLetter {
  id: string;
  title: string;
  writtenAt: string; // YYYY-MM-DD
  unlockDate: string; // YYYY-MM-DD
  body: string;
  sealColor: 'crimson' | 'gold' | 'forest' | 'royal';
  snapshot: TimeCapsuleSnapshot;
  /** ISO timestamp stamped once the user breaks the wax seal on/after unlockDate */
  openedAt?: string;
  updatedAt?: string;
}

export interface CustomExerciseSpec {
  id: string;
  name: string;
  sets: number;
  repsLabel: string;
  repsMax: number;
  defaultWeightKg: number;
  restSeconds: number;
  safetyNote: string;
  stepByStep: string;
  equipment: string;
}

export type FitnessTemplateId =
  | 'upper_a'
  | 'lower_a'
  | 'treadmill'
  | 'upper_b'
  | 'lower_b'
  | 'active_walk'
  | 'tennis';

export interface CustomWorkoutTemplate {
  id: FitnessTemplateId;
  dayLabel: string;
  title: string;
  focus: string;
  durationMin: number;
  isCardio?: boolean;
  exercises: CustomExerciseSpec[];
}

export interface CustomFitnessPlan {
  presetId: 'biblia_2027' | 'exam_3days' | 'athletic_tennis' | 'custom';
  planName: string;
  startDate: string; // YYYY-MM-DD (drives the 52-week 1-year periodization phase)
  /** Day of week (1=Luni .. 7=Duminică) -> prescribed workout template or rest day */
  weeklySchedule: Record<number, FitnessTemplateId | 'rest'>;
  /** Editable copy of every workout template so user can modify exercises/sets/reps anytime */
  templates: Record<string, CustomWorkoutTemplate>;
}

export type ReminderAutoSilenceKind =
  | 'none'
  | 'morning_anchor'
  | 'water_midday'
  | 'deep_work'
  | 'workout'
  | 'evening_water_meals'
  | 'streak_shield'
  | 'evening_winddown'
  | 'daily_telemetry';

export type ReminderTargetView = BuildingId | 'stats' | 'taverna';

export interface ReminderRule {
  id: string;
  title: string;
  body: string;
  /** Local HH:MM 24h time (e.g. '06:30', '21:30') */
  time: string;
  /** Active weekdays: 1=Luni .. 7=Duminică */
  daysOfWeek: number[];
  enabled: boolean;
  /** If true & condition already done today, auto-silences so the app never nags! */
  smartSilence: boolean;
  autoSilenceKind: ReminderAutoSilenceKind;
  targetView: ReminderTargetView;
  isCustom?: boolean;
}

export interface ReminderSettings {
  masterEnabled: boolean;
  browserNotificationsEnabled: boolean;
  inAppBannerEnabled: boolean;
  soundEnabled: boolean;
  quietHoursEnabled: boolean;
  quietStart: string; // e.g. '22:30'
  quietEnd: string;   // e.g. '06:00'
  rules: ReminderRule[];
}

export interface UserProfile {
  displayName: string;
  cityName: string;
  location: string;
  challengeStartDate: string;
  houseFundGoalRon: number;
  startingWeightKg: number;
  targetWeightKg: number;
  heightCm: number;
  atmosphereMode: AtmosphereMode;
  seasonMode: SeasonMode;
  previewTierOverride: null | 1 | 2 | 3;
  previewAllDistricts: boolean;
  prepChecklist: Record<string, boolean>;
  photoPlanChecklist: Record<string, boolean>;
  shoppingChecked: Record<string, boolean>;
  mealPrepChecked: Record<string, boolean>;
  /** Optional personal reflections added to weekly/monthly Frieren chronicle chapters */
  chroniclePostscripts?: Record<string, string>;
  /** v6.0 Editable 1-Year Adaptive Fitness Plan (starts from Biblia 2027, freely customizable!) */
  fitnessPlan?: CustomFitnessPlan;
  /** v6.0 Custom digestive-safe meal swaps keyed by meal.id (e.g. 'luni-m2') */
  customMealOverrides?: Record<string, string>;
  /** v6.0 Preferred target wake-up time for the Sleep Ladder & Wind-Down Coach (e.g. '06:30') */
  targetWakeTime?: string;
  /** v9.0 Smart Continuity Reminders & Daily Notifications configuration */
  reminderSettings?: ReminderSettings;
  /** v10.0 Session Queue 2027 (#1..#260) + home equipment handle/bar weights */
  workoutProgramState?: WorkoutProgramState;
  /** v10.2 4-Phase Patella Stabilization & Return-to-Tennis protocol state */
  tennisKneeState?: TennisKneeState;
  updatedAt?: string;
}

export interface SchemaMigrationRecord {
  from: number;
  to: number;
  at: string;
  extractedPhotos?: number;
  note?: string;
}

export interface CronicaState {
  /** Legacy field preserved for backward compatibility with v1–v3 JSON backups */
  version: number;
  /** v4.0+ Formal monotonic schema version upgraded automatically by src/lib/migrations.ts */
  schemaVersion: number;
  migrationHistory?: SchemaMigrationRecord[];
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  workouts: WorkoutEntry[];
  books: BookItem[];
  readingSessions: ReadingSession[];
  facultyCourses: FacultyCourse[];
  deepWorkSessions: DeepWorkSession[];
  outreachContacts: OutreachContact[];
  financialEntries: FinancialEntry[];
  measurements: BodyMeasurement[];
  memories: ChronicleMemory[];
  // v2.0 Active City Builder state
  placedConstructions: Record<string, PlacedConstruction>; // keyed by slotId
  unlockedDistricts: UnlockedDistrictRecord[];
  photoPackages: PhotoPackageItem[];
  portfolioShots: PortfolioShot[];
  // v2.5 Life Archive (Google Maps Timeline / GPX / Trips)
  travelEntries: TravelLogEntry[];
  // v3.0 RPG Campaigns
  customCampaigns: CustomCampaign[];
  // v5.0 Cultural Experiences (Taverna) & Wax-Sealed Time Capsules
  experiences: CulturalExperience[];
  timeCapsules: TimeCapsuleLetter[];
  // v7.0 Future-Proof Append-Only Granular Telemetry Events
  activityEvents: ActivityEvent[];
  lastUpdatedAt: string;
}

export interface ResourcesSummary {
  wood: number;
  stone: number;
  gold: number;
  scrolls: number;
}

export interface BuildingProgress {
  id: BuildingId;
  name: string;
  subtitle: string;
  level: number;
  visualTier: 1 | 2 | 3;
  xp: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  progressPercent: number;
  constructionStage: 0 | 1 | 2 | 3;
  stageLabel: string;
  nextMilestoneHint: string;
  realStatSummary: string;
  lockedByCitadel?: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: BuildingId;
  unlocked: boolean;
  progressText: string;
  progressPercent: number;
  monumentIcon: 'pillar' | 'shield' | 'tome' | 'banner' | 'chalice' | 'lantern' | 'crown';
}

export interface CityComputation {
  asOfDate: string;
  season: ResolvedSeason;
  townHallLevel: number;
  townHallTitle: string;
  population: number;
  roadTier: 1 | 2 | 3;
  wallTier: 0 | 1 | 2 | 3;
  currentStreak: number;
  bestStreak: number;
  missedConsecutiveDays: number;
  hasMist: boolean;
  /** Active spendable balance = resourcesProduced - resourcesSpent */
  resources: ResourcesSummary;
  resourcesProduced: ResourcesSummary;
  resourcesSpent: ResourcesSummary;
  unlockedDistrictIds: DistrictId[];
  activeConstructions: Record<string, PlacedConstruction>;
  unlockedSecondaryModules: SecondaryModuleId[];
  buildings: Record<BuildingId, BuildingProgress>;
  achievements: AchievementItem[];
  stats: {
    totalDaysLogged: number;
    challengeDaysCompleted: number;
    totalWaterLiters: number;
    totalWorkouts: number;
    totalTonnageKg: number;
    totalKmWalked: number;
    totalPagesRead: number;
    totalBooksFinished: number;
    totalDeepWorkHours: number;
    totalOutreachSent: number;
    totalIncomeRon: number;
    houseSavingsRon: number;
    avgSleepHours: number;
    backRoutineDays: number;
    cleanDietDays: number;
    tennisReadinessPercent: number;
    latestWeightKg: number;
    latestWaistCm: number | null;
    latestLdl: number | null;
    constructionsCount: number;
  };
}
