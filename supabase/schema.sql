-- =============================================================================
-- CRONICA v7.0 — Lifetime Normalized Database Schema (Supabase / PostgreSQL)
-- Production Row-Level Sync Architecture:
--   • 20 normalized domain tables (NO monolithic state_snapshot blob!)
--   • Rich Quantified-Self telemetry on daily_logs & body_measurements
--   • Future-proof append-only `activity_events` stream with composite indexes
--   • Every table has `updated_at timestamptz` & `deleted_at timestamptz`
--     for conflict-free per-row bidirectional sync & soft-delete tombstones
--   • Strict RLS on every public table: TO authenticated + (select auth.uid()) = user_id
--   • SELECT accompanies UPDATE; WITH CHECK enforces owner isolation
--   • Composite indexes on (user_id, updated_at desc) for instant delta pulls
--   • Private Storage bucket `cronica-photos` scoped per user folder
-- =============================================================================

-- 1. User Profile, Settings & Checklists (lightweight row — no nested arrays!)
create table if not exists public.cronica_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 10,
  display_name text not null default 'Cronicar',
  city_name text not null default 'Valea Cetății',
  location text not null default 'Iași, România',
  challenge_start_date date not null default '2027-01-04',
  house_fund_goal_ron numeric(12, 2) not null default 50000,
  starting_weight_kg numeric(5, 2) not null default 80.0,
  target_weight_kg numeric(5, 2) not null default 73.0,
  height_cm integer not null default 179,
  atmosphere_mode text not null default 'auto',
  season_mode text not null default 'auto',
  prep_checklist jsonb not null default '{}'::jsonb,
  photo_plan_checklist jsonb not null default '{}'::jsonb,
  shopping_checked jsonb not null default '{}'::jsonb,
  meal_prep_checked jsonb not null default '{}'::jsonb,
  chronicle_postscripts jsonb not null default '{}'::jsonb,
  fitness_plan jsonb,
  custom_meal_overrides jsonb not null default '{}'::jsonb,
  target_wake_time text default '06:30',
  reminder_settings jsonb,
  workout_program_state jsonb,
  tennis_knee_state jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Safe column upgrades if user ran v4..v9 schema previously
alter table public.cronica_profiles
  add column if not exists chronicle_postscripts jsonb not null default '{}'::jsonb,
  add column if not exists fitness_plan jsonb,
  add column if not exists custom_meal_overrides jsonb not null default '{}'::jsonb,
  add column if not exists target_wake_time text default '06:30',
  add column if not exists reminder_settings jsonb,
  add column if not exists workout_program_state jsonb,
  add column if not exists tennis_knee_state jsonb;

-- 2. Daily Logs (1 row per calendar day per user — field-level mergeable!)
create table if not exists public.daily_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  plan_mode text not null default 'A' check (plan_mode in ('A', 'B')),
  habits jsonb not null default '{}'::jsonb,
  water_ml integer not null default 0 check (water_ml >= 0 and water_ml <= 10000),
  greger_items jsonb not null default '[]'::jsonb,
  meals_completed jsonb not null default '[]'::jsonb,
  sleep_bedtime text,
  sleep_waketime text,
  sleep_hours numeric(4, 2),
  sleep_quality smallint check (sleep_quality between 1 and 5),
  energy_score smallint check (energy_score between 1 and 10),
  social_media_free_hours numeric(4, 1) default 0,
  steps_km numeric(5, 2) default 0,
  mood_score smallint check (mood_score between 1 and 10),
  stress_score smallint check (stress_score between 1 and 10),
  back_pain_score smallint check (back_pain_score between 0 and 10),
  knee_comfort_score smallint check (knee_comfort_score between 1 and 10),
  digestion_score smallint check (digestion_score between 1 and 10),
  screen_time_min integer check (screen_time_min between 0 and 1440),
  steps_count integer check (steps_count between 0 and 100000),
  sunlight_min integer check (sunlight_min between 0 and 720),
  calories_est integer check (calories_est between 0 and 10000),
  protein_grams integer check (protein_grams between 0 and 500),
  saturated_fat_grams numeric(5, 1) check (saturated_fat_grams between 0 and 200),
  caffeine_cups smallint check (caffeine_cups between 0 and 20),
  location_tag text default '',
  day_tags jsonb not null default '[]'::jsonb,
  notes text default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, log_date)
);

