import type { HabitId } from '../types/cronica';

export interface HabitDefinition {
  id: HabitId;
  order: number;
  title: string;
  shortTitle: string;
  planB: string;
  building: 'citadel' | 'library' | 'barracks' | 'guild' | 'apothecary' | 'clocktower';
  resource: 'wood' | 'stone' | 'gold' | 'scrolls';
  rewardAmount: number;
  segment: 'dimineata' | 'zi' | 'seara';
}

export const DAILY_HABITS: HabitDefinition[] = [
  {
    id: 'water_morning',
    order: 1,
    title: '500 ml apă băuți imediat după trezire',
    shortTitle: '500 ml apă dimineața',
    planB: 'Minim 1 pahar mare (300 ml) la trezire',
    building: 'apothecary',
    resource: 'wood',
    rewardAmount: 8,
    segment: 'dimineata',
  },
  {
    id: 'back_routine',
    order: 2,
    title: 'Rutina de 10 min pentru spate & postură',
    shortTitle: 'Rutina 10 min spate',
    planB: 'Plan B: 15 min mobilitate blândă spate (prioritate #1)',
    building: 'barracks',
    resource: 'stone',
    rewardAmount: 14,
    segment: 'dimineata',
  },
  {
    id: 'airplane_morning',
    order: 3,
    title: 'Telefon pe Mod Avion până la 07:30',
    shortTitle: 'Fără telefon până 07:30',
    planB: 'Minim 45 min fără telefon după trezire',
    building: 'clocktower',
    resource: 'wood',
    rewardAmount: 12,
    segment: 'dimineata',
  },
  {
    id: 'menu_respected',
    order: 4,
    title: 'Meniu respectat (145–160g proteină, <15–18g gr. saturate)',
    shortTitle: 'Meniu LDL & Proteină',
    planB: 'Minim 2 mese curate din plan + proteină prioritară',
    building: 'apothecary',
    resource: 'wood',
    rewardAmount: 15,
    segment: 'zi',
  },
  {
    id: 'no_junk',
    order: 5,
    title: 'Fără fast-food, zahăr rafinat, patiserie, mezeluri',
    shortTitle: 'Zero fast-food / zahăr',
    planB: 'Fără fast-food, chipsuri și prăjeli toată ziua',
    building: 'apothecary',
    resource: 'wood',
    rewardAmount: 15,
    segment: 'zi',
  },
  {
    id: 'water_full',
    order: 6,
    title: 'Hidratare ideală: 2 litri lichide (+ bonus)',
    shortTitle: 'Lichide 2 litri',
    planB: 'Minim 1.5–2 litri băuți până la 20:00',
    building: 'apothecary',
    resource: 'wood',
    rewardAmount: 12,
    segment: 'zi',
  },
  {
    id: 'workout_cardio',
    order: 7,
    title: 'Antrenament forță Upper/Lower sau cardio bandă',
    shortTitle: 'Sală acasă / Bandă',
    planB: 'Plan B: 20 min mers pe bandă sau plimbare afară',
    building: 'barracks',
    resource: 'stone',
    rewardAmount: 22,
    segment: 'zi',
  },
  {
    id: 'deep_work',
    order: 8,
    title: '90 min Deep Work (Fotografie / QA / Carieră)',
    shortTitle: '90 min Deep Work',
    planB: 'Plan B: 20 min focusate cu telefonul în altă cameră',
    building: 'guild',
    resource: 'gold',
    rewardAmount: 25,
    segment: 'zi',
  },
  {
    id: 'phone_away_evening',
    order: 9,
    title: 'Telefon dus la încărcat în altă cameră la 21:30',
    shortTitle: 'Telefon departe la 21:30',
    planB: 'Telefonul pus la încărcat cu minim 30 min înainte de somn',
    building: 'clocktower',
    resource: 'wood',
    rewardAmount: 14,
    segment: 'seara',
  },
  {
    id: 'evening_skincare',
    order: 10,
    title: 'Îngrijire seară (spălat pe față, dinți + cremă hidratantă)',
    shortTitle: 'Spălat față, dinți, cremă',
    planB: 'Spălat față + dinți + cremă (2 minute, fără excepție)',
    building: 'clocktower',
    resource: 'wood',
    rewardAmount: 10,
    segment: 'seara',
  },
  {
    id: 'reading_15min',
    order: 11,
    title: 'Citit minim 15 minute carte fizică',
    shortTitle: 'Citit 15 min carte',
    planB: 'Plan B: Minim 2 pagini citite din cartea de pe noptieră',
    building: 'library',
    resource: 'scrolls',
    rewardAmount: 15,
    segment: 'seara',
  },
];

export interface DaySegment {
  id: string;
  name: string;
  timeRange: string;
  type: 'anchor' | 'mobile' | 'meal';
  details: string;
}

