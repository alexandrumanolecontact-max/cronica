# Documentație Tehnică Completă — Cronica (Orașul Vieții Tale)

> **Versiune documentată:** `v1.0.0`  
> **Scop:** Referință completă de arhitectură, formule matematice, model de date, asset-uri grafice și ghid de extindere pentru dezvoltarea ulterioară (`v1.5` / `v2.0+`).

---

## 1. Viziune & Stack Tehnologic

**Cronica** este o aplicație web **local-first PWA** (optimizată atât pentru telefon **Portrait**, cât și **Landscape** / Desktop) care proiectează date reale din viața de zi cu zi într-un oraș medieval alpin evolutiv. Principiul arhitectural fundamental este **„Single Source of Truth”**: nicio statistică, resursă sau clădire nu este „simulată” — întreaga hartă (niveluri, șantiere, drumuri, ziduri, populație, monumente) este calculată **determinist** dintr-un singur arbore de date reale (`CronicaState`).

| Strat | Tehnologie | Versiune | Rol |
| --- | --- | --- | --- |
| UI Framework | React + TypeScript | `19.1.0` / `5.8.3` | Componente reactive strict tipizate (`strict: true`) |
| Bundler | Vite + `@vitejs/plugin-react` | `6.3.5` | Dev server rapid + build static cu code-splitting |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) | `4.1.7` | Design system pergament/piatră + breakpoint-uri `landscape:` |
| Grafice | Recharts | `2.15.3` | Grafice volum antrenamente, ore somn, evoluție greutate |
| Iconografie | Lucide React | `0.511.0` | Iconuri UI vectoriale consistente |
| Persistență Locală | IndexedDB + fallback `localStorage` | Native Web API | Stocare instant offline + suport poze comprimate |
| Cloud Sync & Auth | `@supabase/supabase-js` + PostgreSQL | `2.49.4` | Sync opțional cross-device gratuit pe viață + RLS strict |
| Procesare Asset-uri | Sharp (Node.js script) | `0.34.2` | Eliminare fundal alb prin flood-fill + optimizare `.webp` |
| Hosting | Render Static Site (`render.yaml`) | Static CDN | Gratuit permanent, zero cold-start, cache imutabil pe asset-uri |

---

## 2. Arhitectura Generală & Fluxul de Date

Aplicația folosește un flux unidirecțional curat: orice acțiune din cele 7 module actualizează starea din `CronicaContext`, care:
1. Recalculează instant orașul prin funcția pură `computeCityState(state)` (`useMemo`).
2. Detectează automat creșterile de nivel ale oricărei clădiri (comparând cu `prevLevelsRef`), declanșează toast-uri vizuale pe clădire și consemnează automat un eveniment în **Cronica Orașului**.
3. Salvează imediat starea în **IndexedDB** (plus oglindă de siguranță în `localStorage`).
4. Dacă utilizatorul este autentificat în **Supabase**, împinge snapshot-ul în cloud printr-un debounce de `1500 ms`.

```mermaid
flowchart TD
    UI["Cele 7 Module Interactive + Harta Izometrică"] -->|"Acțiuni (toggleHabit, addWorkout, logReadingSession...)"| CTX["CronicaContext (src/context/CronicaContext.tsx)"]
    CTX -->|"useMemo(computeCityState)"| ENG["City Engine (src/engine/cityEngine.ts)"]
    ENG -->|"CityComputation (niveluri, 4 resurse, șantier 0-3, streak, trofee)"| MAP["IsometricMap & BuildingSheet"]
    CTX -->|"Salvare imediată"| IDB["IndexedDB (cronica-lifetime-db)"]
    IDB -.->|"Fallback dacă IDB indisponibil"| LS["localStorage (lite fallback)"]
    CTX -->|"Debounce 1.5s (dacă autentificat)"| SB["Supabase PostgreSQL (cronica_profiles.state_snapshot)"]
    CTX -->|"Export / Import manual"| JSON["Backup JSON portabil"]
```

---

## 3. Structura Completă a Proiectului

| Fișier | Responsabilitate |
| --- | --- |
| `index.html` | Entry HTML, meta PWA (`viewport-fit=cover`), fonturi Google (`Cinzel`, `Cormorant Garamond`, `Plus Jakarta Sans`) |
| `vite.config.ts` | Configurare Vite + Tailwind v4 + `manualChunks` (`charts`, `supabase`, `icons`) |
| `render.yaml` | Blueprint Render Static Site: build command, SPA rewrite `/* -> /index.html`, header cache 1 an pentru `/assets/*` |
| `public/manifest.webmanifest` | Manifest PWA (`display: standalone`, `orientation: any` pentru Portrait + Landscape pe telefon) |
| `public/favicon.svg` | Emblemă vectorială alpină cu citadelă |
| `public/assets/terrain-valley.webp` | Harta picturală 1920×1080 a văii alpine (fără clădiri) |
| `public/assets/buildings/*.webp` | Cele 15 sprite-uri de clădiri cu fundal transparent |
| `scripts/process-assets.mjs` | Pipeline Node.js (`sharp`) pentru decupaj flood-fill din alb pur + feathering 2px + conversie WebP |
| `supabase/schema.sql` | Schema PostgreSQL completă (10 tabele relaționale, indexuri compuse, RLS strict pe `auth.uid()`, bucket privat `cronica-photos`) |
| `src/types/cronica.ts` | Toate interfețele TypeScript ale aplicației (`CronicaState`, `CityComputation`, `BuildingProgress`, etc.) |
| `src/data/biblia2027.ts` | Baza statică completă din „Biblia Stilului de Viață 2027” (11 obiceiuri, meniu 7 zile, cumpărături, Meal Prep, Greger, 7 șabloane antrenament, rutina 10m spate, plan Foto 4 săpt., roadmap 6 luni) |
| `src/data/buildingAssets.ts` | Coordonatele `(xPct, yPct)`, lățimile per tier, maparea sprite-urilor, ancorele de fum/felinare și ordinea izometrică de desenare (`BUILDING_DRAW_ORDER`) |
| `src/engine/cityEngine.ts` | Motorul pur de calcul al progresiei (resurse, XP logaritmic, 4 stadii șantier, echilibru Citadelă, streak, ceață, atmosferă Iași, 12 trofee, Tennis Readiness) |
| `src/lib/supabaseClient.ts` | Inițializare singleton lazy a clientului Supabase doar dacă există `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` |
| `src/lib/storage.ts` | Persistență IndexedDB + fallback `localStorage`, date inițiale, sync Supabase, compresie poze canvas JPEG și Export/Import JSON |
| `src/context/CronicaContext.tsx` | Store global React, toate mutațiile de domeniu, side-effect-uri automate (bifare automată obiceiuri, upgrade-uri în Cronică), sistemul de toast-uri pe clădiri |
| `src/App.tsx` | Layout principal: harta fullscreen, HUD sus (Town Hall + 4 resurse + Setări), buton `Check-in Azi`, navigare adaptivă (Bottom Dock în Portrait / Left Rail în Landscape) |
| `src/index.css` | Tokenuri vizuale, texturi pergament (`parchment-surface`), `hud-glass`, animații CSS (`smokeRise`, `fireflyGlow`, `resourcePop`, `lanternPulse`), safe-area helpers |
| `src/components/IsometricMap.tsx` | Motorul interactiv al hărții: pinch-zoom & pan multi-touch, auto-fit pe rotație, drumuri/ziduri/săteni SVG, șantier 4 etape, atmosferă dinamică Iași |
| `src/components/BuildingSheet.tsx` | Container responsiv de pergament (Bottom Sheet în Portrait / Side Panel `440px` în Landscape) cu header de șantier în 4 segmente |
| `src/components/SettingsModal.tsx` | Editare profil/oraș, selector atmosferă, **Viziune Viitor (T1/T2/T3)**, autentificare Supabase și Export/Import JSON |
| `src/components/modules/*.tsx` | Cele 7 module de domeniu (`CitadelModule`, `BarracksModule`, `ApothecaryModule`, `LibraryModule`, `GuildModule`, `ClocktowerModule`, `ChronicleModule`) |