-- Safe column upgrades for existing daily_logs tables (v4/v5/v6 → v7)
alter table public.daily_logs
  add column if not exists mood_score smallint,
  add column if not exists stress_score smallint,
  add column if not exists back_pain_score smallint,
  add column if not exists knee_comfort_score smallint,
  add column if not exists digestion_score smallint,
  add column if not exists screen_time_min integer,
  add column if not exists steps_count integer,
  add column if not exists sunlight_min integer,
  add column if not exists calories_est integer,
  add column if not exists protein_grams integer,
  add column if not exists saturated_fat_grams numeric(5, 1),
  add column if not exists caffeine_cups smallint,
  add column if not exists location_tag text default '',
  add column if not exists day_tags jsonb not null default '[]'::jsonb;

-- 3. Workouts (with PR badges & detailed sets JSONB)
create table if not exists public.workouts (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  workout_date date not null,
  template_id text not null,
  title text not null,
  duration_min integer not null default 45,
  total_volume_kg numeric(10, 2) not null default 0,
  treadmill_km numeric(5, 2) default 0,
  treadmill_incline numeric(4, 1) default 0,
  knee_pain_free boolean not null default true,
  exercises jsonb not null default '[]'::jsonb,
  pr_broken_names jsonb not null default '[]'::jsonb,
  session_number smallint check (session_number between 1 and 260),
  session_type text check (session_type in ('A', 'B', 'C', 'D', 'E')),
  cycle_number smallint check (cycle_number between 1 and 52),
  phase_number smallint check (phase_number between 1 and 4),
  is_deload boolean default false,
  warmup_done boolean default false,
  cooldown_done boolean default false,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- Safe column upgrades for existing workouts tables (v4..v8 → v9)
alter table public.workouts
  add column if not exists session_number smallint,
  add column if not exists session_type text,
  add column if not exists cycle_number smallint,
  add column if not exists phase_number smallint,
  add column if not exists is_deload boolean default false,
  add column if not exists warmup_done boolean default false,
  add column if not exists cooldown_done boolean default false;

-- 4. Books (Goodreads shelf with chapter notes & favorite quotes)
create table if not exists public.books (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  author text not null default '',
  category text not null default 'Dezvoltare',
  total_pages integer not null default 300 check (total_pages > 0),
  current_page integer not null default 0 check (current_page >= 0),
  status text not null default 'reading' check (status in ('queued', 'reading', 'finished')),
  cover_color text not null default '#4A6678',
  started_at date,
  finished_at date,
  rating smallint check (rating between 1 and 5),
  notes text default '',
  chapter_notes jsonb not null default '[]'::jsonb,
  quotes jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 5. Reading Sessions
create table if not exists public.reading_sessions (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null,
  book_title text not null default '',
  session_date date not null,
  pages_read integer not null check (pages_read > 0),
  duration_min integer not null default 20,
  note text default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 6. Faculty Courses (Construction 80/20 timetable)
create table if not exists public.faculty_courses (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  day_of_week smallint not null check (day_of_week between 1 and 7),
  time_slot text not null default '',
  course_type text not null default 'laborator' check (course_type in ('curs', 'laborator', 'proiect', 'examen')),
  mandatory boolean not null default true,
  completed_sessions integer not null default 0,
  notes text default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 7. Deep Work Sessions
create table if not exists public.deep_work_sessions (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_date date not null,
  category text not null check (category in ('fotografie', 'qa', 'facultate', 'business', 'altele')),
  duration_min integer not null check (duration_min > 0),
  goal text not null default '',
  completed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 8. Outreach CRM Contacts (Iași Photo & QA)
create table if not exists public.outreach_contacts (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  contact_type text not null default 'fotografie' check (contact_type in ('fotografie', 'qa', 'parteneriat')),
  location text default 'Iași',
  status text not null default 'contactat' check (status in ('de_contactat', 'contactat', 'discutie', 'oferta', 'rezervat', 'refuzat')),
  estimated_value_ron numeric(10, 2) default 0,
  contacted_at date,
  notes text default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 9. Mini-ERP Financial Entries (Revenues, Equipment Expenses & House Savings)
create table if not exists public.financial_entries (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  entry_type text not null check (entry_type in ('venit_foto', 'venit_qa', 'venit_altul', 'economii_casa', 'cheltuiala_echipament', 'cheltuiala_altul')),
  amount_ron numeric(12, 2) not null,
  description text not null default '',
  invoice_ref text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 10. Body Measurements & Lipid Panels (stores Storage photo paths, NEVER base64!)
create table if not exists public.body_measurements (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  measured_date date not null,
  weight_kg numeric(5, 2),
  waist_cm numeric(5, 1),
  ldl_cholesterol numeric(5, 1),
  total_cholesterol numeric(5, 1),
  hdl_cholesterol numeric(5, 1),
  triglycerides numeric(5, 1),
  energy_avg numeric(3, 1),
  body_fat_pct numeric(4, 1) check (body_fat_pct between 3 and 60),
  chest_cm numeric(5, 1),
  arm_cm numeric(4, 1),
  thigh_cm numeric(5, 1),
  resting_hr smallint check (resting_hr between 30 and 220),
  blood_pressure_sys smallint check (blood_pressure_sys between 70 and 250),
  blood_pressure_dia smallint check (blood_pressure_dia between 40 and 160),
  glucose_mg_dl numeric(5, 1),
  photo_front_path text,
  photo_side_path text,
  notes text default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- Safe column upgrades for existing body_measurements tables (v4/v5/v6 → v7)
alter table public.body_measurements
  add column if not exists body_fat_pct numeric(4, 1),
  add column if not exists chest_cm numeric(5, 1),
  add column if not exists arm_cm numeric(4, 1),
  add column if not exists thigh_cm numeric(5, 1),
  add column if not exists resting_hr smallint,
  add column if not exists blood_pressure_sys smallint,
  add column if not exists blood_pressure_dia smallint,
  add column if not exists glucose_mg_dl numeric(5, 1);

-- 11. Chronicle Memories (stores Storage photo_path, NEVER base64!)
create table if not exists public.chronicle_memories (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  memory_date date not null,
  title text not null,
  location text default 'Iași',
  category text not null default 'amintire' check (category in ('amintire', 'milestone', 'calatorie', 'progres', 'foto')),
  body text default '',
  photo_path text,
  km_traveled numeric(6, 2) default 0,
  auto_generated boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 12. Real-World Travel Entries (Google Maps Timeline JSON / GPX / Manual)
create table if not exists public.travel_entries (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  travel_date date not null,
  mode text not null check (mode in ('walking', 'driving', 'cycling', 'transit', 'flight', 'visit')),
  distance_km numeric(8, 2) not null default 0,
  duration_min integer,
  place_name text not null default '',
  city text,
  country text,
  lat double precision,
  lng double precision,
  path_points jsonb,
  source text not null default 'manual',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 13. Active City Builder — Placed Constructions (keyed by slot_id)
create table if not exists public.placed_constructions (
  slot_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  level smallint not null default 1 check (level between 1 and 3),
  built_at_date date not null,
  cost_paid jsonb not null default '{"wood":0,"stone":0,"gold":0,"scrolls":0}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, slot_id)
);

alter table public.placed_constructions
  add column if not exists level smallint not null default 1;

-- 14. Active City Builder — Unlocked Expansion Districts
create table if not exists public.unlocked_districts (
  district_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  unlocked_at_date date not null,
  cost_paid jsonb not null default '{"wood":0,"stone":0,"gold":0,"scrolls":0}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, district_id)
);

-- 15. Photo Studio Packages & Portfolio Shots (stores Storage photo_path!)
create table if not exists public.photo_packages (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  price_ron numeric(10, 2) not null default 0,
  deliverables text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create table if not exists public.portfolio_shots (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'Evenimente',
  photo_path text not null,
  shot_date date not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 16. Custom Campaigns (30-90 day personal quests)
create table if not exists public.custom_campaigns (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  horizon_days integer not null default 60,
  domain text not null default 'guild',
  created_date date not null,
  milestones jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 17. Taverna & Pavilionul de Cultură — Cultural & Joyful Life Experiences
create table if not exists public.cultural_experiences (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  experience_date date not null,
  category text not null check (category in ('film', 'serial', 'restaurant', 'joc', 'iesire', 'vacanta')),
  title text not null,
  rating smallint not null default 4 check (rating between 1 and 5),
  with_whom text default '',
  location text default '',
  notes text default '',
  photo_path text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 18. Wax-Sealed Time Capsules (Letters to Future Self)
create table if not exists public.time_capsules (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  written_at date not null,
  unlock_date date not null,
  body text not null default '',
  seal_color text not null default 'crimson' check (seal_color in ('crimson', 'gold', 'forest', 'royal')),
  snapshot jsonb not null default '{}'::jsonb,
  opened_at timestamptz,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- 19. Future-Proof Granular Activity & Telemetry Event Stream (v7.0)
create table if not exists public.activity_events (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  occurred_at timestamptz not null default now(),
  event_date date not null,
  hour_of_day smallint not null check (hour_of_day between 0 and 23),
  day_of_week smallint not null check (day_of_week between 1 and 7),
  category text not null check (category in (
    'habit', 'water', 'workout', 'reading', 'deep_work',
    'nutrition', 'sleep', 'finance', 'outreach', 'building',
    'culture', 'measurement', 'telemetry'
  )),
  action text not null,
  label text not null default '',
  value_num numeric(12, 2),
  unit text default '',
  xp_delta integer not null default 0,
  meta jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

-- =============================================================================
-- COMPOSITE INDEXES FOR FAST INCREMENTAL DELTA SYNC & ANALYTICS QUERIES
-- =============================================================================
create index if not exists idx_daily_logs_sync on public.daily_logs (user_id, updated_at desc);
create index if not exists idx_workouts_sync on public.workouts (user_id, updated_at desc);
create index if not exists idx_books_sync on public.books (user_id, updated_at desc);
create index if not exists idx_reading_sessions_sync on public.reading_sessions (user_id, updated_at desc);
create index if not exists idx_faculty_courses_sync on public.faculty_courses (user_id, updated_at desc);
create index if not exists idx_deep_work_sync on public.deep_work_sessions (user_id, updated_at desc);
create index if not exists idx_outreach_sync on public.outreach_contacts (user_id, updated_at desc);
create index if not exists idx_financial_sync on public.financial_entries (user_id, updated_at desc);
create index if not exists idx_measurements_sync on public.body_measurements (user_id, updated_at desc);
create index if not exists idx_memories_sync on public.chronicle_memories (user_id, updated_at desc);
create index if not exists idx_travel_sync on public.travel_entries (user_id, updated_at desc);
create index if not exists idx_constructions_sync on public.placed_constructions (user_id, updated_at desc);
create index if not exists idx_districts_sync on public.unlocked_districts (user_id, updated_at desc);
create index if not exists idx_photo_packages_sync on public.photo_packages (user_id, updated_at desc);
create index if not exists idx_portfolio_shots_sync on public.portfolio_shots (user_id, updated_at desc);
create index if not exists idx_custom_campaigns_sync on public.custom_campaigns (user_id, updated_at desc);
create index if not exists idx_cultural_experiences_sync on public.cultural_experiences (user_id, updated_at desc);
create index if not exists idx_time_capsules_sync on public.time_capsules (user_id, updated_at desc);
create index if not exists idx_activity_events_sync on public.activity_events (user_id, updated_at desc);
create index if not exists idx_activity_events_date_cat on public.activity_events (user_id, event_date desc, category);

-- =============================================================================
-- ROW LEVEL SECURITY (Strictly scoped per authenticated owner on all 20 tables)
-- =============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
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
    'activity_events'
  ]
  loop
    execute format('alter table public.%I enable row level security;', tbl);

    execute format('drop policy if exists "owner_select" on public.%I;', tbl);
    execute format(
      'create policy "owner_select" on public.%I for select to authenticated using ((select auth.uid()) = user_id);',
      tbl
    );

    execute format('drop policy if exists "owner_insert" on public.%I;', tbl);
    execute format(
      'create policy "owner_insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id);',
      tbl
    );

    execute format('drop policy if exists "owner_update" on public.%I;', tbl);
    execute format(
      'create policy "owner_update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);',
      tbl
    );

    execute format('drop policy if exists "owner_delete" on public.%I;', tbl);
    execute format(
      'create policy "owner_delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id);',
      tbl
    );
  end loop;
end $$;

-- =============================================================================
-- PRIVATE STORAGE BUCKET FOR PERSONAL MEMORIES, PROGRESS & PORTFOLIO PHOTOS
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('cronica-photos', 'cronica-photos', false)
on conflict (id) do nothing;

drop policy if exists "photos_select" on storage.objects;
create policy "photos_select" on storage.objects
for select to authenticated
using (bucket_id = 'cronica-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "photos_insert" on storage.objects;
create policy "photos_insert" on storage.objects
for insert to authenticated
with check (bucket_id = 'cronica-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "photos_update" on storage.objects;
create policy "photos_update" on storage.objects
for update to authenticated
using (bucket_id = 'cronica-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'cronica-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "photos_delete" on storage.objects;
create policy "photos_delete" on storage.objects
for delete to authenticated
using (bucket_id = 'cronica-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