export const MODULAR_DAY_ARCHITECTURE: DaySegment[] = [
  {
    id: 'morning_anchor',
    name: 'Ancora de Dimineață',
    timeRange: '06:00 – 07:30',
    type: 'anchor',
    details:
      'Trezire, 500 ml apă, 10 min mobilitate spate, plimbare 20–30 min la lumină naturală, duș, Masa 1. Telefonul rămâne pe Mod Avion până la 07:30.',
  },
  {
    id: 'block_faculty',
    name: 'Blocul Mobil 1 — Facultate',
    timeRange: 'Flexibil (dimineață/prânz)',
    type: 'mobile',
    details:
      'Cursuri, seminarii, laboratoare Construcții (12–16 ore/săpt). Iei sticla de 1L apă + gustare curată. Principiul 80/20.',
  },
  {
    id: 'meal_2',
    name: 'Masa 2 (Prânz)',
    timeRange: '13:00 – 14:00',
    type: 'meal',
    details: 'Masa principală din Meal Prep (proteină curată + carbohidrat complex + legume bine gătite + ulei măsline).',
  },
  {
    id: 'block_money',
    name: 'Blocul Mobil 2 — Bani & Proiecte',
    timeRange: 'Flexibil (după-amiază)',
    type: 'mobile',
    details:
      '90 min Deep Work focusat (Luni–Vineri) fără întreruperi: Fotografie evenimente Iași, portofoliu, outreach clienți sau aplicații QA Automation.',
  },
  {
    id: 'snack',
    name: 'Gustare (opțională / zile forță)',
    timeRange: '16:30 – 17:00',
    type: 'meal',
    details: 'Skyr 0% + banană, cottage 2% sau shake izolat proteic — ușor de luat la pachet.',
  },
  {
    id: 'block_workout',
    name: 'Blocul Mobil 3 — Antrenament Acasă',
    timeRange: 'Între 10:00 și 19:30',
    type: 'mobile',
    details:
      '45–60 min Upper A/B, Lower A/B sau Mers înclinat pe bandă. Niciodată după 19:30 ca să nu ridici adrenalina înainte de somn.',
  },
  {
    id: 'meal_3',
    name: 'Masa 3 (Cină)',
    timeRange: '19:00 – 19:30',
    type: 'meal',
    details: 'Cină gătită ușor (pește/pui + piure/supă cremă/legume moi), cu 2.5–3 ore înainte de somn. 2 L lichide băuți până la 20:00 (+ bonus dacă bei peste).',
  },
  {
    id: 'evening_anchor',
    name: 'Ancora de Seară',
    timeRange: '21:30 – 22:30',
    type: 'anchor',
    details:
      '21:30 telefon la încărcat în altă cameră · 21:35 spălat față, dinți, cremă · 21:45 citit carte fizică 15–20 min · 22:15–22:30 somn.',
  },
];

export interface MealPlanDay {
  dayIndex: number; // 1=Luni .. 7=Duminică
  dayName: string;
  workoutLabel: string;
  kcalTarget: string;
  proteinTarget: string;
  satFatTarget: string;
  meals: {
    id: 'masa1' | 'masa2' | 'gustare' | 'masa3';
    label: string;
    time: string;
    description: string;
  }[];
}