---

## 4. Modelul de Date & Strategia de Persistență

### 4.1. Arborele de Stare (`CronicaState` — `src/types/cronica.ts`)

Întreaga stare a aplicației are `version: 1` și conține 11 ramuri principale:

| Ramură | Tip | Descriere |
| --- | --- | --- |
| `profile` | `UserProfile` | Nume oraș, nume utilizator, data start Challenge (`2027-01-04`), țintă fond casă (`50.000 RON`), greutate start/țintă (`80 -> 73 kg`), înălțime (`179 cm`), `atmosphereMode`, `previewTierOverride`, checklist-uri persistente (`prepChecklist`, `photoPlanChecklist`, `shoppingChecked`, `mealPrepChecked`) |
| `dailyLogs` | `Record<YYYY-MM-DD, DailyLog>` | Dicționar indexat pe data locală a Iașiului: `planMode` (`'A' \| 'B'`), harta celor 11 obiceiuri (`habits`), `waterMl`, `gregerItems[]`, `mealsCompleted[]`, somn (`sleepBedtime`, `sleepWaketime`, `sleepHours`, `sleepQuality`), `energyScore`, `socialMediaFreeHours`, `stepsKm`, `notes` |
| `workouts` | `WorkoutEntry[]` | Istoricul antrenamentelor (template, durată, `totalVolumeKg`, `treadmillKm`, `treadmillIncline`, `kneePainFree`, serii detaliate `exercises[].sets[]` cu flag `readyToProgress`) |
| `books` | `BookItem[]` | Raftul personal de cărți (titlu, autor, categorie, `totalPages`, `currentPage`, `status`, culoare cotor, date start/final, notițe). Pre-populat cu *Cum să nu mori — Dr. Michael Greger* |
| `readingSessions` | `ReadingSession[]` | Fiecare sesiune de lectură (`bookId`, `date`, `pagesRead`, `durationMin`, `note`) |
| `facultyCourses` | `FacultyCourse[]` | Orarul editabil pentru Facultatea de Construcții (zi, interval, tip `curs/laborator/proiect/examen`, `mandatory`, `completedSessions`) |
| `deepWorkSessions` | `DeepWorkSession[]` | Sesiuni focus (`fotografie`, `qa`, `facultate`, `business`, `altele`, `durationMin`, `goal`) |
| `outreachContacts` | `OutreachContact[]` | Pipeline CRM local Iași + QA (`de_contactat` → `contactat` → `discutie` → `oferta` → `rezervat` / `refuzat`, valoare estimată RON) |
| `financialEntries` | `FinancialEntry[]` | Intrări financiare (`venit_foto`, `venit_qa`, `venit_altul`, `economii_casa`) |
| `measurements` | `BodyMeasurement[]` | Măsurători bi-săptămânale & analize (`weightKg`, `waistCm`, `ldlCholesterol`, `totalCholesterol`, `hdlCholesterol`, `triglycerides`, `energyAvg`, poze private față/profil) |
| `memories` | `ChronicleMemory[]` | Cronologia vieții + milestone-uri generate automat (`date`, `title`, `location`, `category`, `body`, `photoDataUrl`, `kmTraveled`, `autoGenerated`) |

### 4.2. Persistența Duală (Offline-First + Cloud)

1. **IndexedDB (`cronica-lifetime-db`, store `kv`, cheia `cronica_state_v1`)**
   - Stocarea principală pe dispozitiv; suportă sute de MB (esențial pentru pozele atașate în Cronologie și Măsurători).
2. **Compresie automată a fotografiilor (`compressImageFile` în `src/lib/storage.ts`)**
   - Orice poză încărcată din telefon/PC este redimensionată client-side la maxim `960px` (sau `900px` în module) și comprimată JPEG la calitate `0.78` (~70–150 KB/poză).
3. **Oglindă `localStorage` (`cronica_state_fallback_v1`)**
   - Salvată ca siguranță secundară. Dacă spațiul de ~5 MB al `localStorage` este depășit din cauza pozelor, codul prinde excepția și salvează automat o variantă *lite* fără câmpurile `photoDataUrl` / `photoFrontDataUrl` / `photoSideDataUrl` (păstrând pozele intacte în IndexedDB).
4. **Supabase Cloud Sync (`pullCloudState` / `pushCloudState`)**
   - **La autentificare:** descarcă `cronica_profiles.state_snapshot`. Compară `lastUpdatedAt` (strategie *Last-Write-Wins*): dacă versiunea cloud este mai nouă, suprascrie localul; altfel împinge starea locală în cloud.
   - **La editare:** fiecare modificare declanșează un `setTimeout` de `1500 ms` (debounce) urmat de `upsert` în `cronica_profiles`.
5. **Schema PostgreSQL (`supabase/schema.sql`)**
   - Definește toate cele **10 tabele normalizate** (`cronica_profiles`, `daily_logs`, `workouts`, `books`, `reading_sessions`, `deep_work_sessions`, `outreach_contacts`, `financial_entries`, `body_measurements`, `chronicle_memories`), 10 indexuri compuse `(user_id, *_date desc)`, **Row Level Security** strict pe fiecare tabelă (`TO authenticated` + `(select auth.uid()) = user_id` pe `SELECT`, `INSERT`, `UPDATE` cu `WITH CHECK`, și `DELETE`) și bucket-ul privat `cronica-photos` cu politici pe primul segment al căii (`(storage.foldername(name))[1] = (select auth.uid())::text`).
   - **Important pentru v2.0:** în `v1.0`, sync-ul scrie snapshot-ul complet în `cronica_profiles.state_snapshot` (simplu, atomic, zero conflicte parțiale). Celelalte 9 tabele normalizate și bucket-ul `cronica-photos` sunt deja create și securizate în `schema.sql`, pregătite pentru trecerea la sincronizare granulară pe rânduri și upload de poze în Storage.

---

## 5. Motorul de Joc & Formulele Exacte (`src/engine/cityEngine.ts`)

### 5.1. Curba Logaritmică de Niveluri (Nivel 1 → Nivel 10)

Progresia este calibrată să ofere tracțiune rapidă în primele 30 de zile (Challenge) și să rămână motivantă timp de 3–5 ani:

| Nivel | Prag XP (`LEVEL_XP_THRESHOLDS`) | Titlu Citadelă (`TOWN_HALL_TITLES`) | Orizont realist |
| :---: | :---: | --- | --- |
| 1 | `0` | Coliba din Poiană | Ziua 1 |
| 2 | `120` | Cătunul Alpin | Săptămâna 1 |
| 3 | `340` | Satul Înfloritor | Săptămânile 2–4 |
| 4 | `720` | Târgul Fortificat | Luni 1.5–2 |
| 5 | `1.350` | Cetatea de Piatră | Luni 3–4 |
| 6 | `2.300` | Cetatea Seniorială | Luni 6–7 |
| 7 | `3.700` | Orașul Liber | Anul 1 (Dec 2027) |
| 8 | `5.700` | Bastionul Carpaților | ~1.5 ani |
| 9 | `8.500` | Metropola Montană | ~2.5 ani |
| 10 | `12.500` | Capitala Imperială | 3–5 ani |

**Maparea Nivel → Tier Vizual (Sprite):**
- Nivel `1–2` → `visualTier = 1`
- Nivel `3–4` → `visualTier = 2`
- Nivel `5–10` → `visualTier = 3` (suprascris temporar dacă `profile.previewTierOverride` este activat în Setări)

**Cele 4 Etape ale Șantierului (pe baza procentului spre nivelul următor):**
- `0% – 24%` → `stage 0`: Țăruși, piatră & plan de șantier
- `25% – 49%` → `stage 1`: Schele de lemn ridicate
- `50% – 74%` → `stage 2`: Zidărie nouă în construcție
- `75% – 99%` → `stage 3`: Acoperiș & finisaje finale (+ iconiță ciocan pe bara de navigare)