export const WEEKLY_MEAL_PLAN: MealPlanDay[] = [
  {
    dayIndex: 1,
    dayName: 'Luni',
    workoutLabel: 'Upper A',
    kcalTarget: '~2.050 kcal',
    proteinTarget: '~155 g P',
    satFatTarget: '~10 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:15–07:45',
        description:
          'Terci de ovăz proteic: 60 g fulgi ovăz fierți cu apă/lapte soia neîndulcit, 30 g izolat proteic (amestecat după răcorire), 1 lg (10 g) semințe de in măcinate, 80 g afine/zmeură, scorțișoară + 1 cană ceai verde.',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description:
          '180 g piept de pui la grill/cuptor (turmeric, piper negru, usturoi), 70 g orez basmati (cântărit crud), 200 g broccoli + morcov gătite bine la abur, 1 lg ulei măsline extravirgin.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: '250 g Skyr 0% grăsime + 1 banană coaptă.',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description:
          '180 g file de cod sau șalău la cuptor cu lămâie și mărar, 250 g piure fin de cartof + dovlecel copt (cu 1 lgt ulei de măsline).',
      },
    ],
  },
  {
    dayIndex: 2,
    dayName: 'Marți',
    workoutLabel: 'Lower A',
    kcalTarget: '~2.120 kcal',
    proteinTarget: '~158 g P',
    satFatTarget: '~14 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:15–07:45',
        description:
          'Omletă slabă (1 ou întreg + 4 albușuri) pe tigaie antiaderentă cu 1 lgt ulei măsline și 80 g spanac baby bine înăbușit + 2 felii pâine integrală moale/maia + 1 măr curățat de coajă.',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description:
          '180 g piept de curcan la cuptor cu rozmarin, 250 g cartof dulce copt, 180 g dovlecel și ardei copt (fără coajă), 1 lg ulei de măsline.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: 'Shake proteic (30 g izolat cu apă) + 150 g iaurt grecesc 2% cu 1 lgt in măcinat.',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description:
          '160 g somon la cuptor cu usturoi și lămâie + 60 g quinoa sau orez (crud) + 150 g conopidă bine fiartă/abur.',
      },
    ],
  },
  {
    dayIndex: 3,
    dayName: 'Miercuri',
    workoutLabel: 'Bandă — Mers Înclinat',
    kcalTarget: '~1.930 kcal',
    proteinTarget: '~152 g P',
    satFatTarget: '~11 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:15–07:45',
        description:
          'Terci de ovăz (50 g ovăz) cu 200 g Skyr 0%, 1 lg semințe de in măcinate, 80 g fructe de pădure și scorțișoară + ceai verde.',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description:
          'Supă cremă de linte roșie decorticată (60 g linte uscată + morcov + ceapă + turmeric + ghimbir, pasată fin) + 170 g piept de pui la grill cu 1 lg ulei de măsline.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: '200 g brânză cottage 2% + 1 pară moale curățată de coajă.',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description:
          '180 g păstrăv sau merluciu la cuptor cu 200 g cartofi natur cu pătrunjel și 150 g fasole verde foarte bine fiartă.',
      },
    ],
  },
  {
    dayIndex: 4,
    dayName: 'Joi',
    workoutLabel: 'Upper B',
    kcalTarget: '~2.100 kcal',
    proteinTarget: '~156 g P',
    satFatTarget: '~14 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:15–07:45',
        description:
          'Terci proteic de ovăz (60 g ovăz + 30 g izolat proteic + 1 lg in măcinat + 80 g afine) + ceai verde.',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description:
          '180 g piept de pui cubulețe tras la tigaie antiaderentă (fără prăjire, cu sos de roșii curat, usturoi, busuioc, turmeric) + 75 g paste bine fierte + 150 g dovlecel înăbușit + 1 lg ulei de măsline.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: '250 g Skyr 0% + 1 banană.',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description:
          '160 g file de macrou la cuptor (sau sardine scurse) + 250 g piure de cartof dulce + 150 g broccoli bine gătit la abur.',
      },
    ],
  },
  {
    dayIndex: 5,
    dayName: 'Vineri',
    workoutLabel: 'Lower B',
    kcalTarget: '~2.040 kcal',
    proteinTarget: '~154 g P',
    satFatTarget: '~11 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:15–07:45',
        description:
          'Omletă (1 ou întreg + 4 albușuri) cu 100 g dovlecel ras bine gătit și mărar + 2 felii pâine de secară/integrală + 1 lg in măcinat într-un iaurt mic 2% (150 g).',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description:
          '180 g piept de curcan la grill, 70 g orez basmati (crud), 200 g legume la cuptor (morcov, dovlecel, conopidă), 1 lg ulei de măsline.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: '30 g izolat proteic (cu apă) + 1 măr copt cu scorțișoară (sau curățat de coajă).',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description:
          '180 g cod/șalău la cuptor + 250 g supă cremă de legume (morcov, cartof, dovlecel, usturoi) cu 1 lgt ulei de măsline.',
      },
    ],
  },
  {
    dayIndex: 6,
    dayName: 'Sâmbătă',
    workoutLabel: 'Plimbare activă + Spate',
    kcalTarget: '~1.950 kcal',
    proteinTarget: '~150 g P',
    satFatTarget: '~13 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:30–08:30',
        description:
          'Clătite proteice digestive (50 g fulgi ovăz măcinați, 1 banană, 3 albușuri + 1 ou, 1 lg in măcinat, scorțișoară — fără ulei) servite cu 150 g Skyr și 80 g fructe de pădure.',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description: '170 g somon la cuptor, 250 g cartof copt, 200 g spanac înăbușit cu usturoi și lămâie.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: '200 g brânză cottage 2%.',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description: '170 g piept de pui la grill cu 200 g piure de conopidă și morcov + 1 lg ulei de măsline.',
      },
    ],
  },
  {
    dayIndex: 7,
    dayName: 'Duminică',
    workoutLabel: 'Plimbare activă + Meal Prep',
    kcalTarget: '~1.920 kcal',
    proteinTarget: '~148 g P',
    satFatTarget: '~10 g gr. sat.',
    meals: [
      {
        id: 'masa1',
        label: 'Masa 1 · Mic dejun',
        time: '07:30–08:30',
        description:
          'Terci de ovăz (50 g ovăz + 250 g Skyr 0% + 1 lg in măcinat + 80 g fructe de pădure + scorțișoară) + ceai verde.',
      },
      {
        id: 'masa2',
        label: 'Masa 2 · Prânz',
        time: '13:00–14:00',
        description:
          '180 g piept de curcan sau pui la cuptor (din Meal Prep), 70 g orez basmati, 200 g broccoli + morcov la abur, 1 lg ulei de măsline.',
      },
      {
        id: 'gustare',
        label: 'Gustare',
        time: '16:30–17:00',
        description: '150 g iaurt grecesc 2% + 1 banană.',
      },
      {
        id: 'masa3',
        label: 'Masa 3 · Cină',
        time: '19:00–19:30',
        description:
          'Supă cremă de linte roșie decorticată (50 g linte + legume pasate) + 160 g file de pește alb la cuptor cu ierburi aromatice.',
      },
    ],
  },
];

export const GREGER_DAILY_SAFE_ITEMS = [
  { id: 'flaxseed', label: '1–2 lg semințe de in MĂCINATE', note: 'Fibre solubile anti-LDL, niciodată întregi în cantități mari' },
  { id: 'oats', label: 'Fulgi de ovăz fini', note: 'Beta-glucani care leagă colesterolul LDL blând' },
  { id: 'berries', label: '1 porție fructe de pădure (80 g)', note: 'Antioxidanți puternici, textură blândă digestiv' },
  { id: 'spices', label: 'Turmeric + piper negru + usturoi', note: 'Antiinflamator zilnic (piperul activează curcumina)' },
  { id: 'greentea', label: '1–2 căni de ceai verde', note: 'Catechine pentru profilul lipidic și energie curată' },
  { id: 'cruciferous', label: 'Crucifere bine gătite (broccoli/conopidă)', note: 'La abur sau piure — zero crudități voluminoase' },
  { id: 'olive_oil', label: '1–2 lg ulei măsline extravirgin', note: 'Grăsimi mononesaturate sănătoase' },
];

export const DIGESTIVE_SAFETY_RULES = {
  avoidMechanical: [
    'Popcorn (risc mecanic ridicat)',
    'Coji groase/tari de fructe și legume (curăță merele/perele/ardeii)',
    'Țelină crudă ațoasă & boluri uriașe de salate crude',
    'Cantități mari de nuci sau semințe întregi nemăcinate',
    'Fructe uscate tari (smochine/caise/stafide nemărunțite)',
    'Fasole boabe cu coajă tare consumată brusc în cantitate mare',
  ],
  forbidden30Days: [
    'Fast-food, chipsuri, prăjeli în baie de ulei',
    'Dulciuri cu zahăr rafinat, patiserie, sucuri cu zahăr',
    'Mezeluri, carne grasă de porc',
    'Unt, smântână grasă, brânzeturi grase (cașcaval, telemea grasă)',
  ],
  safeHabits: [
    'Mestecă foarte bine fiecare înghițitură',
    'Bea minim 2 L lichide/zi (+ bonus peste 2 L — fibrele fără apă încetinesc tranzitul)',
    'Gătește legumele moale (abur, cuptor, supe cremă) în primele 30 de zile',
  ],
};

export interface ShoppingGroup {
  category: string;
  items: { id: string; label: string }[];
}

export const WEEKLY_SHOPPING_LIST: ShoppingGroup[] = [
  {
    category: 'Proteine animale curate',
    items: [
      { id: 'pui', label: 'Piept de pui dezosat, fără piele — 1 kg' },
      { id: 'curcan', label: 'Piept de curcan — 600 g' },
      { id: 'somon', label: 'Somon file — 350 g (2 porții)' },
      { id: 'peste_alb', label: 'Pește alb file (cod / șalău / merluciu / păstrăv) — 750 g (4 porții)' },
      { id: 'macrou', label: 'Macrou file sau sardine conservă (suc propriu/ulei măsline) — 160–200 g' },
      { id: 'oua', label: 'Ouă (1 carton 10 buc) + 1–2 sticle albuș lichid pasteurizat (500 ml)' },
      { id: 'skyr', label: 'Skyr 0% grăsime — 1.2 kg (3–4 cutii)' },
      { id: 'cottage', label: 'Brânză cottage degresată 2% — 2 cutii (400 g)' },
      { id: 'iaurt', label: 'Iaurt grecesc 2% — 1 cutie mare (400–500 g)' },
      { id: 'whey', label: 'Opțional: Izolat proteic din zer (Whey Isolate, neutru/vanilie)' },
    ],
  },
  {
    category: 'Carbohidrați & Fibre solubile',
    items: [
      { id: 'ovaz', label: 'Fulgi de ovăz fini — 500 g' },
      { id: 'in', label: 'Semințe de in MĂCINATE (sau de măcinat în râșniță) — 200 g' },
      { id: 'orez', label: 'Orez basmati — 500 g' },
      { id: 'cartofi_dulci', label: 'Cartofi dulci — 1 kg' },
      { id: 'cartofi', label: 'Cartofi albi/roșii — 1 kg' },
      { id: 'linte', label: 'Linte roșie decorticată — 250 g' },
      { id: 'paste_paine', label: 'Paste (500 g) + 1 pâine integrală/maia moale' },
    ],
  },
  {
    category: 'Legume & Fructe (gătite moale)',
    items: [
      { id: 'fructe_padure', label: 'Fructe de pădure congelate — 600 g' },
      { id: 'banane', label: 'Banane — 4–5 bucăți' },
      { id: 'mere_pere', label: 'Mere și pere moi — 4 bucăți' },
      { id: 'broccoli', label: 'Broccoli (proaspăt sau congelat) — 600 g' },
      { id: 'conopida', label: 'Conopidă — 500 g' },
      { id: 'dovlecei', label: 'Dovlecei — 4 bucăți medii' },
      { id: 'morcovi', label: 'Morcovi — 1 kg' },
      { id: 'spanac', label: 'Spanac baby — 2 pungi (300 g)' },
      { id: 'fasole_verde', label: 'Fasole verde fideluță (congelată) — 1 pungă' },
      { id: 'aromatice', label: 'Lămâi (2–3), usturoi (1–2), ceapă (2), pătrunjel/mărar' },
    ],
  },
  {
    category: 'Grăsimi sănătoase & Condimente Greger',
    items: [
      { id: 'ulei', label: 'Ulei de măsline extravirgin (1 sticlă)' },
      { id: 'ceai_verde', label: 'Ceai verde de calitate' },
      { id: 'condimente', label: 'Turmeric, piper negru măcinat, scorțișoară Ceylon, ghimbir, rozmarin, sos roșii fără zahăr' },
    ],
  },
];

export const MEAL_PREP_STEPS = [
  {
    id: 'sun_meat',
    session: 'Duminică seara (60 min) — Luni–Miercuri',
    label: 'Coci la cuptor pieptul de pui & curcanul condimentate cu turmeric, usturoi, rozmarin',
  },
  {
    id: 'sun_rice',
    session: 'Duminică seara (60 min) — Luni–Miercuri',
    label: 'Fierbi o oală de orez basmati pentru 3 zile',
  },
  {
    id: 'sun_veg',
    session: 'Duminică seara (60 min) — Luni–Miercuri',
    label: 'Coci o tavă de cartofi dulci + morcovi/dovlecei moi',
  },
  {
    id: 'sun_soup',
    session: 'Duminică seara (60 min) — Luni–Miercuri',
    label: 'Faci o oală de supă cremă de linte roșie decorticată (ține 3–4 zile la frigider)',
  },
  {
    id: 'wed_meat_veg',
    session: 'Miercuri seara (40 min) — Joi–Sâmbătă',
    label: 'Pregătești carnea și legumele la abur/cuptor pentru Joi–Sâmbătă',
  },
  {
    id: 'wed_fish',
    session: 'Miercuri seara (40 min) — Joi–Sâmbătă',
    label: 'Peștele se face rapid proaspăt la cuptor în hârtie de copt (15–18 min, zero vase)',
  },
];