### 5.2. Formulele Celor 4 Resurse Reale

Toate resursele sunt recalculate din istoricul complet (nu pot fi falsificate):

$$\text{Lemn} = \text{habitWood} + \left\lfloor \frac{\text{totalWaterMl}}{500} \right\rfloor \times 3 + \text{sleepCount} \times 10$$

$$\text{Piatră} = \text{habitStone} + \text{totalWorkouts} \times 35 + \left\lfloor \frac{\text{totalTonnageKg}}{500} \right\rfloor \times 8 + \text{round}(\text{totalKmWalked} \times 5)$$

$$\text{Aur} = \text{habitGold} + \text{round}(\text{totalDeepWorkMin} \times 0.45) + \text{totalOutreachSent} \times 12 + \left\lfloor \frac{\text{totalIncomeRon}}{100} \right\rfloor \times 6 + \text{facultySessions} \times 10$$

$$\text{Pergamente} = \text{habitScrolls} + \text{round}(\text{totalPagesRead} \times 1.4) + \text{totalBooksFinished} \times 90 + \text{facultySessions} \times 6$$

**Recompensele zilnice ale celor 11 obiceiuri (`DAILY_HABITS`):**
- Lemn: `water_morning` (+8), `airplane_morning` (+12), `menu_respected` (+15), `no_junk` (+15), `water_full` (+12), `phone_away_evening` (+14), `evening_skincare` (+10)
- Piatră: `back_routine` (+14), `workout_cardio` (+22)
- Aur: `deep_work` (+25)
- Pergamente: `reading_15min` (+15)

### 5.3. Formulele XP ale Celor 7 Clădiri

| Clădire | Formula XP | Mecanism special |
| --- | --- | --- |
| **Biblioteca** | `pages * 1.6 + booksFinished * 120 + facultySessions * 14 + habitScrolls * 0.5` | Hint real în pagini rămase (`(nextXp - xp) / 1.6`) |
| **Cazarma & Arena** | `workouts * 55 + tonnageKg * 0.018 + kmWalked * 8 + backDays * 18` | Hint în antrenamente rămase (`(nextXp - xp) / 65`) |
| **Ghilda & Trezoreria** | `deepWorkMin * 0.65 + outreach * 16 + contracts * 140 + incomeRon * 0.04 + savingsRon * 0.02` | Hint în ore Deep Work rămase |
| **Grădina Apotecarului** | `cleanDietDays * 34 + waterLiters * 7 + totalGregerChecked * 3` | `cleanDietDays` acordă `+1` pentru ambele obiceiuri de meniu sau `+0.5` pentru unul |
| **Turnul cu Ceas** | `sleepCount * 22 + nights>=7.5h * 20 + detoxDays * 20 + skincareDays * 14` | Bonus semnificativ la nopți cu minim 7.5h somn |
| **Piața Cronicilor** | `memories * 28 + measurements * 40 + daysLogged * 16 + bestStreak * 14` | Crește natural pe măsură ce arhivezi viața |
| **Citadela (Town Hall)** | `combinedXp = (sum of 6 building XPs) / 4.8` | **Regula de echilibru:** `townHallLevel <= min(6 sub-clădiri) + 1`. Dacă XP-ul trece peste prag, bara rămâne la `99%` cu indicatorul lacăt și îți spune exact ce clădire trebuie ridicată! |

### 5.4. Drumuri, Ziduri, Populație, Streak, Ceață & Tenis

- **Zi Reușită (`isDaySuccessful`):**
  - În **Plan A**: minim `6 / 11` obiceiuri bifate.
  - În **Plan B (Zi grea)**: minim `3 / 11` obiceiuri bifate (păstrează streak-ul viu!).
- **Ceața Liniștită (`hasMist`):** apare exclusiv dacă există cel puțin o zi înregistrată în istoric (`firstLoggedDate`) și lipsesc `>= 2` zile consecutive *după* `firstLoggedDate`. Nu scade niciodată nivelul clădirilor și dispare imediat ce bifezi ziua curentă.
- **Drumuri (`roadTier`):** `1` (potecă pământ la TH 1), `2` (piatră cubică la TH 2–3), `3` (piatră + felinare calde aprinse la TH 4+).
- **Ziduri (`wallTier`):** `0` (fără), `1` (gard de lemn: `bestStreak >= 5` sau `TH >= 2`), `2` (palisadă: `bestStreak >= 14` sau `TH >= 3`), `3` (zid de piatră: `bestStreak >= 30` sau `TH >= 4`).
- **Populație:** `1 + (TH - 1) * 5 + sum((subLevel - 1) * 2) + min(20, bestStreak)`.
- **Pregătire Revenire la Tenis (`tennisReadinessPercent`):**
  - `60%` din scor: `min(60, (painFreeLowerWorkouts / 32) * 60)` (~4 luni × 2 sesiuni Lower/săpt. fără dureri în rotulă).
  - `40%` din scor: `min(40, (weightLostKg / (startKg - targetKg)) * 40)`.
- **Atmosfera Iași (`resolveAtmosphere`, fus orar `Europe/Bucharest`):**
  - `05:00–07:59` → `dawn` (Răsărit)
  - `08:00–16:59` → `day` (Zi Alpină)
  - `17:00–19:59` → `golden` (Lumină de Apus + felinare pornite)
  - `20:00–04:59` → `night` (Noapte cu felinare + licurici animați)

### 5.5. Cele 12 Monumente (Achievement-uri Reale)

| ID | Titlu | Condiție reală de deblocare |
| --- | --- | --- |
| `streak_7` | Prima Săptămână de Fier | `bestStreak >= 7` |
| `challenge_30` | Cuceritorul celor 30 de Zile | `challengeDaysCompleted >= 26` |
| `tonnage_10t` | Fierarul Cetății (10 Tone) | `totalTonnageKg >= 10.000` |
| `tonnage_100t` | Titanul Arenei (100 Tone) | `totalTonnageKg >= 100.000` |
| `back_30` | Coloană de Oțel | `backRoutineDays >= 30` |
| `first_book` | Prima Carte din 2027 | `totalBooksFinished >= 1` |
| `pages_1000` | Cărturarul din Turn | `totalPagesRead >= 1.000` |
| `water_100l` | Izvorul Limpede | `totalWaterMl >= 100.000` (100 L) |
| `outreach_50` | Solul din Iași | `totalOutreachSent >= 50` |
| `first_contract` | Primul Contract al Ghildei | `bookedContracts >= 1` |
| `deep_work_50h` | Meșterul Focusului | `totalDeepWorkHours >= 50` |
| `sleep_detox_14` | Paznicul Nopții | `detoxDays >= 14` |

---

## 6. Harta Izometrică & Pipeline-ul de Asset-uri Grafice

### 6.1. Sistemul de Coordonate & Stratificare (`IsometricMap.tsx`)

Harta operează într-un spațiu fix de `1920 × 1080` transformat GPU (`translate3d(...) scale(...)`). Cele 6 straturi de randare (de jos în sus):
1. **Teren pictat** (`terrain-valley.webp`) cu filtru CSS adaptat atmosferei.
2. **SVG Ambiental (`viewBox="0 0 1920 1080"`)**: reflexii pârâu, poteci pietruite (`roadTier >= 2`), felinare de drum cu `<radialGradient id="lanternSoftGlow">` (`roadTier >= 3`), gard/palisadă/zid (`wallTier >= 1`) și săteni animați prin `<animateTransform>` pe 8 rute reale ale potecilor.
3. **Cele 7 clădiri** desenate în ordinea adâncimii `Y` (`BUILDING_DRAW_ORDER`: `citadel`, `library`, `clocktower`, `chronicle`, `apothecary`, `barracks`, `guild`), fiecare având umbră de contact, aură de felinar la apus/noapte, fum animat la horn, sprite `.webp`, overlay SVG de șantier în 4 etape (`ConstructionOverlay`), etichetă compactă + mini-bară de progres și toast-uri plutitoare (`animate-resource-pop`).
4. **Spălare atmosferică** (gradient CSS pe toată valea).
5. **Licurici de noapte** (`atmosphere === 'night'`).
6. **Ceață liniștită** (`city.hasMist === true`).