export interface ExerciseSpec {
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

export interface WorkoutTemplate {
  id: 'upper_a' | 'lower_a' | 'treadmill' | 'upper_b' | 'lower_b' | 'active_walk' | 'tennis';
  dayLabel: string;
  title: string;
  focus: string;
  durationMin: number;
  isCardio?: boolean;
  exercises: ExerciseSpec[];
}

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'upper_a',
    dayLabel: 'Luni',
    title: 'Upper A — Împins + Tras + Postură',
    focus: 'Piept, Spate, Umeri, Brațe cu gantere & bară Z',
    durationMin: 50,
    exercises: [
      {
        id: 'db_flat_press',
        name: 'Împins cu gantere pe bancă orizontal',
        sets: 3,
        repsLabel: '8–10',
        repsMax: 10,
        defaultWeightKg: 14,
        restSeconds: 105,
        safetyNote: 'Coatele la 45°, omoplații retractați și fixați pe bancă.',
        stepByStep:
          'Culcat pe spate, tălpile bine fixate pe podea, omoplații strânși pe bancă. Cobori ganterele controlat cu coatele la ~45° față de trunchi (nu lipite, nu la 90°), apoi împingi în sus expirând.',
        equipment: '2 Gantere + Bancă',
      },
      {
        id: 'db_one_arm_row',
        name: 'Ramat cu gantera pe un braț',
        sets: 4,
        repsLabel: '10–12 / braț',
        repsMax: 12,
        defaultWeightKg: 16,
        restSeconds: 90,
        safetyNote: 'Sprijin stabil pe bancă; tragi gantera spre buzunarul șoldului.',
        stepByStep:
          'Pui un genunchi și palma de pe aceeași parte pe bancă, spatele perfect drept (ca o masă). Tragi gantera cu celălalt braț spre buzunarul șoldului (nu spre umăr), strângi omoplatul 1 secundă și cobori lent.',
        equipment: '1 Ganteră + Bancă',
      },
      {
        id: 'db_seated_ohp',
        name: 'Împins deasupra capului din șezut',
        sets: 3,
        repsLabel: '10',
        repsMax: 10,
        defaultWeightKg: 10,
        restSeconds: 90,
        safetyNote: 'Spătar vertical/ușor înclinat; abdomen încordat, fără arcuire lombară.',
        stepByStep:
          'Așezat pe bancă cu spătarul drept, tălpile ferm pe sol, core încordat. Împingi ganterele vertical deasupra umerilor fără să arcuiești zona lombară, apoi cobori controlat.',
        equipment: '2 Gantere + Bancă',
      },
      {
        id: 'db_rear_delt_fly',
        name: 'Fluturări spate cu gantere culcat pe bancă',
        sets: 3,
        repsLabel: '15',
        repsMax: 15,
        defaultWeightKg: 5,
        restSeconds: 60,
        safetyNote: 'Spătar la 30–45°; izolează deltoidul posterior și îndreaptă umerii.',
        stepByStep:
          'Așezi spătarul la ~30–45°, te întinzi cu pieptul pe bancă ținând 2 gantere ușoare cu brațele atârnând. Ridici brațele în lateral (ușor flexate din cot) strângând omoplații ca să simți spatele umerilor.',
        equipment: '2 Gantere ușoare + Bancă',
      },
      {
        id: 'ez_bicep_curl',
        name: 'Flexii biceps cu bara Z',
        sets: 3,
        repsLabel: '10–12',
        repsMax: 12,
        defaultWeightKg: 20,
        restSeconds: 60,
        safetyNote: 'Coatele lipite de trunchi; mișcare strictă, fără balans.',
        stepByStep:
          'Din picioare, priză confortabilă pe bara Z, coatele fixate lângă coaste. Ridici bara controlat până sus, strângi bicepsul 1 secundă și cobori lent în 2–3 secunde.',
        equipment: 'Bară Z',
      },
      {
        id: 'ez_skullcrusher',
        name: 'Extensii triceps pe bancă (Skullcrushers) cu bara Z',
        sets: 3,
        repsLabel: '10–12',
        repsMax: 12,
        defaultWeightKg: 16,
        restSeconds: 60,
        safetyNote: 'Coatele rămân fixe vertical; coborâre lentă spre creștet.',
        stepByStep:
          'Culcat pe spate pe bancă, ții bara Z vertical deasupra pieptului. Ținând coatele complet fixe, îndoi doar antebrațele și cobori bara controlat spre frunte/creștet, apoi extinzi brațele sus.',
        equipment: 'Bară Z + Bancă',
      },
    ],
  },
  {
    id: 'lower_a',
    dayLabel: 'Marți',
    title: 'Lower A — Lanț Posterior + Stabilitate Rotulă',
    focus: 'Întărire sigură genunchi (zero sărituri, aliniere strictă rotulă)',
    durationMin: 45,
    exercises: [
      {
        id: 'db_rdl',
        name: 'Îndreptări românești (RDL) cu gantere',
        sets: 4,
        repsLabel: '10',
        repsMax: 10,
        defaultWeightKg: 16,
        restSeconds: 105,
        safetyNote: 'Șoldul merge înapoi, spatele perfect neutru; protecție lombară.',
        stepByStep:
          'Din picioare cu ganterele în fața coapselor și genunchii foarte ușor flexați (blocați), împingi bazinul înapoi cu spatele drept până ganterele ajung la mijlocul tibiei și simți întindere în femurali, apoi împingi șoldurile înainte.',
        equipment: '2 Gantere',
      },
      {
        id: 'box_squat',
        name: 'Box Squat pe bancă',
        sets: 3,
        repsLabel: '10',
        repsMax: 10,
        defaultWeightKg: 10,
        restSeconds: 105,
        safetyNote: 'Așezare ușoară fără impact; genunchii urmăresc STRICT linia vârfurilor.',
        stepByStep:
          'Stai cu spatele la bancă, tălpile puțin mai late decât umerii, vârfurile ușor spre exterior. Cobori controlat împingând genunchii pe linia vârfurilor până atingi ușor banca (fără să te trântești), apoi te ridici prin toată talpa.',
        equipment: 'Bancă + Ganteră opțional',
      },
      {
        id: 'hip_thrust',
        name: 'Hip Thrust cu spatele pe bancă + ganteră',
        sets: 4,
        repsLabel: '12',
        repsMax: 12,
        defaultWeightKg: 18,
        restSeconds: 90,
        safetyNote: 'Strângere puternică a fesierilor 1 sec sus; capul orientat înainte.',
        stepByStep:
          'Te așezi cu zona omoplaților sprijinită pe marginea băncii, tălpile la ~90° sub genunchi, gantera pe bazin. Împingi prin călcâie până trunchiul e paralel cu podeaua, strângi fesierii 1 secundă și cobori controlat.',
        equipment: 'Bancă + 1 Ganteră',
      },
      {
        id: 'calf_raise',
        name: 'Ridicări pe vârfuri cu gantera (gambe)',
        sets: 3,
        repsLabel: '15',
        repsMax: 15,
        defaultWeightKg: 14,
        restSeconds: 60,
        safetyNote: 'Întărirea gleznei și tendonului ahilian; cursă completă controlată.',
        stepByStep:
          'Cu o ganteră în mână, te ridici lent pe vârfuri cât de sus poți, menții 1 secundă și cobori lent până jos.',
        equipment: '1–2 Gantere',
      },
      {
        id: 'bird_dog_lower',
        name: 'Bird-Dog pe covor',
        sets: 3,
        repsLabel: '8 / parte',
        repsMax: 8,
        defaultWeightKg: 0,
        restSeconds: 60,
        safetyNote: 'Menținere 2–3 secunde la extensie maximă; zero rotație în bazin.',
        stepByStep:
          'În patru labe, întinzi simultan brațul drept înainte și piciorul stâng înapoi, menținând coloana neutră și bazinul orizontal timp de 3 secunde.',
        equipment: 'Covor / Saltea',
      },
    ],
  },
  {
    id: 'treadmill',
    dayLabel: 'Miercuri',
    title: 'Bandă — Mers Înclinat + 15 min Spate',
    focus: 'Înclinație 6–9%, viteză 4.5–5.5 km/h (impact minim pe rotule, ardere mare)',
    durationMin: 45,
    isCardio: true,
    exercises: [],
  },
  {
    id: 'upper_b',
    dayLabel: 'Joi',
    title: 'Upper B — Focus Spate/Postură + Brațe Bara Z',
    focus: 'Corectare umeri aduși în față, spate superior și brațe',
    durationMin: 50,
    exercises: [
      {
        id: 'ez_bent_row',
        name: 'Ramat din aplecat cu bara Z',
        sets: 4,
        repsLabel: '10',
        repsMax: 10,
        defaultWeightKg: 24,
        restSeconds: 105,
        safetyNote: 'Trunchi stabil la 45°, tragi bara spre buric; excelent pentru postură.',
        stepByStep:
          'Picioarele la lățimea umerilor, genunchii ușor flexați, te apleci din șold la ~45° cu spatele absolut drept și abdomenul încordat. Tragi bara Z spre buric ducând coatele înapoi, apoi cobori controlat.',
        equipment: 'Bară Z',
      },
      {
        id: 'db_incline_press',
        name: 'Împins cu gantere pe bancă înclinată 30°',
        sets: 3,
        repsLabel: '10',
        repsMax: 10,
        defaultWeightKg: 12,
        restSeconds: 90,
        safetyNote: 'Control 2–3 secunde pe coborâre; activează pieptul superior și protejează umerii.',
        stepByStep:
          'Banca la 30°, omoplații lipiți de spătar, coatele la ~45°. Cobori lent în 2–3 secunde și împingi curat în sus.',
        equipment: '2 Gantere + Bancă 30°',
      },
      {
        id: 'db_pullover',
        name: 'Pullover cu o ganteră pe bancă',
        sets: 3,
        repsLabel: '12',
        repsMax: 12,
        defaultWeightKg: 12,
        restSeconds: 75,
        safetyNote: 'Deschide cutia toracică și mobilizează umerii; coate ușor îndoite.',
        stepByStep:
          'Culcat pe spate pe bancă, ții o singură ganteră cu ambele mâini deasupra pieptului. Cobori lent dincolo de cap până simți întindere plăcută în piept și cutia toracică, apoi revii.',
        equipment: '1 Ganteră + Bancă',
      },
      {
        id: 'db_lat_raise',
        name: 'Ridicări laterale umeri cu gantere ușoare',
        sets: 3,
        repsLabel: '15',
        repsMax: 15,
        defaultWeightKg: 5,
        restSeconds: 60,
        safetyNote: 'Coatele conduc mișcarea; fără balans din spate.',
        stepByStep:
          'Din picioare cu gantere ușoare, ridici brațele în lateral până la linia umerilor conducând cu coatele, pauză scurtă și coborâre lentă.',
        equipment: '2 Gantere ușoare',
      },
      {
        id: 'db_reverse_fly_b',
        name: 'Fluturări inverse pe bancă înclinată',
        sets: 3,
        repsLabel: '15',
        repsMax: 15,
        defaultWeightKg: 5,
        restSeconds: 60,
        safetyNote: 'Mișcare curată pentru umerii aduși în față; omoplați apropiați activ.',
        stepByStep:
          'Pieptul sprijinit pe banca înclinată la 30–45°, ridici brațele în lateral strângând omoplații.',
        equipment: '2 Gantere ușoare + Bancă',
      },
      {
        id: 'db_hammer_curl',
        name: 'Flexii ciocan (Hammer Curls) cu gantere',
        sets: 3,
        repsLabel: '12',
        repsMax: 12,
        defaultWeightKg: 10,
        restSeconds: 60,
        safetyNote: 'Priză neutră (palmele față în față); întărește brahialul și antebrațul.',
        stepByStep:
          'Cu palmele orientate una spre alta și coatele fixe pe lângă corp, flexezi ganterele controlat fără elan.',
        equipment: '2 Gantere',
      },
    ],
  },
  {
    id: 'lower_b',
    dayLabel: 'Vineri',
    title: 'Lower B — Control Unilateral + Core',
    focus: 'Fesier mijlociu (fixare rotulă), asimetrii picioare și corset lombar',
    durationMin: 45,
    exercises: [
      {
        id: 'static_split_squat',
        name: 'Split Squat static (fără greutate primele 2 săpt.)',
        sets: 3,
        repsLabel: '8–10 / picior',
        repsMax: 10,
        defaultWeightKg: 0,
        restSeconds: 90,
        safetyNote: 'Zero durere în rotulă! Genunchiul din față NU colapsează spre interior.',
        stepByStep:
          'Poziție de fandare fixă (nu faci pași). Cobori vertical genunchiul din spate spre podea menținând genunchiul din față perfect aliniat peste gleznă, apoi te ridici.',
        equipment: 'Greutatea corpului / Gantere după săpt. 2',
      },
      {
        id: 'b_stance_rdl',
        name: 'B-Stance RDL cu gantere',
        sets: 3,
        repsLabel: '10 / parte',
        repsMax: 10,
        defaultWeightKg: 12,
        restSeconds: 90,
        safetyNote: '80% din greutate pe piciorul din față; corectează asimetriile.',
        stepByStep:
          'Un picior stă ușor în spate pe vârf doar pentru echilibru. Împingi șoldul înapoi cu spatele perfect drept concentrând 80% din greutate pe piciorul din față.',
        equipment: '2 Gantere',
      },
      {
        id: 'side_leg_raise',
        name: 'Ridicări laterale de picior din culcat',
        sets: 3,
        repsLabel: '15 / parte',
        repsMax: 15,
        defaultWeightKg: 0,
        restSeconds: 60,
        safetyNote: 'Activează fesierul mijlociu — mușchiul cheie care fixează rotula!',
        stepByStep:
          'Culcat pe o parte, corpul drept. Ridici piciorul de deasupra în sus și foarte ușor în spate (cu vârful tălpii orientat înainte, nu spre tavan) până simți arsura în lateralul fesierului.',
        equipment: 'Covor / Saltea',
      },
      {
        id: 'dead_bug',
        name: 'Dead Bug pe spate',
        sets: 3,
        repsLabel: '10 / parte',
        repsMax: 10,
        defaultWeightKg: 0,
        restSeconds: 60,
        safetyNote: 'Zona lombară lipită ACTIV de podea tot timpul.',
        stepByStep:
          'Culcat pe spate, brațele spre tavan, genunchii la 90°. Lipești ferm zona lombară de podea și cobori simultan brațul drept în spate și piciorul stâng spre podea fără să arcuiești spatele.',
        equipment: 'Covor / Saltea',
      },
      {
        id: 'plank_combo',
        name: 'Planșă standard + Planșă laterală',
        sets: 3,
        repsLabel: '30–40 sec',
        repsMax: 40,
        defaultWeightKg: 0,
        restSeconds: 60,
        safetyNote: 'Bazin aliniat, fesieri și abdomen încordați — corset pentru coloană.',
        stepByStep:
          'Menții poziția dreaptă fără să lași șoldurile să cadă; 30–40 sec planșă standard urmată de laterală pe fiecare parte.',
        equipment: 'Covor / Saltea',
      },
    ],
  },
  {
    id: 'active_walk',
    dayLabel: 'Sâmbătă / Duminică',
    title: 'Plimbare Activă + Rutina Spate',
    focus: '45–60 min mers alert afară (Iași) sau bandă ușor + 10 min spate',
    durationMin: 50,
    isCardio: true,
    exercises: [],
  },
  {
    id: 'tennis',
    dayLabel: 'Revenire (Luna 4–6)',
    title: 'Tenis — Reintroducere Controlată',
    focus: 'După 4–6 luni întărire rotulă & -5–7 kg: lovituri ușoare 30 min fără sprinturi bruște',
    durationMin: 40,
    isCardio: true,
    exercises: [],
  },
];

export const BACK_ROUTINE_EXERCISES = [
  {
    id: 'cat_cow',
    order: 1,
    name: 'Cat-Cow',
    reps: '10 repetări lente',
    durationSec: 90,
    cue: 'În patru labe, inspiri coborând ușor abdomenul și ridicând pieptul; expiri arcuind spatele sus ca o pisică.',
  },
  {
    id: 'open_books',
    order: 2,
    name: 'Open Books',
    reps: '8 repetări / parte',
    durationSec: 120,
    cue: 'Culcat pe o parte cu genunchii îndoiți la 90° lipiți de podea și brațele înainte, deschizi brațul de sus într-un arc larg urmărind palma cu privirea.',
  },
  {
    id: 'glute_bridge',
    order: 3,
    name: 'Glute Bridge (Podul fesier)',
    reps: '15 repetări',
    durationSec: 90,
    cue: 'Culcat pe spate cu genunchii îndoiți, ridici bazinul strângând fesierii și abdomenul (fără să împingi din lombar).',
  },
  {
    id: 'bird_dog_daily',
    order: 4,
    name: 'Bird-Dog',
    reps: '6 / parte (pauză 3 sec)',
    durationSec: 120,
    cue: 'În patru labe, întinzi simultan brațul drept înainte și piciorul stâng înapoi, menținând spatele complet stabil și neutru.',
  },
  {
    id: 'wall_angels',
    order: 5,
    name: 'Wall Angels',
    reps: '12 repetări lente',
    durationSec: 120,
    cue: 'Călcâiele la 10 cm de perete, bazinul, spatele superior, capul și coatele lipite de perete; glisezi brațele sus-jos ca un înger de zăpadă.',
  },
];