### 6.2. Coordonatele Exacte ale Celor 7 Clădiri (`src/data/buildingAssets.ts`)

| Clădire | `xPct` | `yPct` | Lățime T1 / T2 / T3 (% din 1920px) | Sprite T1 / T2 / T3 actual |
| --- | :---: | :---: | :---: | --- |
| `citadel` | `49.5%` | `35.5%` | `12.8 / 14.2 / 15.2` | `citadel-t1` / `citadel-t2` / `citadel-t3` (complet 3/3) |
| `library` | `26.5%` | `41.0%` | `12.4 / 13.4 / 14.2` | `library-t1` / `library-t2` / `library-t3` (complet 3/3) |
| `clocktower` | `74.5%` | `38.5%` | `10.6 / 11.4 / 12.2` | `clocktower-t1` (T2 & T3 reutilizează T1 temporar) |
| `chronicle` | `49.0%` | `58.0%` | `12.2 / 13.2 / 14.2` | `chronicle-t2` / `chronicle-t2` / `chronicle-t3` (T1 reutilizează T2) |
| `barracks` | `25.5%` | `70.5%` | `12.6 / 13.6 / 14.6` | `barracks-t2` / `barracks-t2` / `barracks-t3` (T1 reutilizează T2) |
| `apothecary` | `74.5%` | `68.5%` | `12.0 / 13.8 / 14.6` | `apothecary-t1` / `apothecary-t2` / `apothecary-t3` (complet 3/3) |
| `guild` | `49.5%` | `82.0%` | `12.4 / 13.2 / 13.8` | `guild-t1` (T2 & T3 reutilizează T1 temporar) |

### 6.3. Pipeline-ul de Procesare Sprite-uri (`scripts/process-assets.mjs`)

Scriptul folosește `sharp` pentru a transforma ilustrațiile generate pe fundal alb pur (`#FFFFFF`) în sprite-uri `.webp` curate:
1. Redimensionează la max `640×640` în buffer raw RGBA.
2. Rulează un **BFS flood-fill din toate cele 4 margini** pe pixelii aproape albi (`min(R,G,B) > 228` și `max - min < 24`) — astfel albul din interiorul clădirilor (zidărie caldă, ferestre, fum) rămâne 100% intact.
3. Aplică **anti-halo feathering** pe conturul adiacent fundalului (decontaminare ușoară caldă pe pixelii luminoși `lum > 200`).
4. Decupează marginile transparente cu `trim({ threshold: 10 })`, adaugă `8px` padding uniform și salvează `.webp` (`quality: 88, alphaQuality: 92`).

---

## 7. Side-Effect-uri Automate & Interacțiuni Inteligente (`CronicaContext.tsx`)

Pentru a reduce fricțiunea zilnică pe telefon, mai multe acțiuni se leagă automat între module:

- **Hidratare (`addWater`):** atingerea a `>= 500 ml` bifează automat obiceiul `1 (water_morning)`, iar `>= 2500 ml` bifează automat obiceiul `6 (water_full)`. Invers, bifarea obiceiului `1` sau `6` urcă automat contorul de apă la `500 ml` / `2500 ml` dacă era mai mic.
- **Mese (`toggleMealCompleted`):** bifarea a `>= 3` mese din planul zilei bifează automat obiceiul `4 (menu_respected)`.
- **Antrenamente (`addWorkout`):** salvarea unui antrenament bifează automat obiceiul `7 (workout_cardio)`, iar `back_only` bifează obiceiul `2 (back_routine)`. La exerciții, dacă toate seriile ating limita superioară de repetări (`reps >= spec.repsMax`), se setează `readyToProgress = true`, iar la sesiunea următoare aplicația pre-completează automat greutatea cu **`+2 kg`** și afișează badge-ul `+1–2 kg recomandat`!
- **Lectură (`logReadingSession`):** actualizează `currentPage` pe carte, bifează automat obiceiul `11 (reading_15min)`, iar când `currentPage >= totalPages` schimbă statusul cărții în `finished` și creează automat un milestone în **Piața Cronicilor**.
- **Deep Work (`addDeepWorkSession`):** acumularea a `>= 20 min` într-o zi bifează automat obiceiul `8 (deep_work)` (acoperind atât Plan B `20m`, cât și Plan A `90m`).
- **Level-Up Automat:** efectul din `CronicaContext` compară nivelurile curente cu `prevLevelsRef`; la orice creștere de nivel, lansează un toast auriu deasupra clădirii și înscrie evenimentul datat în `memories`.

---

## 8. Responsive Portrait / Landscape & Design System

- **Paletă (`src/index.css`):** Pergament cald (`#F6F1E5`, `#EFE7D6`, border `#D8CAB0`), cerneală nuc închis (`#2C241E`), bronz auriu (`#A97A38`), verde brad alpin (`#355E43`), teracotă (`#B65F36`), ardezie montană (`#446072`), lemn închis HUD (`#211A15` cu `backdrop-filter: blur(12px)`).
- **Adaptare Orientare (Tailwind `landscape:`):**
  - **Portrait (telefon vertical):** Navigare tip **Bottom Dock** jos (7 butoane compacte), buton `Check-in Azi` sub badge-ul orașului, panoul clădirii se deschide ca **Bottom Sheet** (`max-h-[86dvh]`, fundal subtil estompat).
  - **Landscape (telefon rotit orizontal / desktop):** Navigare tip **Left Rail** vertical care începe sub header (`landscape:top-16`), panoul clădirii se deschide ca **Side Panel dreapta (`440px`, max `54vw`)**, iar harta din stânga rămâne **complet clară (fără blur)** și interactivă!
  - Camera hărții (`fitCamera`) ascultă `resize` și `orientationchange`, recalibrând zoom-ul la `1.12×` (Portrait) vs `1.03×` (Landscape).

---

## 9. Build, Performanță & Deploy (Render + Supabase)

### Chunk-uri de producție (`vite.config.ts`)
- `index.css` (~10.7 kB gzip)
- `icons` (`lucide-react`, ~9.8 kB gzip)
- `supabase` (`@supabase/supabase-js`, ~30 kB gzip)
- `index` (codul aplicației + React, ~108 kB gzip)
- `charts` (`recharts`, ~113 kB gzip)

### Deploy pe Render (Static Site Gratuit)
1. Push pe GitHub (folderul conține deja `render.yaml` și `.gitignore`).
2. În Render → **New + → Static Site** (sau **Blueprint**).
3. Build command: `npm install && npm run build`, Publish dir: `dist`.
4. (Opțional pentru Cloud Sync pe viață) Rulează `supabase/schema.sql` în Supabase SQL Editor și setează `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` în Render → Environment Variables.

> **Atenție Windows local:** pe sistemul curent PowerShell blochează scripturile `.ps1` (ExecutionPolicy), deci rulează comenzile cu `npm.cmd run dev`, `npm.cmd run build` sau `npx.cmd vite preview`.

---

## 10. Ghid Practic de Extindere (Rețete pentru Versiunile Viitoare)

### Rețeta A — Cum adaugi cele 6 sprite-uri de clădiri lipsă (sau Tier 4–5)
1. Generează/plasează imaginile pe fundal alb pur (`barracks_t1`, `guild_t2`, `guild_t3`, `clocktower_t2`, `clocktower_t3`, `chronicle_t1`) și rulează `node scripts/process-assets.mjs` (actualizează `ARTIFACT_DIR` din script spre folderul sursă).
2. Actualizează căile în `src/data/buildingAssets.ts` în obiectul `BUILDING_PLACEMENTS[id].sprites`.