export const PHOTO_4WEEK_PLAN = [
  {
    id: 'w1_packages',
    week: 'Săptămâna 1',
    title: 'Definește 3 pachete clare de servicii foto cu prețuri fixe & livrabile concrete',
  },
  {
    id: 'w1_portfolio',
    week: 'Săptămâna 1',
    title: 'Selecție rigidă: cele mai bune 25–30 de fotografii de portofoliu organizate pe categorii',
  },
  {
    id: 'w2_contacts50',
    week: 'Săptămâna 2',
    title: 'Listă de 50 contacte locale din Iași (săli evenimente, restaurante, organizatori, asociații, branduri)',
  },
  {
    id: 'w2_pitch',
    week: 'Săptămâna 2',
    title: 'Redactează un mesaj scurt, profesionist, centrat pe valoare (fără „cerșit”)',
  },
  {
    id: 'w3_outreach',
    week: 'Săptămânile 3–4',
    title: 'Minim 5 mesaje/propuneri personalizate pe zi + 2 postări/săptămână (portofoliu + behind-the-scenes)',
  },
  {
    id: 'w4_bookings',
    week: 'Săptămânile 3–4',
    title: 'Inițierea primelor discuții și blocarea primelor avansuri pentru primăvară–vară 2027',
  },
  {
    id: 'qa_weekly',
    week: 'Plasă de siguranță (Vineri · 2h)',
    title: '3–5 aplicații țintite QA Automation remote / colaborări proiect (valorificând ~3 ani experiență)',
  },
];

export const PREP_CHECKLIST_ITEMS = [
  {
    id: 'prep_kitchen',
    title: 'Curățarea bucătăriei (3 Ianuarie seara)',
    detail: 'Scoate din casă chipsurile, dulciurile, mezelurile și ultra-procesatele.',
  },
  {
    id: 'prep_groceries',
    title: 'Aprovizionarea completă (Capitolul 3)',
    detail: 'Cumpără alimentele pentru prima săptămână + fă sesiunea de Meal Prep de Duminică.',
  },
  {
    id: 'prep_gym',
    title: 'Pregătirea echipamentului acasă',
    detail: 'Montează discurile pe gantere la greutate de start, eliberează banda și spațiul băncii.',
  },
  {
    id: 'prep_evening',
    title: 'Crearea mediului de seară',
    detail: 'Pune cartea fizică pe noptieră, crema lângă periuță și încărcătorul în altă cameră.',
  },
  {
    id: 'prep_baseline',
    title: 'Reperele de start (Dimineața Zilei 1)',
    detail: 'Cântărește-te pe nemâncate, măsoară talia la buric și fă 2 poze (față + profil) în Piața Cronicilor.',
  },
];

export const TRANSFORMATION_ROADMAP = [
  {
    horizon: 'La 30 de Zile',
    daysTarget: 30,
    body: '-2 până la -3.5 kg (apă + grăsime), abdomen mai puțin balonat, tonus muscular vizibil mai bun.',
    health: 'Digestie liniștită, durerea matinală de spate scade drastic, zero dureri la genunchi.',
    career: 'Ceața mentală dispare; 1 carte terminată; 50–100 mesaje locale trimise în Iași.',
  },
  {
    horizon: 'La 3 Luni',
    daysTarget: 90,
    body: '73–75 kg stabilizat, talie -4–6 cm, umeri și spate mai definite.',
    health: 'Scădere tipică 15–25% a colesterolului LDL (moment ideal să repeți profilul lipidic!); rotule vizibil mai stabile.',
    career: '3–4 cărți citite; primele contracte și avansuri foto încasate; claritate pe direcția profesională.',
  },
  {
    horizon: 'La 6 Luni',
    daysTarget: 180,
    body: '71–74 kg fizic atletic, definit, umeri trași înapoi și postură dreaptă.',
    health: 'Profil lipidic în parametri optimi; forță solidă în picioare -> reluarea treptată a tenisului fără teamă!',
    career: '6–8 cărți citite; portofoliu foto solid cu recomandări locale și flux predictibil pentru casă.',
  },
];