### Rețeta B — Cum adaugi un obicei nou sau modifici meniul/antrenamentele
- **Obicei nou:** adaugă ID-ul în union-ul `HabitId` (`src/types/cronica.ts`), adaugă obiectul în `DAILY_HABITS` (`src/data/biblia2027.ts`) și adaugă mesajul de toast în `mapReward` (`src/context/CronicaContext.tsx`).
- **Exercițiu / Meniu nou:** editează direct `WORKOUT_TEMPLATES`, `WEEKLY_MEAL_PLAN` sau `WEEKLY_SHOPPING_LIST` în `src/data/biblia2027.ts` — UI-ul se actualizează automat.

### Rețeta C — Cum adaugi o a 8-a clădire sau zone noi de hartă (TH 6–10)
1. Adaugă noul ID în `BuildingId` (`src/types/cronica.ts`).
2. Adaugă poziția și sprite-urile în `BUILDING_PLACEMENTS` + `BUILDING_DRAW_ORDER` (`src/data/buildingAssets.ts`).
3. Adaugă formula XP + obiectul în `buildings` din `computeCityState` (`src/engine/cityEngine.ts`).
4. Creează componenta modulului în `src/components/modules/` și leag-o în `switch` din `BuildingSheet.tsx` + `NAV_ITEMS` din `App.tsx`.

### Rețeta D — Trecerea la Sync Relațional Granular + Supabase Storage (v2.0)
- În prezent, `pushCloudState` salvează tot `CronicaState` în `cronica_profiles.state_snapshot`.
- Când acumulezi sute de poze în Cronologie/Măsurători:
  1. Încarcă imaginile din `compressImageFile` direct în bucket-ul `cronica-photos` (`sb.storage.from('cronica-photos').upload(`${userId}/${id}.jpg`, blob, { upsert: true })`) și salvează doar calea + URL semnat în loc de base64.
  2. Sincronizează tabelele individuale din `supabase/schema.sql` (`daily_logs`, `workouts`, `reading_sessions`, etc.) ca să poți rula interogări SQL complexe și rapoarte multi-anuale direct din Postgres.

### Rețeta E — Idei de Impact Mare pentru `v1.5`
- **Service Worker (`vite-plugin-pwa`)** pentru funcționare 100% offline pe telefon chiar fără internet (când ești pe munte sau la sală) + buton nativ „Instalează aplicația”.
- **Export vizual Life Wrapped** (`html-to-image`) ca să salvezi cardul „Cronica Anului” ca imagine în Google Photos.
- **Import Google Maps Timeline / GPX** pentru a aduce automat kilometrii parcurși și locurile vizitate direct în Piața Cronicilor.
- **Grafice comparative pe luni / ani** (calorii, medie somn, progres greutăți per exercițiu individual: e.g. evoluție Ramat 1 braț `16 kg -> 28 kg`).
- **Remindere blânde** la 06:00 (apă + spate) și 21:30 (telefon la încărcat + carte).

---

## 11. Limitări Curente Cunoscute (`v1.0`)

1. **Sync Cloud prin JSONB Snapshot:** simplu și fiabil pentru un singur utilizator, dar dacă editezi simultan offline pe două dispozitive fără sincronizare, câștigă ultima salvare (`lastUpdatedAt`).
2. **Stocare poze în `state_snapshot` (base64 comprimat):** ideal pentru zeci/sute de poze (~100 KB/poză), dar peste ~300–500 de poze merită activat upload-ul în bucket-ul `cronica-photos` (deja configurat în `supabase/schema.sql`).
3. **6 sprite-uri de nivel intermediar/superior reutilizate temporar:** `barracks-t1`, `chronicle-t1`, `guild-t2/t3` și `clocktower-t2/t3` folosesc sprite-urile picturale existente până la generarea/adăugarea variantelor dedicate.
## 12. Noutăți Arhitecturale `v2.0` — Active City Builder

În `v2.0`, aplicația a evoluat de la 7 clădiri fixe și resurse pasive la un **City Builder activ complet**:

- **Economie Activă (`src/engine/cityEngine.ts`):** `resources = max(0, resourcesProduced - resourcesSpent)`. Soldul din HUD se scade real la construcția pe sloturi sau la expediția pe districte; demolarea unei construcții returnează 100% din resurse (permite reorganizarea liberă a orașului).
- **Catalog 16 Construcții & 28 Sloturi (`src/data/cityBuilderCatalog.ts` + `src/components/CityBuilderArt.tsx`):**
  - **4 Clădiri Secundare Funcționale** (unice, clickable pe hartă, deschid [SecondaryBuildingSheet.tsx](file:///c:/Users/LENOVO/OneDrive/Documents/Aplicatie%20pers/src/components/SecondaryBuildingSheet.tsx)):
    1. **Fierăria (`blacksmith`)** → Recorduri Personale (PR-uri + 1RM estimat) calculate automat din `state.workouts`.
    2. **Atelierul Foto (`photo_studio`)** → Manager Pachete Foto Iași (editabile) + Galerie Portofoliu cu compresie imagini.
    3. **Moara de Apă (`watermill`)** → Analizor Hidratare pe 28 de zile (heatmap + medie L/zi).
    4. **Terenul de Tenis (`tennis_court`)** → Deblocabil exclusiv când `tennisReadinessPercent >= 50%`; deschide Jurnalul de Tenis.
  - **5 Fortificații & Infrastructură:** Zid de Piatră, Poartă de Piatră, Turn de Pază, Punte de Piatră, Căsuță de Sătean (`+3` populație).
  - **7 Natură & Decor:** Felinar de Fier Forjat (luminează la Apus/Noapte), Cireș Înflorit, Pâlc de Brazi, Livadă Alpină, Bancă & Flori, Fântână de Piatră, Monument al Cronicii.
- **4 Districte cu Fog of War:** Poiana Centrală (`TH 1`, 10 sloturi) → Cartierul de Est peste Râu (`TH 4`, 6 sloturi) → Dealul Citadelei & Pădurea Nordică (`TH 6`, 6 sloturi) → Centura Capitalei Imperiale (`TH 9`, 6 sloturi). Modal dedicat de expediție în [BuildCatalogModal.tsx](file:///c:/Users/LENOVO/OneDrive/Documents/Aplicatie%20pers/src/components/BuildCatalogModal.tsx).
- **4 Anotimpuri Reale (`resolveSeason`):** `spring` (petale de cireș), `summer`, `autumn` (tonuri arămii + frunze), `winter` (zăpadă pe acoperișuri + ninsoare + fum mai bogat la hornuri) — sincronizate cu data calendaristică sau selectabile manual în Setări.
- **City Timelapse (`src/components/TimelapseBar.tsx` + `computeCityState(state, asOfDate)`):** motorul filtrează determinist întreg istoricul până la `asOfDate` (inclusiv construcțiile după `builtAtDate` și anotimpul lunii respective). Include și modul **Proiecție 1 An (Demo)** ca să poți rula imediat o animație completă de 10 secunde prin toate cele 4 anotimpuri.

## 13. Noutăți Arhitecturale `v2.5` — Arhiva Vieții Tale (Piața Cronicilor)

- **Insights Engine (`src/engine/insightsEngine.ts` + `InsightsView.tsx`):** rulează 6 corelații statistice automate pe `dailyLogs`, `deepWorkSessions`, `workouts` și `readingSessions` (somn ≥ 7.5h vs < 6.5h → Deep Work, rutină dimineață → energie, antrenament → energie, detox 21:30 → lectură & somn, hidratare ≥ 2.5L → obiceiuri %, profil pe cele 7 zile ale săptămânii) + mod de previzualizare pe 60 zile.
- **Time Machine (`src/components/chronicle/TimeMachineView.tsx`):** calendar lunar cu indicatori pe categorii, căutare globală în toate modulele, salt rapid `-1 An` / `Zi Aleatorie` și **Capsula Zilei** (combină `computeCityState(state, selectedDate, true)` cu obiceiuri, antrenamente, lectură, Deep Work, finanțe, poze și călătorii din ziua respectivă).
- **Harta Lumii Reale (`src/lib/geoParser.ts` + `WorldMapView.tsx`):** parser 100% client-side pentru **Google Maps Timeline JSON** (`semanticSegments`, `timelineObjects`, `locations`) și **GPX XML** (cu calcul exact Haversine și inferență oraș), hartă cartografică SVG offline cu trasee GPS + pini de orașe și integrare directă în Time Machine & Wrapped.
- **Life Wrapped Exportabil (`src/components/chronicle/LifeWrappedDeck.tsx`):** deck interactiv cu **7 slide-uri** (selector All-Time / Anual / Lunar) + export PNG la rezoluție `2×` prin `html-to-image` (`toPng`).

## 14. Noutăți Arhitecturale `v3.0` — Campanii, Skill Tree & Baze de Date Adânci

- **Campanii / Quests & Monumente Unice (`src/engine/campaignsEngine.ts`, `CampaignsView.tsx`, `IsometricMap.tsx`):** 3 Campanii Legendare calculate din date reale (*Inimă Curată* 90z → `Apeductul Inimii`, *Primii 5 Clienți Foto* → `Arcul Ghildei din Iași`, *Înapoi pe Teren* → `Trofeul de Zgură` + Terenul de Tenis) + creare Campanii Personalizate cu milestone-uri proprii. La finalizare (sau în preview Capitala T3), monumentele apar direct pe hartă.
- **Cazarma Deep Analytics (`src/engine/barracksAnalytics.ts` + tab `Skill & PR`):** Skill Tree pe 4 ramuri (*Tras & Postură*, *Picioare & Rotulă*, *Împins & Umeri*, *Coloană, Core & Cardio*), grafice Recharts per exercițiu (`maxWeightKg` + 1RM estimat Epley), detectare automată de PR la salvarea antrenamentului (toast + milestone + badge `PR!`), distribuție volum pe 5 grupe musculare și raport live **Tras/Împins**.
- **Biblioteca Goodreads (`LibraryModule.tsx`):** statusuri filtrabile (`De citit`, `În curs`, `Terminată`), rating `1–5` stele, predicție automată a datei de finalizare pe baza ritmului real din ultimele 30 de zile (`pagini/zi`), notițe pe capitole, citate favorite cu căutare globală (tab `Citate`) și Skill Tree pe 3 ramuri.
- **Ghilda Mini-ERP (`GuildModule.tsx`):** încasări pe categorii + cheltuieli echipament/operaționale cu referință factură, **Profit Net**, grafic pe categorii, pâlnie live de conversie outreach (`mesaje → discuții/oferte % → contracte semnate %` + valoare pipeline) și Skill Tree pe 3 ramuri.

## 15. Noutăți Arhitecturale `v4.0` — Lifetime Hardening (Sync pe Rând, Poze Binare & Migrări)

Pentru a susține ani de zile de utilizare continuă fără pierderi de date sau încetiniri pe mobil, `v4.0` a eliminat complet cele 3 puncte sensibile din `v1.0`:

1. **Sync Relațional Granular pe Rând + Offline Outbox (`supabase/schema.sql`, `src/lib/idb.ts`, `src/lib/outboxSync.ts`):**
   - S-a eliminat coloana monolitică `state_snapshot` (JSONB) și strategia Last-Write-Wins.
   - Baza de date PostgreSQL are acum **17 tabele normalizate** cu `updated_at timestamptz`, `deleted_at timestamptz` (soft-delete tombstones), indecși compoziți `(user_id, updated_at desc)` și politici stricte RLS (`TO authenticated` + `(select auth.uid()) = user_id` + `WITH CHECK`).
   - În browser, **IndexedDB v2** (`cronica-lifetime-db`) are 4 store-uri dedicate: `kv` (starea structurată fără Base64), `photos` (Blob-uri JPEG), `outbox` (coadă persistentă de mutații pe rând cu deduplicare `table:recordKey`) și `sync_meta` (cursorul incremental `lastPullCursor`).
   - **Merge fără suprascriere (`mergeDailyLogs` & `mergeUserProfiles`):** dacă bifezi dimineața pe telefon și uiți tab-ul deschis pe laptop, la sincronizare se face **pull incremental → merge per câmp/obicei + `Math.max` la apă + reuniune liste → push al rândului fuzionat**. Se redeclanșează automat la conectare, reconectare (`online`) și revenire pe tab (`visibilitychange`).
2. **Stocare Binară pentru Poze (`src/lib/photoStore.ts` + `src/components/CronicaPhoto.tsx`):**
   - Pozele din *Jurnal Foto*, *Măsurători Corp* și *Atelierul Foto* nu mai intră ca Base64 în JSON state — sunt comprimate ca **Blob JPEG binar** în store-ul IndexedDB `photos` (~33% mai mici, acces 100% offline) și urcate automat în bucket-ul privat Supabase Storage `cronica-photos/${userId}/${photoPath}`.
   - În `CronicaState` și PostgreSQL se salvează exclusiv calea ușoară `photoPath` / `photoFrontPath` / `photoSidePath`, menținând JSON-ul de stare la câțiva KB chiar și după mii de fotografii!
3. **Versionare Formală `schemaVersion` & Migrări Automate (`src/lib/migrations.ts`):**
   - `CronicaState` include `schemaVersion: 4` și `migrationHistory`.
   - La pornire și la importul oricărui backup JSON (v1, v2, v3 sau v4), `migrateCronicaState` rulează secvențial și idempotent upgrade-ul `v1 → v2 → v3 → v4`, adaugă `updatedAt` pe înregistrările vechi și **extrage automat orice poză Base64 veche în store-ul binar `photos`** fără să șteargă niciodată istoricul.
   - Modalul **Setări** afișează panoul live **„Sănătatea Bazei de Date (v4)”** (`Schema v4`, rânduri în `Outbox`, poze & MB în cache binar, dimensiune `State JSON` în KB și istoricul migrărilor).

## 16. Noutăți Arhitecturale `v5.0` — Cronicarul Narativ, Săteni Vii, Taverna & Capsule ale Timpului

- **Cronicarul Orașului (`src/engine/chroniclerEngine.ts` + `NarrativeChronicleView.tsx`):** generează determinist capitole săptămânale și lunare în stil jurnal de călătorie Frieren (*„La X zile de la plecarea din poiană...”*) direct din datele reale (tonaj, PR-uri, pagini, Deep Work, apă, greutate, construcții, amintiri și experiențe din Tavernă), cu posibilitate de însemnare personală (`profile.chroniclePostscripts`) și previzualizare pe 2 luni.
- **Săteni Vii cu Dialoguri Reale (`src/engine/villagerDialogueEngine.ts` + `IsometricMap.tsx`):** 8 săteni cu roluri medievale (*Apotecarul Radu*, *Fierarul Ion*, *Bibliotecara Elena*, *Hangița Maria*, *Negustorul Andrei*, *Cronicarul Petru*, *Străjerul Matei*, *Meșterul Vlad*) se plimbă interactiv pe ulițele văii; la click se opresc cu halou auriu și afișează o replică generată live din datele zilei + buton direct spre modulul relevant.
- **Taverna & Pavilionul de Cultură (`TavernaView.tsx`, `TavernaSheet.tsx`):** jurnal complet pentru filme, seriale, restaurante/cafenele, jocuri video, ieșiri și vacanțe (cu rating 1–5★, *cu cine*, locație, review și poze stocate binar în `photoStore`). Integrat automat în **Time Machine** (căutare + punct violet pe calendar + Capsula Zilei), **Cronicar** și al 8-lea slide **Life Wrapped PNG**.
- **„În ziua asta, acum...” & Scrisori Sigilate cu Ceară (`OnThisDayWidget.tsx`, `TimeCapsulesView.tsx`):**
  - Card discret pe hartă care scanează automat aniversări din trecut (`1 an`, `6 luni`, `3 luni`, `1 lună`, `1 săptămână`) și semnalează când o scrisoare sigilată e gata de deschis.
  - Sistem complet de scrisori către viitor cu 4 culori de sigiliu de ceară, amprentă automată a zilei (*TH, greutate, streak, pagini*), animație de rupere a sigiliului (`animate-wax-crack` + `animate-parchment-unfold`) și comparație *„Tu atunci vs. Tu acum”*.
- **Schema `v5` & Sync 19 Tabele:** `supabase/schema.sql`, `migrations.ts` (`CURRENT_SCHEMA_VERSION = 5`) și `outboxSync.ts` includ tabelele normalizate `cultural_experiences` și `time_capsules` cu RLS strict și sincronizare granulară pe rând.

## 17. Noutăți Arhitecturale `v6.0` — Antrenor Activ, Plan 1 An Editabil & Cronometru Live de Lectură

- **Ceas & Dată Live în HUD (`src/components/LiveClockPill.tsx`):** ceas/dată live actualizate la secundă (Desktop/Landscape centrat sus, Portrait compact), cu iconiță dinamică după momentul zilei și click direct spre *Turnul cu Ceas*.
- **Antrenor Activ pe 1 An & Plan Complet Editabil (`src/engine/fitnessCoachEngine.ts`, `FitnessPlanEditor.tsx`, `BarracksModule.tsx`):**
  - **52 Săptămâni / 5 Faze** (*Fundație* S1–4 cu Split Squat 0 kg pt. rotule → *Hipertrofie* S5–12 → *Forță & Tenis* S13–24 → *Atletic* S25–36 → *Longevitate* S37–52) + **Deload automat (-15% greutăți)** în săptămânile `8, 16, 24, 32, 40, 48`.
  - **3 Preset-uri instant** (*Biblia 2027*, *Sesiune 3 Zile*, *Atletic & Tenis*), orar Luni–Duminică editabil și personalizare completă per exercițiu (serii, repetări, kg start, pauză, adăugare/ștergere) salvate în `profile.fitnessPlan`.
  - **Mod Antrenament Live** (cronometru persistent + auto-Rest Timer cu clopoțel Web Audio `src/lib/chime.ts`) + **Ghid Live 10 Min Spate** (`LiveBackRoutineCoach.tsx`).
- **Cronometru Live de Lectură (`src/components/library/LiveReadingTimer.tsx`):** cronometru persistent (`localStorage`) în *Bibliotecă* — pornești când deschizi cartea, apeși *Termină & Salvează*, treci pagina la care ai ajuns și se salvează automat minutele, paginile citite, viteza (`pag/oră`), progresul cărții și obiceiul `reading_15min`.
- **Antrenori Activi în Citadelă, Apotecar & Turnul cu Ceas:** card „Ce faci chiar acum” + timer **N-am chef (5m)** (`CitadelModule`), **Hydration Pacer + Masă `ACUM` + Înlocuitor de Mese LDL/Digestiv-Safe** (`ApothecaryModule`, salvat în `profile.customMealOverrides`) și **Scara de Somn interactivă (`07:30 → 06:00`)** (`ClocktowerModule`, salvat în `profile.targetWakeTime`).
- **Schema `v6` (`migrations.ts`, `supabase/schema.sql`, `outboxSync.ts`):** upgrade idempotent `v1 → v6` + coloane `fitness_plan`, `custom_meal_overrides`, `target_wake_time` pe `cronica_profiles`.

## 18. Noutăți Arhitecturale `v7.0` — Marea Vale Alpină (`3200×1800`), Artă Picturală Completă & Upgrade Multi-Nivel pentru Construcții

- **Marea Vale Alpină & Zoom Profund (`IsometricMap.tsx`, `terrain-grand-valley.webp`, `buildingAssets.ts`, `cityBuilderCatalog.ts`):**
  - Terenul de bază a fost extins la o panoramă picturală amplă **`terrain-grand-valley.webp` (`2560×1440` redată într-un canvas `3200×1800`)**, cu poieni largi, drumuri ramificate, râu montan cu 2 poduri și creste alpine — oferind spațiu generos și zoom profund până la **5.2×** (`+` / `-` / pinch / scroll wheel non-pasiv `{ passive: false }`).
  - Loturile construibile din City Builder au crescut de la 28 → **40 loturi spațiate** pe cele 4 districte (14 în Poiana Centrală, 10 în Cartierul de Est, 8 pe Terasele Alpine Nordice, 8 în Centura Capitalei Imperiale), cu traseele sătenilor și ancorele monumentelor realiniate pe noua geografie.
- **62 Sprite-uri Picturale Unice `.webp` (100% Artă în Acuarelă, Zero SVG-uri Rudimentare — `CityBuilderArt.tsx`, `IsometricMap.tsx`, `scripts/process-assets.mjs`):**
  - Toate cele 7 clădiri principale × 3 tier-uri au sprite-uri `.webp` transparente unice (**21/21**).
  - Toate cele **16 construcții secundare & decorațiuni** au câte **2 sau 3 niveluri vizuale distincte** pictate în același stil acuarelă + cerneală sepia (**38 sprite-uri `.webp` transparente** decupate și mascate automat cu `sharp` din planșe 2×2 + decupare precisă a golurilor interioare la arcade/zăbrele/coroane).
  - Cele **3 Monumente Unice de Campanie** (*Apeductul Inimii*, *Arcul Ghildei*, *Trofeul de Zgură*) au propriile sprite-uri picturale `.webp`.
- **Upgrade Vizual Multi-Nivel (`Lv 1 → Lv 2 → Lv 3`) & Sync Cloud:**
  - `PlacedConstruction` include `level?: 1 | 2 | 3`, sincronizat în `supabase/schema.sql` (`placed_constructions.level smallint not null default 1 check (level between 1 and 3)`) și `src/lib/outboxSync.ts`.
  - `CronicaContext` expune `upgradeConstruction(slotId)` (calculează costul `getUpgradeCost`, scade din sold, cumulează în `costPaid` pentru rambursare 100% la demolare, adaugă +1 sătean/nivel în `cityEngine.ts` și înregistrează evenimentul în Cronica Orașului).
  - `BuildCatalogModal.tsx` permite previzualizarea interactivă **`L1 / L2 / L3`** direct în catalog și afișează panoul comparativ **Evoluție Vizuală (`Actual → Următor`)** pe loturile construite; `SecondaryBuildingSheet.tsx` include bara rapidă de upgrade direct în header-ul clădirilor funcționale.

## 19. Noutăți Arhitecturale `v8.0` — Telemetrie „Quantified Self” (`Schema v7`, 20 Tabele) & Centrul de Statistici RPG

- **Schema `v7` & 20 Tabele SQL Normalizate (`supabase/schema.sql`, `src/lib/migrations.ts`, `src/lib/outboxSync.ts`):**
  - **14 câmpuri noi de telemetrie pe `daily_logs`:** `mood_score`, `stress_score`, `back_pain_score` (`0–10`), `knee_comfort_score`, `digestion_score`, `screen_time_min`, `steps_count`, `sunlight_min`, `calories_est`, `protein_grams`, `saturated_fat_grams`, `caffeine_cups`, `location_tag`, `day_tags` (cu merge conflict-free per câmp în `mergeDailyLogs`).
  - **8 biomarkeri atletici/clinici noi pe `body_measurements`:** `body_fat_pct`, `chest_cm`, `arm_cm`, `thigh_cm`, `resting_hr`, `blood_pressure_sys`, `blood_pressure_dia`, `glucose_mg_dl`.
  - **Tabel append-only viitor-proof `public.activity_events`:** capturează automat fiecare acțiune reală cu `occurred_at`, `event_date`, `hour_of_day` (`0–23`), `day_of_week` (`1–7`), `category`, `action`, `value_num`, `unit`, `xp_delta`, `meta` (JSONB), cu indecși compoziți `(user_id, updated_at desc)` și `(user_id, event_date desc, category)` + RLS strict pe owner.
- **Motorul Analitic RPG (`src/engine/analyticsEngine.ts`) & Dashboard-ul Grafic (`StatsDashboardView.tsx`, `DailyTelemetryCard.tsx`):**
  - Calcul determinist pe 4 orizonturi (`7z`, `30z`, `90z`, `365z`) cu **comparație automată față de perioada anterioară (`▲/▼ %`)**, **Fișă Caracter RPG pe 6 atribute (`STR/INT/VIT/WIL/GLD/CHA`) + RadarChart**, grafice Recharts multi-serie (Disciplină/XP, Sănătate/Spate/Genunchi/Digestie/Stres, Volum grupat săptămânal/lunar, Corp/Mușchi/LDL, Ritm Luni–Duminică, Harta Orelor Active 24h, Matrice Consistență 12 săptămâni), **Previzualizare Demo 60z** și **Export CSV UTF-8** (zilnic + evenimente raw).

## 20. Noutăți Arhitecturale `v9.0` — Sistem de Remindere & Notificări Zilnice („Clopotul Cetății”, `Schema v8`)

- **Schema `v8`, Migrare & Sync (`src/types/cronica.ts`, `supabase/schema.sql`, `src/lib/migrations.ts`, `src/lib/outboxSync.ts`):**
  - `UserProfile.reminderSettings` (`ReminderSettings`: `enabled`, `browserNotifications`, `inAppBanners`, `soundEnabled`, `quietHoursStart/End`, `streakShieldEnabled`, `rules: ReminderRule[]`) persistat local în IndexedDB și sincronizat granular în `public.cronica_profiles.reminder_settings jsonb` (`CURRENT_SCHEMA_VERSION = 8`, migrare idempotentă `v7 → v8` care inițializează automat cele 9 reguli Biblia 2027).
- **Motor Contextual de Continuitate & Export `.ics` (`src/engine/reminderEngine.ts`):**
  - **9 Reguli Preconfigurate Biblia 2027** (`06:30` Ancora de Dimineață, `10:00` Deep Work L–V, `12:00` Hidratare, `16:30` Antrenament L–V, `19:00` Ultima Masă & 2.5 L Apă, `20:45` **Scut Anti-Rupere Streak**, `21:00` Telemetrie 15s, `21:30` Ancora de Seară & Lectură, Duminică `19:30` Raport Săptămânal RPG) + reguli personalizate editabile.
  - **Auto-tăcere inteligentă (`isRuleSatisfiedToday`):** verifică în timp real starea zilei curente (`dailyLogs`, `workouts`, `readingSessions`, `books`) și oprește automat alertele deja bifate/completate (zero spam), injectând valori live în text (`buildDynamicReminderBody` — litri de apă rămași, streak activ, carte în curs).
  - **Scut de Continuitate (`streakRiskLevel: 'safe' | 'attention' | 'critical'`):** monitorizează regula sfântă *„Niciodată de două ori la rând”* și avertizează seara când ziua riscă să rupă seria.
  - **Deduplicare & Fereastră Live:** deduplicare zilnică în `localStorage` (`cronica_reminder_fired_v1`), `Amână 30m` (`snoozeReminder`), `Închide azi` (`dismissReminderToday`), Ore de Liniște (`22:30–06:00`) și fereastră de declanșare live (`≤ 60 min` de la ora programată) pentru a evita spam-ul la deschiderea aplicației seara.
  - **Notificări PWA + Service Worker (`public/sw.js`, `src/main.tsx`) + Export Calendar `.ics` (`buildRemindersIcsContent`):** notificări native OS cu deep-link `CRONICA_NOTIFICATION_CLICK` când PWA-ul/browserul e activ, completate de un generator **RFC-5545 `.ics`** (`TZID=Europe/Bucharest`, `RRULE:FREQ=WEEKLY;BYDAY=...`, `VALARM`) pentru alarme 100% native pe ecranul blocat în Google Calendar (Android) & Apple Calendar (iOS) chiar cu browserul închis (zero backend push server necesar).
- **UI & Scheduler (`src/components/RemindersModal.tsx`, `src/components/ReminderBanner.tsx`, `src/App.tsx`):**
  - Buton **Clopotul Cetății** în bara HUD (dreapta sus) cu badge numeric live pentru reminderele scadente, modal pe 3 tab-uri (`Azi & Acum`, `Program`, `Telefon & .ics`), banner plutitor interactiv în aplicație cu deep-link direct în modulul țintă (`Deschide →`), `Amână 30m`, clopoțel blând Web Audio (`chime.ts`) și buton dedicat **Trimite Notificare Test**.

## 21. Noutăți Arhitecturale `v10.0` — Plan Complet de Antrenament 2027 (`260 Sesiuni`, `Schema v9`) & Calculator Exact de Discuri

- **Schema `v9`, Migrare & Sync (`src/types/cronica.ts`, `supabase/schema.sql`, `src/lib/migrations.ts`, `src/lib/outboxSync.ts`):**
  - `UserProfile.workoutProgramState` (`currentSessionNumber`, `completedSessionNumbers[]`, `restDaysLogged[]`, `dumbbellHandleKg` default `1.5`, `ezBarKg` default `5.5`) sincronizat conflict-free (`Set` union + max `currentSessionNumber`) în `cronica_profiles.workout_program_state jsonb` (`CURRENT_SCHEMA_VERSION = 9`, migrare idempotentă `v8 → v9`).
  - Metadate sesiune pe `public.workouts` (`session_number 1..260`, `session_type A..E`, `cycle_number 1..52`, `phase_number 1..4`, `is_deload`, `warmup_done`, `cooldown_done`).
- **Motor Determinist de 260 Sesiuni Ne-Calendaristice (`src/data/workoutPlan2027.ts`):**
  - **Session Queue `#1 → #260` (52 cicluri × 5 tipuri `A/B/C/D/E`):** independent de zilele săptămânii; avansează automat la salvare, monitorizează zilele de pauză (`computeRecoveryStatus2027`: sugestie de pauză la `≥ 3` sesiuni consecutive, „refăcut complet” la `≥ 2` zile pauză) și permite marcarea zilelor de pauză asumate (`toggleRestDay`).
  - **4 Macro-Faze + Deload Automat (`Ciclurile 7, 13, 20, 26, 33, 39, 46`) + Evaluare Anuală (`C52: S256–260`):** reducere automată la 2 serii curate, `-20%` greutate, `RIR 4` și `+5 min` elasticitate.
  - **Protocoale Secvențiale Live:** *1. Încălzire (Upper 10m / Lower 12m rotule / Cardio 6m)* → *2. Antrenament Principal (unghiuri bancă `0°/30°/45°/80°`, Tempo, RIR, Fitronic D6000 strict `Nivel 1–20`)* → *3. Elasticitate „20 de ani” (10–15m)* cu timere inline și tip discret pentru salteaua îndoită sub genunchi.
  - **Double Progression + Auto-Regulare Rotule (`computeSessionPrescriptions2027`):** sugerează automat `+2 kg` discuri la atingerea plafonului de repetări fără dureri, afișează trecerea pe Tempo `4-1-1-0` / pauză `2s` la atingerea plafonului inventarului (`10 kg`/DB la 2 gantere sau `20 kg` pe 1 DB/Bara Z) și blochează creșterea greutății la sesiunea Lower următoare dacă utilizatorul semnalează disconfort la genunchi.
- **Calculator Exact de Discuri (`src/engine/plateCalculator.ts`):**
  - Calculează exact încărcarea simetrică din inventarul real de acasă (`6×2 kg + 8×1 kg` + `2×2 kg fixe`), incluzând greutatea editabilă a barei/mânerului pentru tonajul real, scurtătura pentru ganterele fixe de `2 kg` și avertizarea de siguranță pe filet peste `16 kg` pe 1 ganteră.
- **UI & Integrare (`BarracksModule.tsx`, `YearMap2027View.tsx`, `barracksAnalytics.ts`, `SettingsModal.tsx`):**
  - 5 tab-uri mobile curate (`S#X`, `260`, `Spate`, `PR`, `Istoric`), ID-uri canonice unificate în `barracksAnalytics.ts` (PR-uri, 1RM și Skill Tree neîntrerupte între faze), bifare automată a obiceiurilor din Citadelă și câmpuri editabile pentru greutatea barelor în Setări.








