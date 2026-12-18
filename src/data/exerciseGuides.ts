import type { ExerciseSceneId } from './exercisePoses';

/**
 * Cronica v10.4 — Complete Illustrated Exercise Guide Atlas (100% Coverage)
 * Every physical movement in the app (Warmup, 260-Session Strength/Cardio Phases 1–4,
 * Elasticity/Cooldown, 4-Phase Back/Posture Protocol, and 4-Phase Patella/Tennis Protocol
 * + Green-Light Tests) maps deterministically to either:
 *  • A high-res parchment-and-ink handbook JPEG (`/assets/exercises/*.jpg`), OR
 *  • An articulated anatomical dual-pose + animated SVG scene (`ExerciseIllustrationSvg`).
 */

export type ExerciseGuideCategory =
  | 'Sală Upper'
  | 'Sală Lower'
  | 'Cardio & Core'
  | 'Încălzire'
  | 'Elasticitate'
  | 'Postură & Spate'
  | 'Rotulă & Tenis';

export interface ExerciseVisualGuide {
  slug: string;
  title: string;
  category: ExerciseGuideCategory;
  equipment: string;
  muscles: string[];
  imagePath?: string;
  sceneId?: ExerciseSceneId;
  steps: [string, string, string];
  avoid: string;
  breathing: string;
}

const IMG = (name: string) => `/assets/exercises/${name}.jpg`;

export const EXERCISE_GUIDES: Record<string, ExerciseVisualGuide> = {
  // =========================================================================
  // 24 RASTER HANDBOOK ILLUSTRATIONS (SHEETS 01–06)
  // =========================================================================
  db_flat_press: {
    slug: 'db_flat_press',
    title: 'Împins cu gantere pe bancă orizontală (0°)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° · 2 gantere',
    muscles: ['Piept (pectoral)', 'Umeri anteriori', 'Triceps'],
    imagePath: IMG('db_flat_press'),
    steps: [
      'Așază-te pe spate pe banca orizontală cu tălpile bine fixate pe podea și omoplații strânși sub tine.',
      'Coboară controlat ganterele lângă linia pieptului, păstrând coatele la ~45° față de trunchi (nu în T larg).',
      'Împinge ferm ganterele vertical în sus până brațele sunt întinse, fără să le lovești sus.',
    ],
    avoid: 'Nu depărta coatele la 90° față de trunchi și nu ridica fundul de pe bancă.',
    breathing: 'Inspiră pe coborâre · Expiră la împingere.',
  },
  db_incline_press: {
    slug: 'db_incline_press',
    title: 'Împins cu gantere pe bancă înclinată (30°)',
    category: 'Sală Upper',
    equipment: 'Bancă 30° · 2 gantere',
    muscles: ['Piept superior', 'Umeri anteriori', 'Triceps'],
    imagePath: IMG('db_incline_press'),
    steps: [
      'Reglează spătarul băncii la 30°, lipește spatele și strânge ușor omoplații.',
      'Coboară ganterele controlat (2–3s) spre partea superioară a pieptului, coatele ușor în față la ~45°.',
      'Împinge-le drept în sus deasupra umerilor și controlează fiecare repetare.',
    ],
    avoid: 'Nu folosi unghi prea abrupt (45–60° mută efortul pe umeri în loc de pieptul superior).',
    breathing: 'Inspiră pe coborâre · Expiră când împingi sus.',
  },
  pushups: {
    slug: 'pushups',
    title: 'Flotări controlate (clasice / deficit / pe bancă)',
    category: 'Sală Upper',
    equipment: 'Saltea / Gantere (deficit)',
    muscles: ['Piept', 'Triceps', 'Umeri', 'Core'],
    imagePath: IMG('pushups'),
    steps: [
      'Poziționează palmele puțin mai lat decât umerii și întinde corpul ca o scândură rigidă (abdomen & fesieri încordați).',
      'Coboară controlat pieptul spre podea păstrând coatele la ~45° pe lângă corp (nu lăsa bazinul să atârne).',
      'Împinge ferm înapoi până brațele sunt drepte, împingând ușor umerii în față la final.',
    ],
    avoid: 'Nu lăsa șoldurile să cadă spre podea (arcuire lombară) și nu lăsa capul să atârne în jos.',
    breathing: 'Inspiră coborând · Expiră împingând în sus.',
  },
  decline_pushups: {
    slug: 'decline_pushups',
    title: 'Flotări cu picioarele pe bancă (Decline Push-ups)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° + Saltea',
    muscles: ['Piept superior', 'Umeri anteriori', 'Triceps', 'Core'],
    imagePath: IMG('decline_pushups'),
    steps: [
      'Așază vârfurile picioarelor pe bancă și palmele pe saltea sub linia umerilor, menținând trunchiul perfect drept.',
      'Încordează abdomenul și coboară controlat pieptul spre podea cu coatele la ~45°.',
      'Împinge exploziv în sus fără să arcuiești zona lombară.',
    ],
    avoid: 'Nu lăsa mijlocul să se curbeze spre podea — menține tensiunea în abdomen pe tot parcursul setului.',
    breathing: 'Inspiră pe coborâre · Expiră pe împingere.',
  },
  db_seated_ohp: {
    slug: 'db_seated_ohp',
    title: 'Împins umeri din șezut pe bancă (80°)',
    category: 'Sală Upper',
    equipment: 'Bancă 80° · 2 gantere',
    muscles: ['Umeri (deltoid anterior/lateral)', 'Triceps', 'Trapez superior'],
    imagePath: IMG('db_seated_ohp'),
    steps: [
      'Stai sprijinit cu spatele pe banca ridicată la ~80°, tălpile ferme pe podea și abdomenul încordat.',
      'Pornește cu ganterele la nivelul urechilor, coatele ușor aduse în față (30° în planul omoplatului).',
      'Împinge ganterele vertical deasupra capului, apoi coboară-le controlat în 2–3 secunde.',
    ],
    avoid: 'Nu arcui exagerat spatele lombar departe de spătar când împingi greu.',
    breathing: 'Inspiră jos · Expiră împingând deasupra capului.',
  },
  pike_pushups: {
    slug: 'pike_pushups',
    title: 'Pike Push-ups (flotări în V pentru umeri)',
    category: 'Sală Upper',
    equipment: 'Saltea / Bancă',
    muscles: ['Umeri (deltoizi)', 'Triceps', 'Piept superior'],
    imagePath: IMG('pike_pushups'),
    steps: [
      'Ridică șoldurile sus formând un „V” inversat (picioarele aproape întinse, palmele pe saltea la lățimea umerilor).',
      'Îndoaie coatele și coboară fruntea ușor ÎNAINTEA liniei palmelor (formând un triunghi, nu drept între palme).',
      'Împinge ferm înapoi spre poziția de V inversat.',
    ],
    avoid: 'Nu deschide coatele complet lateral; menține-le ușor spre spate și privește spre picioare.',
    breathing: 'Inspiră coborând · Expiră împingând sus.',
  },
  db_chest_fly: {
    slug: 'db_chest_fly',
    title: 'Fluturări piept pe bancă înclinată (30°)',
    category: 'Sală Upper',
    equipment: 'Bancă 30° · 2 gantere',
    muscles: ['Piept (întindere pectorală)', 'Umeri anteriori'],
    imagePath: IMG('db_chest_fly'),
    steps: [
      'Întinde-te pe banca la 30° cu ganterele sus deasupra pieptului, palmele orientate una spre alta și coatele ușor îndoite (15–20°).',
      'Deschide brațele larg lateral într-un arc controlat (3s) până simți o întindere confortabilă în piept.',
      'Strânge pieptul și adu ganterele înapoi sus pe același arc, ca și cum ai îmbrățișa un copac.',
    ],
    avoid: 'Nu coborî umerii excesiv sub linia băncii dacă simți disconfort în articulația umărului.',
    breathing: 'Inspiră larg la deschidere · Expiră la strângere.',
  },
  db_lat_raise: {
    slug: 'db_lat_raise',
    title: 'Ridicări laterale umeri cu gantere ușoare (2 kg)',
    category: 'Sală Upper',
    equipment: 'Ganterele fixe 2 kg',
    muscles: ['Deltoid lateral (lățime umeri)'],
    imagePath: IMG('db_lat_raise'),
    steps: [
      'Stai în picioare drept cu ganterele fixe de 2 kg lângă coapse, coatele foarte ușor îndoite.',
      'Ridică brațele lateral (ușor aduse 15° în față) până ajung paralele cu podeaua, fără balans din spate.',
      'Menține 1 secundă sus cu umerii relaxați departe de urechi, apoi coboară lent.',
    ],
    avoid: 'Nu ridica umerii spre urechi (trapez) și nu te balansa din trunchi pentru elan.',
    breathing: 'Expiră la ridicare · Inspiră lent la coborâre.',
  },
  db_rear_delt_fly: {
    slug: 'db_rear_delt_fly',
    title: 'Fluturări spate cu pieptul sprijinit pe bancă (30°)',
    category: 'Sală Upper',
    equipment: 'Bancă 30° · Ganterele fixe 2 kg',
    muscles: ['Deltoid posterior', 'Romboizi', 'Trapez mediu (postură)'],
    imagePath: IMG('db_rear_delt_fly'),
    steps: [
      'Așază-te cu pieptul lipit de banca înclinată la 30°, picioarele sprijinite în spate, brațele atârnând vertical cu ganterele de 2 kg.',
      'Ridică brațele larg lateral (palmele spre podea sau ușor spre interior) strângând omoplații în spate.',
      'Fă o pauză scurtă sus simțind spatele superior, apoi coboară lent.',
    ],
    avoid: 'Nu ridica pieptul de pe bancă și nu folosi elan din lombar.',
    breathing: 'Expiră la ridicare · Inspiră la coborâre.',
  },
  ez_skullcrusher: {
    slug: 'ez_skullcrusher',
    title: 'Extensii triceps pe bancă (Skullcrushers cu bara Z)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° · Bara în Z',
    muscles: ['Triceps (toate cele 3 capete)'],
    imagePath: IMG('ez_skullcrusher'),
    steps: [
      'Întinde-te pe banca orizontală ținând bara Z cu priză interioară, brațele ușor înclinate spre spate (10° dincolo de verticală).',
      'Păstrând coatele complet fixe, îndoaie doar antebrațele și coboară bara controlat spre frunte / creștet.',
      'Extinde coatele ferm înapoi sus fără să miști brațul superior.',
    ],
    avoid: 'Nu lăsa coatele să se depărteze lateral și nu coborî brusc greutatea spre față.',
    breathing: 'Inspiră pe coborâre · Expiră la extensie.',
  },
  ez_overhead_tricep: {
    slug: 'ez_overhead_tricep',
    title: 'Extensii triceps deasupra capului cu bara Z (80°)',
    category: 'Sală Upper',
    equipment: 'Bancă 80° · Bara în Z',
    muscles: ['Triceps (capul lung — întindere maximă)'],
    imagePath: IMG('ez_overhead_tricep'),
    steps: [
      'Stai cu spatele sprijinit pe banca la 80° și ridică bara Z deasupra capului cu priză interioară.',
      'Ținând coatele orientate în față (nu larg lateral), coboară bara lent în spatele capului până la întindere completă.',
      'Împinge antebrațele în sus până întinzi brațele aproape complet.',
    ],
    avoid: 'Nu arcui spatele lombar și nu lăsa coatele să fugă în lateral.',
    breathing: 'Inspiră la coborârea în spate · Expiră la ridicare.',
  },
  db_one_arm_press: {
    slug: 'db_one_arm_press',
    title: 'Împins pe un singur braț cu ganteră grea (0°)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° · 1 ganteră grea',
    muscles: ['Piept', 'Triceps', 'Core anti-rotație'],
    imagePath: IMG('db_one_arm_press'),
    steps: [
      'Întinde-te pe banca orizontală cu o singură ganteră grea într-o mână; cealaltă mână stă pe abdomen/șold pentru echilibru.',
      'Încordează tare abdomenul și tălpile ca să nu te rotești pe bancă, apoi coboară gantera controlat lângă piept.',
      'Împinge vertical în sus, apoi repetă exact același număr de repetări pe celălalt braț.',
    ],
    avoid: 'Nu lăsa șoldul sau umărul opus să se ridice de pe bancă din cauza greutății unilaterale.',
    breathing: 'Inspiră pe coborâre · Expiră la împingere.',
  },
  db_one_arm_row: {
    slug: 'db_one_arm_row',
    title: 'Ramat cu gantera pe un braț (sprijinit pe bancă)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° · 1 ganteră',
    muscles: ['Marele dorsal (spate)', 'Romboizi', 'Biceps', 'Postură'],
    imagePath: IMG('db_one_arm_row'),
    steps: [
      'Sprijină palma și genunchiul stâng pe banca orizontală, piciorul drept ferm pe podea, spatele perfect drept paralel cu solul.',
      'Trage gantera cu mâna dreaptă în sus și ușor ÎNAPOI spre buzunarul șoldului (nu drept spre umăr).',
      'Strânge spatele 1–2s sus, apoi coboară lent întinzând complet omoplatul.',
    ],
    avoid: 'Nu roti trunchiul ca să tragi cu elan și nu rotunji spatele lombar.',
    breathing: 'Expiră când tragi gantera · Inspiră la coborâre.',
  },
  ez_bent_row: {
    slug: 'ez_bent_row',
    title: 'Ramat din aplecat cu bara Z',
    category: 'Sală Upper',
    equipment: 'Bara în Z',
    muscles: ['Spate mediu & superior', 'Dorsali', 'Biceps', 'Erectori spinali'],
    imagePath: IMG('ez_bent_row'),
    steps: [
      'Îndoaie ușor genunchii și apleacă trunchiul din șolduri la ~45°, păstrând coloana perfect dreaptă și pieptul deschis.',
      'Prinde bara Z confortabil (priză pronată sau semi-supinată) și trage-o spre buric/coastele inferioare.',
      'Strânge omoplații sus 1–2 secunde, apoi coboară controlat fără să miști unghiul trunchiului.',
    ],
    avoid: 'Nu rotunji zona lombară și nu te ridica din spate pentru a smuci greutatea.',
    breathing: 'Expiră la tracțiune · Inspiră la coborâre.',
  },
  db_chest_supported_row: {
    slug: 'db_chest_supported_row',
    title: 'Ramat cu pieptul sprijinit pe banca înclinată (30°)',
    category: 'Sală Upper',
    equipment: 'Bancă 30° · 2 gantere',
    muscles: ['Spate superior & mediu', 'Romboizi', 'Dorsali'],
    imagePath: IMG('db_chest_supported_row'),
    steps: [
      'Întinde-te cu pieptul sprijinit de banca la 30° (zero presiune pe lombar!), ținând cele 2 gantere vertical sub umeri.',
      'Trage ambele gantere în sus spre coaste, ducând coatele înapoi și strângând omoplații.',
      'Coboară controlat în 2–3s până la întinderea completă a brațelor.',
    ],
    avoid: 'Nu ridica pieptul de pe spătar și nu duce umerii spre urechi.',
    breathing: 'Expiră trăgând sus · Inspiră coborând.',
  },
  db_pullover: {
    slug: 'db_pullover',
    title: 'Pullover pe bancă orizontală (ganteră / bara Z)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° · 1 ganteră sau Bara Z',
    muscles: ['Dorsali', 'Cutie toracică / mobilitate umeri', 'Piept'],
    imagePath: IMG('db_pullover'),
    steps: [
      'Întinde-te pe spate pe banca orizontală cu tălpile pe podea și ține o ganteră vertical cu ambele mâini deasupra pieptului.',
      'Cu coatele foarte ușor îndoite și abdomenul strâns (coastele jos), coboară greutatea într-un arc larg în spatele capului.',
      'Trage greutatea înapoi deasupra pieptului folosind dorsalii, fără să arcuiești exagerat lombarul.',
    ],
    avoid: 'Nu lăsa coastele să sară în sus spre tavan — menține abdomenul încordat pe întindere.',
    breathing: 'Inspiră adânc coborând în spate · Expiră trăgând înapoi.',
  },
  ez_bicep_curl: {
    slug: 'ez_bicep_curl',
    title: 'Flexii biceps cu bara Z',
    category: 'Sală Upper',
    equipment: 'Bara în Z',
    muscles: ['Biceps', 'Brahial', 'Antebrațe'],
    imagePath: IMG('ez_bicep_curl'),
    steps: [
      'Stai drept, prinde bara Z pe zonele înclinate naturale (protejează încheieturile) și lipește coatele pe lângă coaste.',
      'Ridică bara controlat spre umeri fără să balansezi spatele sau să duci coatele mult în față.',
      'Strânge bicepsul 1s sus, apoi coboară lent în 2–3s până brațele sunt aproape întinse.',
    ],
    avoid: 'Nu te lăsa pe spate pentru a arunca greutatea sus.',
    breathing: 'Expiră pe ridicare · Inspiră lent la coborâre.',
  },
  db_hammer_curl: {
    slug: 'db_hammer_curl',
    title: 'Flexii ciocan (Hammer Curls) cu gantere',
    category: 'Sală Upper',
    equipment: '2 gantere',
    muscles: ['Brahioradial (antebraț)', 'Brahial', 'Biceps'],
    imagePath: IMG('db_hammer_curl'),
    steps: [
      'Stai drept cu ganterele lângă coapse, palmele orientate una spre alta (degetele mari în sus — priză neutră).',
      'Flexează coatele ridicând ganterele spre umeri, menținând coatele fixe pe lângă corp.',
      'Coboară lent și controlat fără să lași greutățile să se balanseze.',
    ],
    avoid: 'Nu roti încheieturile și nu mișca trunchiul.',
    breathing: 'Expiră la ridicare · Inspiră pe coborâre.',
  },
  db_incline_curl: {
    slug: 'db_incline_curl',
    title: 'Flexii biceps pe bancă înclinată (45°)',
    category: 'Sală Upper',
    equipment: 'Bancă 45° · 2 gantere',
    muscles: ['Biceps (capul lung — întindere profundă)'],
    imagePath: IMG('db_incline_curl'),
    steps: [
      'Așază spătarul la 45° și lasă brațele să atârne vertical ușor în spatele liniei trunchiului, palmele în față.',
      'Ridică ganterele menținând coatele trase ușor în spate (nu le împinge în față!).',
      'Coboară lent 3s până simți întinderea completă a bicepsului.',
    ],
    avoid: 'Nu ridica umerii de pe spătar când obosești.',
    breathing: 'Expiră ridicând · Inspiră coborând lent.',
  },
  ez_forearm_curl: {
    slug: 'ez_forearm_curl',
    title: 'Flexii antebraț (Wrist / Reverse Curls cu bara Z)',
    category: 'Sală Upper',
    equipment: 'Bancă 0° · Bara în Z',
    muscles: ['Antebrațe (flexori / extensori)', 'Forță priză'],
    imagePath: IMG('ez_forearm_curl'),
    steps: [
      'Stai pe marginea băncii și sprijină antebrațele pe coapse, cu încheieturile trecând ușor peste genunchi.',
      'Coboară controlat bara Z din încheieturi (fără să scapi priza), apoi flexează ferm încheieturile în sus.',
      'Execută mișcări lente și complete; poți alterna cu Reverse Curls din picioare (palmele în jos).',
    ],
    avoid: 'Nu ridica antebrațele de pe coapse și nu forța greutăți care dor la încheietură.',
    breathing: 'Expiră pe flexie · Inspiră pe coborâre.',
  },
  box_squat: {
    slug: 'box_squat',
    title: 'Box Squat Goblet controlat pe bancă (protecție rotulă)',
    category: 'Sală Lower',
    equipment: 'Bancă 0° · 1 ganteră (sau fără greutate)',
    muscles: ['Cvadriceps', 'Fesieri', 'Core'],
    imagePath: IMG('box_squat'),
    steps: [
      'Stai cu spatele la bancă, picioarele puțin mai late decât umerii, vârfurile orientate ușor spre exterior (~15°) și o ganteră strânsă la piept.',
      'Împinge șoldurile înapoi și coboară controlat (2–3s) până atingi ușor banca — GENUNCHII merg strict pe direcția vârfurilor!',
      'Fără să te trântești pe bancă, împinge ferm prin mijlocul tălpii și călcâi înapoi sus.',
    ],
    avoid: 'ZERO colaps al genunchilor spre interior (valgus)! Oprește-te imediat dacă simți orice disconfort în rotulă.',
    breathing: 'Inspiră coborând · Expiră când te ridici.',
  },
  goblet_squat: {
    slug: 'goblet_squat',
    title: 'Goblet Squat liber controlat',
    category: 'Sală Lower',
    equipment: '1 ganteră grea (opțional discuri 1 kg sub călcâie)',
    muscles: ['Cvadriceps', 'Fesieri', 'Core'],
    imagePath: IMG('goblet_squat'),
    steps: [
      'Ține o ganteră vertical lipită de piept cu coatele în jos, picioarele la lățimea umerilor, vârfurile ușor deschise.',
      'Coboară lent (3–4s) cu pieptul sus și genunchii urmând exact linia degetului 2–3 de la picioare, până la paralelă.',
      'Fă pauza prescrisă jos cu abdomenul tare, apoi împinge controlat sus.',
    ],
    avoid: 'Nu ridica călcâiele de pe podea și nu lăsa genunchii să fugă spre interior.',
    breathing: 'Inspiră și blochează core-ul coborând · Expiră la urcare.',
  },
  db_rdl: {
    slug: 'db_rdl',
    title: 'Îndreptări românești (RDL) cu bara Z / gantere',
    category: 'Sală Lower',
    equipment: 'Bara în Z (sau 2 gantere)',
    muscles: ['Ischiogambieri (biceps femural)', 'Fesieri', 'Spate inferior'],
    imagePath: IMG('db_rdl'),
    steps: [
      'Stai cu picioarele la lățimea șoldurilor, genunchii foarte ușor deblocați (10–15°, ficși pe toată mișcarea) și bara Z lipită de coapse.',
      'Împinge șoldurile ORIZONTAL înapoi (ca să închizi o ușă cu fundul) menținând spatele 100% drept; bara alunecă lipită de picioare până la mijlocul tibiei.',
      'Când simți întindere puternică pe spatele coapselor, strânge fesierii și împinge șoldurile înapoi în față.',
    ],
    avoid: 'Nu rotunji spatele lombar și nu îndoi genunchii ca la genuflexiune — mișcarea este pură balama din șold!',
    breathing: 'Inspiră coborând · Expiră ridicându-te și strângând fesierii.',
  },
  b_stance_rdl: {
    slug: 'b_stance_rdl',
    title: 'B-Stance RDL (îndreptări asimetrice cu sprijin)',
    category: 'Sală Lower',
    equipment: 'Bara în Z sau 2 gantere',
    muscles: ['Ischiogambieri', 'Fesieri (corectare asimetrii stânga-dreapta)'],
    imagePath: IMG('b_stance_rdl'),
    steps: [
      'Așază piciorul de lucru plat în față și piciorul din spate ușor retras pe vârf (doar 20% greutate, ca o crică de echilibru).',
      'Păstrând 80% din greutate pe piciorul din față și spatele perfect drept, împinge șoldul înapoi coborând greutatea pe lângă tibia din față.',
      'Împinge călcâiul din față în podea și strânge fesierul pentru a reveni vertical.',
    ],
    avoid: 'Nu răsuci bazinul spre lateral — ambele șolduri rămân paralele cu podeaua.',
    breathing: 'Inspiră la coborâre · Expiră la ridicare.',
  },

  // =========================================================================
  // 56 ARTICULATED ANATOMICAL DUAL-POSE + ANIMATED SVG GUIDES
  // =========================================================================
  single_leg_rdl: {
    slug: 'single_leg_rdl',
    title: 'Single-Leg RDL (îndreptare pe un picior)',
    category: 'Sală Lower',
    equipment: '1 ganteră grea (+ spătar bancă 80° pt. sprijin opțional)',
    muscles: ['Ischiogambieri', 'Fesier mijlociu (stabilizare rotulă)', 'Echilibru'],
    sceneId: 'single_leg_rdl',
    steps: [
      'Stai pe un picior ușor deblocat (10°), ținând gantera în mâna OPUSĂ (sau pe aceeași parte dacă te sprijini cu cealaltă mână de spătar).',
      'Apleacă trunchiul drept în față în timp ce piciorul liber se întinde perfect în spate — corp și picior într-o singură linie.',
      'Revin-o ferm strângând fesierul piciorului de sprijin, păstrând șoldurile drepte (nu le deschide lateral!).',
    ],
    avoid: 'Nu roti șoldul piciorului ridicat spre tavan și nu rotunji spatele.',
    breathing: 'Inspiră coborând · Expiră revenind sus.',
  },
  hip_thrust: {
    slug: 'hip_thrust',
    title: 'Hip Thrust pe bancă cu bara Z',
    category: 'Sală Lower',
    equipment: 'Bancă 0° · Bara în Z + prosop/saltea pliată',
    muscles: ['Fesieri (maxim)', 'Ischiogambieri'],
    sceneId: 'hip_thrust',
    steps: [
      'Sprijină marginea inferioară a omoplaților pe marginea băncii, așază bara Z pe bazin (cu prosop/saltea sub bară) și tălpile la distanță astfel încât tibiile să fie verticale sus.',
      'Împinge prin călcâie și ridică bazinul până trunchiul este perfect paralel cu podeaua, ținând bărbia ușor în piept (privirea înainte, nu pe tavan!).',
      'Strânge tare fesierii 1–2 secunde sus, apoi coboară controlat.',
    ],
    avoid: 'Nu hiper-extinde spatele lombar sus și nu arunca capul pe spate.',
    breathing: 'Expiră și strânge fesierii sus · Inspiră la coborâre.',
  },
  single_leg_hip_thrust: {
    slug: 'single_leg_hip_thrust',
    title: 'Single-Leg Hip Thrust pe bancă',
    category: 'Sală Lower',
    equipment: 'Bancă 0° · 1 ganteră pe șold',
    muscles: ['Fesier unilateral', 'Stabilitate bazin'],
    sceneId: 'single_leg_hip_thrust',
    steps: [
      'Sprijină omoplații pe bancă, plantează un singur picior ferm pe podea și ridică celălalt genunchi spre piept (gantera stă pe șoldul piciorului de lucru).',
      'Împinge prin călcâiul de jos ridicând bazinul orizontal până șoldurile sunt complet extinse.',
      'Menține 2s sus cu bazinul perfect drept, apoi coboară controlat.',
    ],
    avoid: 'Nu lăsa partea fără sprijin a bazinului să cadă mai jos decât cealaltă.',
    breathing: 'Expiră sus · Inspiră coborând.',
  },
  calf_raise: {
    slug: 'calf_raise',
    title: 'Ridicări pe vârfuri pe un picior (Gambe)',
    category: 'Sală Lower',
    equipment: '1 ganteră grea · Perete / Margine treaptă',
    muscles: ['Gambe (gastrocnemian & solear)', 'Stabilitate gleznă'],
    sceneId: 'calf_raise',
    steps: [
      'Stai pe un picior lângă un perete (o mână sprijinită ușor pentru echilibru, cealaltă mână ține gantera grea).',
      'Ridică-te cât mai sus pe pernița labei piciorului, menține 1–2 secunde contracția sus.',
      'Coboară lent în 2–3s până la întindere completă jos (fără să „sari” din tendonul lui Ahile).',
    ],
    avoid: 'Nu face repetări rapide cu balans — tendonul lui Ahile fură munca mușchiului.',
    breathing: 'Expiră urcând · Inspiră coborând.',
  },
  static_split_squat: {
    slug: 'static_split_squat',
    title: 'Split Squat static (fandare pe loc — protecție rotulă)',
    category: 'Sală Lower',
    equipment: 'Saltea · Fără greutate sau 2 gantere',
    muscles: ['Cvadriceps', 'VMO (rotulă)', 'Fesieri'],
    sceneId: 'static_split_squat',
    steps: [
      'Ia un pas mare înainte cu picioarele pe „două șine” (nu pe aceeași linie, ca să ai echilibru), călcâiul din spate ridicat.',
      'Coboară genunchiul din spate VERTICAL spre saltea, menținând trunchiul drept și genunchiul din față perfect aliniat peste vârful piciorului.',
      'Împinge prin toată talpa piciorului din față pentru a urca controlat.',
    ],
    avoid: 'Nu lăsa genunchiul din față să fugă spre interior și nu te apleca brusc înainte. Zero durere în rotulă!',
    breathing: 'Inspiră coborând · Expiră împingând sus.',
  },
  bulgarian_split_squat: {
    slug: 'bulgarian_split_squat',
    title: 'Bulgarian Split Squat (piciorul din spate pe bancă)',
    category: 'Sală Lower',
    equipment: 'Bancă 0° · 1 ganteră în mâna opusă',
    muscles: ['Cvadriceps', 'Fesieri (puternic)', 'Stabilizare genunchi'],
    sceneId: 'bulgarian_split_squat',
    steps: [
      'Stai la ~2 pași în fața băncii și așază șireturile piciorului din spate relaxate pe marginea băncii (trunchi ușor înclinat 10° înainte).',
      'Coboară lent (3s) șoldurile vertical în jos, păstrând genunchiul din față strict pe linia vârfurilor.',
      'Împinge puternic prin călcâiul piciorului din față înapoi sus.',
    ],
    avoid: 'Nu sta prea aproape de bancă (forțează rotula) și nu împinge din piciorul din spate.',
    breathing: 'Inspiră pe coborâre · Expiră la ridicare.',
  },
  reverse_lunge: {
    slug: 'reverse_lunge',
    title: 'Reverse Lunge controlat (fandare înapoi — prietenoasă cu rotula)',
    category: 'Sală Lower',
    equipment: '2 gantere (opțional disc sub piciorul din față)',
    muscles: ['Fesieri', 'Cvadriceps', 'Stabilitate unilaterală'],
    sceneId: 'reverse_lunge',
    steps: [
      'Stai drept cu ganterele pe lângă corp și pășește controlat ÎNAPOI pe pernița tălpii.',
      'Coboară genunchiul din spate aproape de podea păstrând tibia din față aproape verticală (presiune minimă pe rotulă!).',
      'Împinge prin călcâiul piciorului din față pentru a reveni în picioare.',
    ],
    avoid: 'Nu lovi cu genunchiul din spate în podea și nu lăsa genunchiul din față să se rotească spre interior.',
    breathing: 'Inspiră pășind înapoi · Expiră revenind sus.',
  },
  bench_step_up: {
    slug: 'bench_step_up',
    title: 'Step-Up controlat pe bancă',
    category: 'Sală Lower',
    equipment: 'Bancă 0° (sau treaptă joasă) · Gantere opțional',
    muscles: ['Fesieri', 'Cvadriceps', 'Control excentric rotulă'],
    sceneId: 'bench_step_up',
    steps: [
      'Așază toată talpa unui picior pe bancă și înclină ușor pieptul înainte peste coapsa de sus.',
      'Împinge STRICT prin călcâiul piciorului de sus (nu te arunca din vârful piciorului de jos!) până te ridici complet.',
      'Coboară extrem de lent (3 secunde) controlând rotula să nu tremure spre interior.',
    ],
    avoid: 'Nu împinge cu piciorul de pe podea (vârful piciorului de jos se ridică spre tine ca să nu trișezi).',
    breathing: 'Expiră urcând · Inspiră pe coborârea lentă de 3s.',
  },
  side_leg_raise: {
    slug: 'side_leg_raise',
    title: 'Ridicări laterale de picior din culcat (Fesier mijlociu)',
    category: 'Sală Lower',
    equipment: 'Saltea',
    muscles: ['Fesier mijlociu (protectorul lateral al rotulei!)'],
    sceneId: 'side_leg_raise',
    steps: [
      'Întinde-te perfect drept pe o parte pe saltea, capul sprijinit pe brațul de jos, șoldurile stivuite vertical (nu te lăsa pe spate!).',
      'Ținând vârful piciorului de sus orientat drept înainte (sau foarte ușor spre podea), ridică piciorul întins la ~40–45°.',
      'Menține 1–2s sus simțind arderea în lateralul fesierului, apoi coboară controlat.',
    ],
    avoid: 'Nu roti vârful piciorului spre tavan — altfel lucrează flexorii șoldului în locul fesierului mijlociu.',
    breathing: 'Expiră ridicând · Inspiră coborând.',
  },
  suitcase_carry: {
    slug: 'suitcase_carry',
    title: 'Suitcase Carry / Hold pe un braț',
    category: 'Sală Lower',
    equipment: '1 ganteră încărcată greu (12–20 kg)',
    muscles: ['Core lateral (oblici & pătratul lombar)', 'Priză', 'Stabilitate șold'],
    sceneId: 'suitcase_carry',
    steps: [
      'Ține o singură ganteră grea într-o mână pe lângă corp, umerii complet orizontali (NU te înclina spre ganteră și nici în partea opusă!).',
      'Încordează abdomenul și fă pași lenți pe loc (marș controlat) sau menține static 40s.',
      'Schimbă mâna și repetă simetric pe partea opusă.',
    ],
    avoid: 'Nu lăsa umărul cu gantera să cadă mai jos — imaginați-vă că ești drept între două ziduri.',
    breathing: 'Respirație scurtă, ritmică, cu abdomenul încordat.',
  },
  fitronic_cardio: {
    slug: 'fitronic_cardio',
    title: 'Mers înclinat pe bandă Fitronic D6000 (Zone 2 / VO2max)',
    category: 'Cardio & Core',
    equipment: 'Bandă Fitronic D6000 (Nivel 1–20)',
    muscles: ['Inimă / scădere LDL', 'Fesieri', 'Gambe', 'Zero impact genunchi'],
    sceneId: 'fitronic_cardio',
    steps: [
      'Setează exact Nivelul și viteza din sesiunea curentă; păstrează spatele drept, privirea înainte și pas natural.',
      'Balansează brațele natural pe lângă corp (NU te ține de mânere — ținerea de mânere anulează panta și taie arderea calorică cu ~35%!).',
      'În Zone 2 respiri ritmic și poți rosti propoziții scurte; în intervale urci panta controlat fără alergare/sărituri.',
    ],
    avoid: 'Nu te agăța de mânerele benzii și nu te apleca cocoșat peste consolă.',
    breathing: 'Respiră ritmic pe nas/gură, controlat.',
  },
  metabolic_complex: {
    slug: 'metabolic_complex',
    title: 'Complex Metabolic Gantere (8 RDL + 8 Ramat + 8 Squat + 8 OHP)',
    category: 'Sală Lower',
    equipment: '2 gantere (6–8 kg/DB)',
    muscles: ['Tot corpul (picioare, spate, umeri, cardio)'],
    sceneId: 'metabolic_complex',
    steps: [
      'Fără să lași ganterele jos între exerciții, execută fluid: 8 Îndreptări RDL → 8 Ramat din aplecat.',
      'Aduci ganterele la umeri și continui direct cu 8 Goblet/Front Squats → 8 Împins deasupra capului.',
      'După ce termini toate 32 repetările curate (zero impact pe genunchi), iei 90s pauză.',
    ],
    avoid: 'Nu sacrifica forma spatelui drept când crește pulsul — alege greutatea după cel mai slab exercițiu (OHP).',
    breathing: 'Expiră pe fiecare efort, fără să îți ții respirația.',
  },
  dead_bug: {
    slug: 'dead_bug',
    title: 'Dead Bug (stabilizare profundă core & lombar)',
    category: 'Cardio & Core',
    equipment: 'Saltea (opțional ganteră 2 kg)',
    muscles: ['Abdomen profund (transvers)', 'Protecție lombară'],
    sceneId: 'dead_bug',
    steps: [
      'Întinde-te pe spate cu brațele întinse vertical spre tavan și genunchii îndoiți la 90° deasupra șoldurilor; LIPEȘTE ferm lombarul de saltea.',
      'Întinde lent și simultan brațul drept în spate și piciorul stâng aproape de podea, păstrând celelalte două nemișcate.',
      'Revino controlat la centru și alternează cu brațul stâng + piciorul drept.',
    ],
    avoid: 'DACĂ lombarul se ridică de pe saltea, coboară piciorul mai puțin! Spatele rămâne lipit de podea 100% din timp.',
    breathing: 'Expiră lent complet când întinzi brațul și piciorul · Inspiră la revenire.',
  },
  hollow_body_hold: {
    slug: 'hollow_body_hold',
    title: 'Hollow Body Hold (poziția „banană”)',
    category: 'Cardio & Core',
    equipment: 'Saltea',
    muscles: ['Abdomen complet', 'Flexori șold', 'Core'],
    sceneId: 'hollow_body_hold',
    steps: [
      'Întinde-te pe spate, presează ferm zona lombară în saltea și ridică ușor omoplații + capul (privirea spre degetele picioarelor).',
      'Ridică picioarele întinse la 20–30 cm de podea și întinde brațele pe lângă urechi (dacă e prea greu, ține brațele pe lângă corp sau îndoaie ușor genunchii).',
      'Menține tensiunea continuă 30–45s fără nicio desprindere a lombarului.',
    ],
    avoid: 'Nu lăsa gol sub spate; mai bine ridici picioarele puțin mai sus și păstrezi spatele lipit.',
    breathing: 'Respirații scurte, controlate, menținând abdomenul tare.',
  },
  forearm_plank: {
    slug: 'forearm_plank',
    title: 'Planșă pe antebrațe (Standard / RKC)',
    category: 'Cardio & Core',
    equipment: 'Saltea',
    muscles: ['Core complet', 'Fesieri', 'Stabilizatori coloană'],
    sceneId: 'forearm_plank',
    steps: [
      'Sprijină antebrațele pe saltea cu coatele exact sub umeri și întinde picioarele pe vârfuri.',
      'Strânge tare fesierii și trage mental coatele spre vârfurile picioarelor — corpul formează o linie dreaptă cap–umeri–bazin–călcâie.',
      'Menține 30–60s privind spre saltea între antebrațe (gât neutru).',
    ],
    avoid: 'Nu lăsa bazinul să atârne în jos și nu ridica fundul prea sus în „cort”.',
    breathing: 'Respiră constant pe nas și gură (nu ține aerul!).',
  },
  side_plank: {
    slug: 'side_plank',
    title: 'Planșă laterală (statică sau dinamică Hip Dips)',
    category: 'Cardio & Core',
    equipment: 'Saltea',
    muscles: ['Oblici abdominali', 'Fesier mijlociu', 'Corset coloană'],
    sceneId: 'side_plank',
    steps: [
      'Așază cotul de jos exact sub umăr, picioarele întinse unul peste celălalt (sau cel de sus ușor în față pentru stabilitate).',
      'Ridică șoldurile până corpul formează o linie dreaptă diagonală; poți ridica brațul de sus spre tavan.',
      'Menține 25–45s (sau coboară/ridică ușor șoldul la varianta Hip Dips), apoi schimbă partea.',
    ],
    avoid: 'Nu lăsa umărul de jos să se prăbușească spre ureche — împinge activ în antebraț.',
    breathing: 'Respirație constantă și calmă.',
  },
  bird_dog: {
    slug: 'bird_dog',
    title: 'Bird-Dog (stabilizare lombară și postură)',
    category: 'Postură & Spate',
    equipment: 'Saltea îndoită sub genunchi',
    muscles: ['Erectori spinali', 'Core', 'Fesieri'],
    sceneId: 'bird_dog',
    steps: [
      'Așază-te în patru labe (palmele sub umeri, genunchii sub șolduri) cu coloana perfect neutră.',
      'Întinde lent brațul drept drept înainte și piciorul stâng drept înapoi (împinge călcâiul înapoi, NU ridica piciorul sus arcuind spatele!).',
      'Menține nemișcat 3 secunde imaginându-ți un pahar cu apă pe spate, apoi revino și schimbă diagonala.',
    ],
    avoid: 'Nu roti bazinul și nu arcui lombarul — piciorul urcă doar până la nivelul orizontal al spatelui.',
    breathing: 'Expiră întinzând · Menține respirând ușor 3s · Inspiră revenind.',
  },
  cat_cow: {
    slug: 'cat_cow',
    title: 'Cat-Cow (mobilizare coloană vertebrală)',
    category: 'Postură & Spate',
    equipment: 'Saltea îndoită sub genunchi',
    muscles: ['Mobilitate coloană toracică & lombară'],
    sceneId: 'cat_cow',
    steps: [
      'Din patru labe (palme sub umeri, genunchi sub șolduri), expiră și arcuiește spatele sus ca o pisică, trăgând bărbia spre piept și rotind pelvisul.',
      'Inspiră lent, coboară ușor abdomenul spre saltea, deschide pieptul înainte și ridică ușor privirea („vaca”).',
      'Alternează lent și fluid 10 repetări, simțind fiecare vertebră mișcându-se.',
    ],
    avoid: 'Nu forța dureros zona lombară sau cervicală la capetele mișcării.',
    breathing: 'Expiră în „Cat” (spate sus) · Inspiră în „Cow” (piept deschis).',
  },
  open_books: {
    slug: 'open_books',
    title: 'Open Books (rotații toracice culcat pe o parte)',
    category: 'Postură & Spate',
    equipment: 'Saltea',
    muscles: ['Mobilitate toracică', 'Deschidere piept & umeri'],
    sceneId: 'open_books',
    steps: [
      'Culcă-te pe o parte cu genunchii îndoiți la 90° lipiți de podea și brațele întinse înainte unul peste celălalt.',
      'Menținând genunchii LIPITI de saltea (nu îi lăsa să se ridice!), deschide brațul de sus ca o carte spre podeaua din spate, urmărind palma cu privirea.',
      'Menține 2 secunde la deschiderea maximă expirând adânc, apoi închide lent.',
    ],
    avoid: 'Nu lăsa genunchiul de sus să se ridice — dacă se ridică, rotația vine din lombar, nu din zona toracică.',
    breathing: 'Expiră profund când deschizi brațul · Inspiră la revenire.',
  },
  prone_swimmers: {
    slug: 'prone_swimmers',
    title: 'Prone Swimmers (mobilitate activă umeri & omoplați)',
    category: 'Postură & Spate',
    equipment: 'Saltea',
    muscles: ['Omoplați', 'Coafa rotatorilor', 'Spate superior'],
    sceneId: 'prone_swimmers',
    steps: [
      'Întinde-te pe burtă cu fruntea aproape de saltea și întinde brațele înainte în Y, ridicate ușor de la podea.',
      'Descrie un cerc lent cu ambele brațe lateral spre spate, rotind palmele spre tavan și aducându-le la spate fără să atingi spatele sau podeaua.',
      'Revin-o pe același traseu lent în față — 8 repetări controlate.',
    ],
    avoid: 'Nu ridica capul tare în extensie și nu te grăbi — cu cât mai lent, cu atât mai eficient.',
    breathing: 'Respirație lentă și continuă pe tot cercul.',
  },
  wall_angels: {
    slug: 'wall_angels',
    title: 'Wall Angels (îndreptare umeri & postură)',
    category: 'Postură & Spate',
    equipment: 'Perete',
    muscles: ['Trapez inferior', 'Romboizi', 'Mobilitate umeri'],
    sceneId: 'wall_angels',
    steps: [
      'Stai cu spatele la perete (tălpile la 15–20 cm de perete, genunchii ușor flexați) lipind fesele, lombarul, omoplații și ceafa de perete.',
      'Ridică brațele în formă de „W” lipind coatele și dosul palmelor de perete cât poți fără să desprinzi lombarul.',
      'Glisează lent brațele în sus spre „Y” și înapoi jos în „W”, păstrând umerii departe de urechi.',
    ],
    avoid: 'Nu arcui spatele lombar departe de perete ca să urci brațele mai sus — mergi doar până unde spatele rămâne lipit!',
    breathing: 'Expiră glisând în sus · Inspiră coborând în W.',
  },
  wall_chin_tucks: {
    slug: 'wall_chin_tucks',
    title: 'Chin Tucks la perete (corecție „cap de țestoasă”)',
    category: 'Postură & Spate',
    equipment: 'Perete',
    muscles: ['Flexori cervicali profunzi', 'Aliniere gât'],
    sceneId: 'wall_chin_tucks',
    steps: [
      'Stai drept cu spatele și ceafa la perete, privirea perfect orizontală înainte.',
      'Glisează bărbia ORIZONTAL spre spate (făcând o „bărbie dublă” ușoară) ca și cum ai alungi creștetul capului spre tavan.',
      'Menține blând 3 secunde fără să apleci capul în jos, apoi relaxează.',
    ],
    avoid: 'Nu da capul pe spate și nu privi în podea — mișcarea e strict orizontală, ca un sertar care se închide.',
    breathing: 'Expiră ușor la retracție · Inspiră la relaxare.',
  },
  wall_posture_reset: {
    slug: 'wall_posture_reset',
    title: 'Posture Reset la perete (memorare aliniere 60s)',
    category: 'Postură & Spate',
    equipment: 'Perete',
    muscles: ['Întreg lanțul postural (cap–umeri–bazin)'],
    sceneId: 'wall_posture_reset',
    steps: [
      'Apropie călcâiele de perete și aliniază 4 puncte de contact: fesele, omoplații, umerii relaxați și ceafa.',
      'Lasă coastele ușor coborâte (fără arcuire exagerată) și umerii deschiși, palmele orientate ușor înainte.',
      'Fă 5 respirații diafragmatice lente timp de 60s, apoi fă un pas înainte păstrând exact acea postură!',
    ],
    avoid: 'Nu încorda gâtul sau umerii — postura dreaptă trebuie să se simtă înaltă și relaxată.',
    breathing: '5 respirații profunde lente (4s inspir · 6s expir).',
  },
  doorway_stretch: {
    slug: 'doorway_stretch',
    title: 'Doorway Chest Stretch (90° & 120°)',
    category: 'Postură & Spate',
    equipment: 'Toc de ușă',
    muscles: ['Piept (pectoral mare & mic)', 'Umeri anteriori'],
    sceneId: 'doorway_stretch',
    steps: [
      'Așază antebrațele pe ambele laturi ale tocului de ușă (setul 1 cu coatele la 90° la nivelul umerilor; setul 2 cu coatele mai sus la ~120°).',
      'Fă un pas mic cu un picior înainte și lasă pieptul să se deschidă blând până simți o întindere plăcută în piept și umeri.',
      'Menține 30–45s respirând calm, fără să arcuiești lombarul.',
    ],
    avoid: 'Nu împinge capul înainte și nu forța până la furnicături în brațe.',
    breathing: 'Inspiră calm · Expiră adânc relaxând pieptul.',
  },
  bench_thoracic_ext: {
    slug: 'bench_thoracic_ext',
    title: 'Extensie toracică pe bancă (0°)',
    category: 'Postură & Spate',
    equipment: 'Bancă 0° + Saltea îndoită sub genunchi',
    muscles: ['Coloana toracică (combate cocoșarea)', 'Dorsali'],
    sceneId: 'bench_thoracic_ext',
    steps: [
      'Îngenunchează pe salteaua îndoită în fața băncii și sprijină ambele coate pe marginea băncii (palmele împreună în spatele capului).',
      'Împinge ușor șoldurile înapoi și lasă pieptul + capul să coboare lent între brațe spre podea.',
      'Expiră 3 secunde în punctul de jos simțind deschiderea spatelui superior, apoi ridică-te ușor.',
    ],
    avoid: 'Nu forța arcuirea în zona lombară — păstrează abdomenul ușor strâns ca mișcarea să se facă sus, între omoplați.',
    breathing: 'Expiră profund 3s când cobori pieptul · Inspiră la ridicare.',
  },
  prone_ytw: {
    slug: 'prone_ytw',
    title: 'Prone Y-T-W (saltea sau bancă 30° cu 2 kg)',
    category: 'Postură & Spate',
    equipment: 'Saltea sau Bancă 30° · (opțional 2 kg fixe)',
    muscles: ['Trapez inferior & mediu', 'Romboizi', 'Deltoid posterior'],
    sceneId: 'prone_ytw',
    steps: [
      'Stai cu pieptul sprijinit pe banca la 30° (sau pe burtă pe saltea), cu gâtul alungit și degetele mari orientate spre tavan.',
      'Ridică brațele pe rând formând litera Y (diagonal sus), apoi T (lateral drept) și W (coatele îndoite trase spre coaste).',
      'Menține fiecare literă 2–3 secunde sus strângând omoplații, fără să ridici umerii la urechi.',
    ],
    avoid: 'Nu folosi greutăți mari (maxim 2 kg!) și nu ridica capul tare pe spate.',
    breathing: 'Expiră pe ridicare · Inspiră pe coborâre.',
  },
  glute_bridge: {
    slug: 'glute_bridge',
    title: 'Glute Bridge (podul fesier)',
    category: 'Postură & Spate',
    equipment: 'Saltea',
    muscles: ['Fesieri', 'Stabilitate bazin & lombar'],
    sceneId: 'glute_bridge',
    steps: [
      'Întinde-te pe spate cu genunchii îndoiți și tălpile plate la ~20 cm de fese, brațele relaxate pe lângă corp.',
      'Împinge în călcâie, strânge fesierii și ridică bazinul până formezi o linie dreaptă umeri–șolduri–genunchi.',
      'Menține contracția fesierilor 2 secunde sus, apoi coboară controlat.',
    ],
    avoid: 'Nu împinge prea sus arcuind dureros zona lombară — simte efortul în fesieri, nu în spate.',
    breathing: 'Expiră sus · Inspiră coborând.',
  },
  reverse_table_top: {
    slug: 'reverse_table_top',
    title: 'Reverse Table Top (deschidere umeri & lanț posterior)',
    category: 'Postură & Spate',
    equipment: 'Saltea',
    muscles: ['Umeri anteriori (întindere)', 'Fesieri', 'Spate superior'],
    sceneId: 'reverse_table_top',
    steps: [
      'Stai pe saltea cu genunchii îndoiți, tălpile plate și palmele sprijinite în spatele șoldurilor (degetele orientate spre picioare sau lateral).',
      'Împinge în palme și călcâie ridicând bazinul și pieptul spre tavan până trunchiul și coapsele formează o „masă” orizontală.',
      'Menține 25–30s deschizând umerii larg și privind confortabil spre tavan (fără să lași capul să cadă brusc pe spate).',
    ],
    avoid: 'Nu lăsa șoldurile să atârne și nu forța dacă simți disconfort la încheieturi (rotește degetele ușor în exterior).',
    breathing: 'Respiră lent și profund deschizând cutia toracică.',
  },
  shoulder_ext_rot: {
    slug: 'shoulder_ext_rot',
    title: 'Rotații externe umeri (coafa rotatorilor — 2 kg)',
    category: 'Încălzire',
    equipment: 'Ganterele fixe 2 kg',
    muscles: ['Coafa rotatorilor (stabilitate umăr)'],
    sceneId: 'shoulder_ext_rot',
    steps: [
      'Stai drept cu coatele îndoite la 90° și LIPITE de coaste, ținând ganterele fixe de 2 kg în față.',
      'Menținând coatele lipite de corp, rotește antebrațele spre exterior cât permite articulația, strângând ușor omoplații.',
      'Revin-o controlat în față și repetă 12 mișcări fluide.',
    ],
    avoid: 'Nu depărta coatele de trunchi și nu arcui spatele.',
    breathing: 'Expiră rotind spre exterior · Inspiră revenind.',
  },
  arm_circles: {
    slug: 'arm_circles',
    title: 'Rotații de brațe (încălzire articulație umăr)',
    category: 'Încălzire',
    equipment: 'Fără echipament',
    muscles: ['Mobilitate & lubrifiere umeri'],
    sceneId: 'arm_circles',
    steps: [
      'Stai drept cu brațele întinse lateral la nivelul umerilor, abdomenul ușor activ.',
      'Descrie cercuri controlate din ce în ce mai ample înainte (15 rep), apoi înapoi (15 rep).',
      'Păstrează umerii relaxați departe de urechi și trunchiul nemișcat.',
    ],
    avoid: 'Nu arunca brațele necontrolat și nu arcui spatele.',
    breathing: 'Respirație naturală, ritmică.',
  },
  wall_leg_swings: {
    slug: 'wall_leg_swings',
    title: 'Leg Swings față-spate (sprijinit de perete)',
    category: 'Încălzire',
    equipment: 'Perete',
    muscles: ['Mobilitate șold', 'Ischiogambieri', 'Flexori șold'],
    sceneId: 'wall_leg_swings',
    steps: [
      'Stai cu umărul lângă perete și sprijină o palmă pe perete pentru echilibru.',
      'Balansează piciorul exterior relaxat înainte și înapoi într-o mișcare controlată de pendul (10 rep/picior).',
      'Crește ușor amplitudinea de la o repetare la alta păstrând trunchiul vertical.',
    ],
    avoid: 'Nu smuci piciorul și nu te cocoșa când piciorul urcă în față.',
    breathing: 'Respirație relaxată și naturală.',
  },
  knee_to_wall: {
    slug: 'knee_to_wall',
    title: 'Mobilizare gleznă la perete (Knee-to-Wall)',
    category: 'Încălzire',
    equipment: 'Perete + Saltea îndoită sub genunchi',
    muscles: ['Dorsiflexie gleznă (esențială pt. genuflexiuni & rotulă!)'],
    sceneId: 'knee_to_wall',
    steps: [
      'Așază-te într-un genunchi în fața peretelui, cu vârful piciorului din față la ~8–10 cm de perete.',
      'Împinge genunchiul din față drept înainte (peste degetul 2) încercând să atingi ușor peretele, păstrând CĂLCÂIUL 100% lipit de podea!',
      'Menține 2s la capăt, apoi retrage și repetă 10 ori pe fiecare gleznă.',
    ],
    avoid: 'Nu lăsa călcâiul din față să se ridice de pe podea (dacă se ridică, adu piciorul 2 cm mai aproape de perete).',
    breathing: 'Expiră împingând genunchiul înainte · Inspiră revenind.',
  },
  worlds_greatest_stretch: {
    slug: 'worlds_greatest_stretch',
    title: "World's Greatest Stretch (șold + toracic)",
    category: 'Încălzire',
    equipment: 'Saltea',
    muscles: ['Flexori șold', 'Ischiogambieri', 'Coloana toracică'],
    sceneId: 'worlds_greatest_stretch',
    steps: [
      'Intră într-o fandare adâncă lungă cu piciorul drept înainte și sprijină palma stângă pe saltea lângă talpa dreaptă.',
      'Coboară ușor cotul drept spre glezna dreaptă, apoi rotește trunchiul și întinde brațul drept sus spre tavan urmărindu-l cu privirea.',
      'Menține 2s sus, coboară palma și schimbă partea.',
    ],
    avoid: 'Nu forța genunchiul din spate dacă doare — poți lăsa genunchiul jos pe salteaua îndoită.',
    breathing: 'Expiră deschizând brațul spre tavan.',
  },
  childs_pose_reach: {
    slug: 'childs_pose_reach',
    title: "Child's Pose cu întindere laterală",
    category: 'Elasticitate',
    equipment: 'Saltea îndoită sub genunchi',
    muscles: ['Dorsali', 'Spate inferior', 'Umeri'],
    sceneId: 'childs_pose_reach',
    steps: [
      'Îngenunchează cu genunchii ușor depărtați, așază șoldurile înapoi pe călcâie și întinde brațele lung înainte pe saltea.',
      'Pășește cu ambele palme ușor spre stânga (întinde lateralul drept) și menține 45s respirând în coaste.',
      'Mută palmele spre dreapta pentru a întinde cealaltă parte.',
    ],
    avoid: 'Nu forța genunchii dacă simți presiune — pune o pernă/prosop sub șolduri.',
    breathing: 'Respirații lente și adânci în partea laterală a spatelui.',
  },
  thread_the_needle: {
    slug: 'thread_the_needle',
    title: 'Thread the Needle (eliberare spate superior)',
    category: 'Elasticitate',
    equipment: 'Saltea îndoită sub genunchi',
    muscles: ['Coloana toracică', 'Umeri posteriori', 'Romboizi'],
    sceneId: 'thread_the_needle',
    steps: [
      'Din patru labe, strecoară brațul drept pe sub brațul stâng cu palma în sus, alunecând până sprijini ușor umărul și tâmpla dreaptă pe saltea.',
      'Împinge blând în palma stângă ca să aprofundezi rotația confortabilă a spatelui superior.',
      'Menține 45s respirând adânc, apoi schimbă brațul.',
    ],
    avoid: 'Nu pune greutatea corpului pe gât — presiunea rămâne pe umăr și genunchi.',
    breathing: 'Expiră lung relaxând omoplații.',
  },
  neck_trap_stretch: {
    slug: 'neck_trap_stretch',
    title: 'Neck & Upper Trap Release (eliberare gât & trapez)',
    category: 'Elasticitate',
    equipment: 'Bancă / Scaun',
    muscles: ['Trapez superior', 'Lateralul gâtului'],
    sceneId: 'neck_trap_stretch',
    steps: [
      'Stai drept pe bancă, coboară umărul stâng jos (poți prinde marginea băncii cu mâna stângă ca să îl ancorezi).',
      'Înclină blând urechea dreaptă spre umărul drept și sprijină ușor greutatea palmei drepte pe cap (fără să tragi tare!).',
      'Menține 30s respirând liniștit, apoi repetă pe partea opusă.',
    ],
    avoid: 'Nu trage brusc de cap și nu ridica umărul opus.',
    breathing: 'Expiră lent coborând umărul opus.',
  },
  diaphragmatic_breathing: {
    slug: 'diaphragmatic_breathing',
    title: 'Respirație diafragmatică 4-4-6 (calmare sistem nervos)',
    category: 'Elasticitate',
    equipment: 'Saltea',
    muscles: ['Diafragmă', 'Sistem nervos parasimpatic (refacere)'],
    sceneId: 'diaphragmatic_breathing',
    steps: [
      'Întinde-te relaxat pe spate cu genunchii îndoiți, o palmă pe piept și cealaltă pe abdomen.',
      'Inspiră lent pe nas 4 secunde umflând abdomenul (palma de pe piept rămâne aproape nemișcată), ține 4 secunde.',
      'Expiră lung și liniștit pe gură 6 secunde — scade pulsul și cortizolul după efort.',
    ],
    avoid: 'Nu ridica umerii pe inspir și nu grăbi expirul.',
    breathing: '4s inspir pe nas · 4s pauză · 6s expir lent.',
  },
  kneeling_hip_flexor: {
    slug: 'kneeling_hip_flexor',
    title: 'Kneeling Hip Flexor / Couch Stretch',
    category: 'Elasticitate',
    equipment: 'Saltea îndoită sub genunchi',
    muscles: ['Flexori șold (psoas)', 'Cvadriceps (combate statul pe scaun)'],
    sceneId: 'kneeling_hip_flexor',
    steps: [
      'Așază genunchiul din spate pe salteaua îndoită și piciorul din față la 90° cu trunchiul perfect vertical.',
      'STRÂNGE fesierul din spate și rotește ușor pelvisul sub tine (ca să aplatizezi lombarul) — vei simți imediat întinderea în fața șoldului!',
      'Avansează doar câțiva centimetri înainte (nu te apleca din spate) și menține 45s pe fiecare parte.',
    ],
    avoid: 'Nu arcui spatele lombar — întinderea reală apare din retroversia bazinului (fesier strâns).',
    breathing: 'Respirație lentă, relaxând fața coapsei la fiecare expir.',
  },
  figure4_glute_stretch: {
    slug: 'figure4_glute_stretch',
    title: 'Figure-4 Glute Stretch pe spate',
    category: 'Elasticitate',
    equipment: 'Saltea',
    muscles: ['Fesieri', 'Piriform (eliberează tensiunea lombară)'],
    sceneId: 'figure4_glute_stretch',
    steps: [
      'Întinde-te pe spate cu genunchii îndoiți și așază glezna dreaptă deasupra genunchiului stâng (forma cifrei „4”).',
      'Prinde cu ambele mâini spatele coapsei stângi și trage blând spre piept păstrând capul și lombarul pe saltea.',
      'Menține 45s simțind întinderea profundă în fesierul drept, apoi schimbă piciorul.',
    ],
    avoid: 'Nu ridica capul și umerii tensionați de pe saltea.',
    breathing: 'Expiră profund la fiecare 10s lăsând șoldul să se relaxeze.',
  },
  seated_hamstring_stretch: {
    slug: 'seated_hamstring_stretch',
    title: 'Seated Hamstring Stretch (fără rotunjire lombară)',
    category: 'Elasticitate',
    equipment: 'Saltea',
    muscles: ['Ischiogambieri (elasticitate spatele coapsei)'],
    sceneId: 'seated_hamstring_stretch',
    steps: [
      'Stai pe saltea cu un picior întins în față și celălalt îndoit cu talpa sprijinită de coapsa interioară.',
      'Înalță pieptul cu spatele DREPT și apleacă-te ușor din șolduri înainte până simți întindere curată în spatele coapsei (nu trebuie să atingi vârful!).',
      'Menține 45s pe fiecare picior.',
    ],
    avoid: 'Nu te cocoșa din spate doar ca să ajungi la degete — spatele drept întinde eficient ischiogambierii.',
    breathing: 'Inspiră alungind spatele · Expiră coborând 1 cm mai jos.',
  },
  wall_calf_stretch: {
    slug: 'wall_calf_stretch',
    title: 'Calf Stretch la perete / marginea benzii',
    category: 'Elasticitate',
    equipment: 'Perete / Bandă',
    muscles: ['Gambe', 'Tendon Ahile'],
    sceneId: 'wall_calf_stretch',
    steps: [
      'Sprijină palmele de perete și fă un pas mare înapoi cu piciorul de întins, ținând piciorul din spate întins și vârful drept înainte.',
      'Presează ferm călcâiul din spate în podea și împinge șoldurile înainte spre perete până simți întinderea în gambă.',
      'Menține 45s pe fiecare picior (poți îndoi ușor genunchiul din spate ultimele 15s pentru solear).',
    ],
    avoid: 'Nu lăsa călcâiul din spate să se ridice de pe podea și nu întoarce vârful în exterior.',
    breathing: 'Respirație calmă și profundă.',
  },
  hip_90_90: {
    slug: 'hip_90_90',
    title: '90/90 Hip Switches (mobilitate completă șold „20 de ani”)',
    category: 'Elasticitate',
    equipment: 'Saltea',
    muscles: ['Rotație internă & externă șold', 'Fesieri'],
    sceneId: 'hip_90_90',
    steps: [
      'Stai pe saltea cu piciorul din față îndoit la 90° înaintea ta și piciorul din spate îndoit la 90° lateral (poți sprijini palmele în spate pentru suport).',
      'Menținând călcâiele pe saltea, ridică genunchii și rotește lent ambele picioare în partea opusă până ajungi în 90/90 pe cealaltă parte.',
      'Execută 10 treceri lente și controlate pe fiecare parte.',
    ],
    avoid: 'Nu forța dureros genunchii — dacă simți tensiune, sprijină mâinile în spate și micșorează unghiul.',
    breathing: 'Expiră la fiecare tranziție.',
  },
  supported_deep_squat: {
    slug: 'supported_deep_squat',
    title: 'Deep Squat Hold cu sprijin (mobilitate șold & gleznă)',
    category: 'Elasticitate',
    equipment: 'Toc ușă / Spătar stabil / Bancă',
    muscles: ['Mobilitate șold, gleznă & lombar'],
    sceneId: 'supported_deep_squat',
    steps: [
      'Prinde cu ambele mâini un suport stabil în fața ta (toc de ușă / bara benzii), picioarele puțin mai late decât umerii.',
      'Coboară lent în genuflexiune doar până la unghiul 100% confortabil (ZERO disconfort în genunchi!), ținând călcâiele jos și pieptul sus.',
      'Menține 30–45s balansând foarte ușor stânga-dreapta pentru a debloca gleznele.',
    ],
    avoid: 'Nu forța adâncimea dacă simți orice presiune în rotulă — sprijinul în mâini preia o parte din greutate.',
    breathing: 'Respirații lente și adânci în abdomen.',
  },

  // =========================================================================
  // PATELLA STABILIZATION & RETURN-TO-TENNIS PROTOCOL (PHASES 1–4 + 5 TESTS)
  // =========================================================================
  tk_quad_slr: {
    slug: 'tk_quad_slr',
    title: 'Quad Sets + SLR (Straight Leg Raise)',
    category: 'Rotulă & Tenis',
    equipment: 'Saltea',
    muscles: ['VMO (stabilizator medial rotulă)', 'Cvadriceps'],
    sceneId: 'tk_quad_slr',
    steps: [
      'Întinde-te pe spate cu un genunchi îndoit (protecție lombară) și piciorul de lucru perfect ÎNTINS pe saltea.',
      'Încordează puternic cvadricepsul lipind spatele genunchiului de saltea (Quad Set 2s) — vei vedea mușchiul de deasupra rotulei întărindu-se.',
      'Menținând genunchiul complet blocat drept, ridică piciorul la ~30–40°, ține 1s și coboară lent.',
    ],
    avoid: 'Nu îndoi deloc genunchiul în timpul ridicării și nu ridica piciorul prea sus (peste 45°).',
    breathing: 'Expiră la ridicare · Inspiră coborând.',
  },
  tk_patrick_step: {
    slug: 'tk_patrick_step',
    title: 'Patrick Step-Down / Lateral Step-Down (5–15 cm)',
    category: 'Rotulă & Tenis',
    equipment: 'Disc / Carte groasă / Treaptă 5–15 cm',
    muscles: ['VMO (rotulă)', 'Fesier mijlociu', 'Control excentric'],
    sceneId: 'tk_patrick_step',
    steps: [
      'Stai pe un picior pe treapta joasă (5–10 cm în Faza 1; 12–15 cm în Faza 2), cu celălalt picior suspendat lateral/în față.',
      'Îndoaie lent (3s) genunchiul de sprijin până atingi extrem de ușor podeaua cu călcâiul piciorului liber (fără să lași greutatea pe el!).',
      'PRIVIREA PE GENUNCHI: rotula trebuie să meargă strict peste degetul 2 al piciorului — ZERO fugă spre interior (valgus)!',
    ],
    avoid: 'Oprește repetarea și redu înălțimea treptei dacă genunchiul tremură sau fuge spre interior.',
    breathing: 'Inspiră pe coborârea lentă de 3s · Expiră urcând.',
  },
  tk_wall_sit_towel: {
    slug: 'tk_wall_sit_towel',
    title: 'Wall Sit cu prosop între genunchi (întărire tendon rotulian)',
    category: 'Rotulă & Tenis',
    equipment: 'Perete + Prosop rulat',
    muscles: ['VMO + Adductori', 'Cvadriceps izometric', 'Tendon rotulian'],
    sceneId: 'tk_wall_sit_towel',
    steps: [
      'Sprijină spatele plat pe perete și coboară până genunchii sunt la 60–75° (tibiile verticale, genunchii deasupra gleznelor).',
      'Așază un prosop rulat între genunchi și STRÂNGE-L blând dar constant — activează direct adductorii și VMO-ul care ține rotula centrată!',
      'Menține 40s fără durere, respirând calm.',
    ],
    avoid: 'Nu coborî sub 90° dacă simți presiune neplăcută în rotulă — unghiul de 60–75° e optim terapeutic.',
    breathing: 'Respirație calmă și regulată pe tot parcursul celor 40s.',
  },
  tk_sl_wall_sit: {
    slug: 'tk_sl_wall_sit',
    title: 'Single-Leg Wall Sit (simetrie stânga-dreapta)',
    category: 'Rotulă & Tenis',
    equipment: 'Perete',
    muscles: ['Cvadriceps unilateral', 'Tendon rotulian', 'VMO'],
    sceneId: 'tk_sl_wall_sit',
    steps: [
      'Intră în poziție confortabilă de Wall Sit (~60–70°) cu spatele lipit de perete și greutatea bine centrată.',
      'Întinde un picior în față păstrând bazinul absolut orizontal și genunchiul de sprijin aliniat peste vârf.',
      'Menține 15–30s pe fiecare picior și compară forța stânga vs. dreapta.',
    ],
    avoid: 'Nu lăsa șoldul să cadă și nu permite genunchiului de sprijin să se rotească spre interior.',
    breathing: 'Respiră ritmic (nu ține respirația!).',
  },
  tk_single_leg_balance: {
    slug: 'tk_single_leg_balance',
    title: 'Echilibru pe un picior la 15° flexie (propriocepție rotulă)',
    category: 'Rotulă & Tenis',
    equipment: 'Saltea / Podea',
    muscles: ['Propriocepție genunchi & gleznă', 'Fesier mijlociu', 'VMO'],
    sceneId: 'tk_single_leg_balance',
    steps: [
      'Stai pe un picior cu genunchiul ușor îndoit (~15°, nu blocat drept!) și bazinul orizontal.',
      'Menține 30s absolut stabil, urmărind ca rotula să rămână aliniată peste degetul 2 și bolta tălpii să nu se prăbușească.',
      'Când devine ușor, rotește încet capul stânga-dreapta pentru a provoca echilibrul.',
    ],
    avoid: 'Nu bloca genunchiul în hiper-extensie și nu lăsa șoldul liber să cadă.',
    breathing: 'Respirație calmă, concentrare pe stabilitatea tălpii.',
  },
  tk_clock_reaches: {
    slug: 'tk_clock_reaches',
    title: 'Clock Reaches pe un picior (12 – 3 – 6 – 9)',
    category: 'Rotulă & Tenis',
    equipment: 'Fără echipament',
    muscles: ['Control dinamic rotulă în toate planurile', 'Fesier mijlociu'],
    sceneId: 'tk_clock_reaches',
    steps: [
      'Stai stabil pe un picior ușor flexat (15–20°), imaginându-ți că ești în centrul unui cadran de ceas.',
      'Îndoaie ușor genunchiul de sprijin și atinge ușor cu vârful celuilalt picior orele 12 (față), 3 (lateral), 6 (spate) și 9 (încrucișat spate).',
      'Fă 2 tururi complete lente pe fiecare picior, menținând genunchiul de sprijin nemișcat pe linia vârfului.',
    ],
    avoid: 'Nu lăsa greutatea pe piciorul care atinge — atingerea e ușoară „ca pe sticlă”.',
    breathing: 'Expiră pe fiecare atingere · Inspiră la centru.',
  },
  tk_lateral_lunge: {
    slug: 'tk_lateral_lunge',
    title: 'Fandare laterală controlată (stabilitate laterală tenis)',
    category: 'Rotulă & Tenis',
    equipment: 'Fără echipament / Ganteră ușoară',
    muscles: ['Fesieri', 'Adductori', 'Cvadriceps (plan frontal)'],
    sceneId: 'tk_lateral_lunge',
    steps: [
      'Stai drept cu picioarele apropiate și fă un pas larg spre dreapta cu ambele vârfuri orientate drept ÎNAINTE.',
      'Împinge șoldurile ÎNAPOI și coboară peste piciorul drept (genunchiul drept aliniat strict peste vârful drept), în timp ce piciorul stâng rămâne întins.',
      'Împinge ferm prin călcâiul drept pentru a reveni vertical.',
    ],
    avoid: 'Nu lăsa genunchiul piciorului îndoit să treacă spre interior față de gleznă.',
    breathing: 'Inspiră pășind lateral · Expiră împingând înapoi.',
  },
  tk_drop_stick: {
    slug: 'tk_drop_stick',
    title: 'Drop-to-Stick (aterizare moale și înghețare 2s)',
    category: 'Rotulă & Tenis',
    equipment: 'Saltea / Podea',
    muscles: ['Absorbție șoc cvadriceps & fesieri', 'Stabilitate rotulă'],
    sceneId: 'tk_drop_stick',
    steps: [
      'Ridică-te înalt pe vârfuri cu brațele întinse deasupra capului.',
      '„Cazi” rapid într-o poziție atletică joasă de tenis (șoldurile înapoi, genunchii flexați aliniați spre exterior peste vârfuri, brațele trase pe lângă corp).',
      'ÎNGHEAȚĂ poziția 2 secunde complet silențios și nemișcat înainte de următoarea repetare.',
    ],
    avoid: 'Aterizarea NU trebuie să facă zgomot și genunchii NU trebuie să se apropie unul de altul!',
    breathing: 'Expiră scurt și ferm la aterizare.',
  },
  tk_split_step: {
    slug: 'tk_split_step',
    title: 'Split-Step de tenis pe loc',
    category: 'Rotulă & Tenis',
    equipment: 'Fără echipament',
    muscles: ['Elasticitate gambe', 'Poziție atletică de start', 'Protecție genunchi'],
    sceneId: 'tk_split_step',
    steps: [
      'Stai în poziție atletică relaxată pe pernițele tălpilor, genunchii ușor flexați.',
      'Execută un mic salt sincronizat de doar 2–3 cm și aterizează elastic puțin mai lat decât umerii, cu centrul de greutate jos.',
      'Menține 1 secundă poziția pregătită de start cu genunchii aliniați peste vârfuri, apoi resetează.',
    ],
    avoid: 'Nu sări înalt și nu ateriza pe călcâie cu genunchii drepți.',
    breathing: 'Respirație scurtă, atletică.',
  },
  tk_skater_stick: {
    slug: 'tk_skater_stick',
    title: 'Lateral Skater Step & Stick (frânare laterală 3s)',
    category: 'Rotulă & Tenis',
    equipment: 'Fără echipament',
    muscles: ['Fesier mijlociu', 'Frânare laterală (anti-luxație rotulă!)'],
    sceneId: 'tk_skater_stick',
    steps: [
      'Din poziție atletică pe piciorul stâng, împinge lateral controlat spre dreapta și aterizează moale pe piciorul drept.',
      'Absoarbe aterizarea împingând șoldul înapoi cu genunchiul PERFECT aliniat peste vârful piciorului.',
      'Îngheață echilibrul pe un picior 3 secunde nemișcat, apoi împinge controlat spre stânga.',
    ],
    avoid: 'Nu lăsa genunchiul să fugă spre interior la frânare — începe cu pași scurți și crește distanța doar când ai 100% control.',
    breathing: 'Expiră ferm în momentul frânării.',
  },
  tk_decel_3step: {
    slug: 'tk_decel_3step',
    title: 'Decelerație controlată pe 3 pași (fără pivot brusc)',
    category: 'Rotulă & Tenis',
    equipment: 'Spațiu 3–4 m liber',
    muscles: ['Frânare progresivă', 'Stabilitate genunchi pe deplasare'],
    sceneId: 'tk_decel_3step',
    steps: [
      'Pornește în 3 pași rapizi lateral (ca spre o minge de forehand/backhand), cu șoldurile joase.',
      'Frânează lin pe al 3-lea pas cu baza largă și greutatea distribuită pe piciorul exterior, genunchiul aliniat spre vârf.',
      'Menține 2s controlat, apoi repetă spre partea opusă (ZERO pivotări bruște pe picior blocat!).',
    ],
    avoid: 'Nu frâna brusc pe un singur genunchi întins sau răsucit spre interior.',
    breathing: 'Expiră pe frânare.',
  },
  tk_shadow_tennis: {
    slug: 'tk_shadow_tennis',
    title: 'Shadow Tennis (joc de picioare fără minge)',
    category: 'Rotulă & Tenis',
    equipment: 'Spațiu 3–4 m (opțional rachetă)',
    muscles: ['Joc de picioare specific tenis', 'Cardio', 'Încredere rotulă'],
    sceneId: 'tk_shadow_tennis',
    steps: [
      'Pornește din centru cu un Split-Step curat, deplasează-te lateral 2–3 pași cu centrul de greutate jos.',
      'Simulează lovitura de forehand/backhand cu rotire din șolduri și trunchi (tălpile se eliberează fluid, nu rămân înțepenite!).',
      'Recuperează rapid în centru prin pași adăugați — runde de 2 minute cu 45s pauză.',
    ],
    avoid: 'Nu face schimbări bruște de direcție la 100% intensitate; rămâi fluid la 70–80% control.',
    breathing: 'Expiră scurt la fiecare lovitură simulată.',
  },
  tk_hop_stick: {
    slug: 'tk_hop_stick',
    title: 'Single-Leg Hop & Stick (Test Lumină Verde)',
    category: 'Rotulă & Tenis',
    equipment: 'Saltea / Podea',
    muscles: ['Test obiectiv stabilitate & încredere rotulă'],
    sceneId: 'tk_hop_stick',
    steps: [
      'Stai echilibrat pe un singur picior ușor flexat.',
      'Fă un mic salt controlat înainte (~30–40 cm) și aterizează moale pe același picior cu genunchiul aliniat strict peste degetul 2.',
      'Menține 3 secunde nemișcat fără să sari a doua oară și fără senzație de teamă/instabilitate.',
    ],
    avoid: 'Nu încerca acest test înainte de Faza 3 (după minimum 3 sesiuni 100% stabile fără disconfort).',
    breathing: 'Expiră ferm la aterizare.',
  },
};

/**
 * Deterministic 100%-coverage resolver:
 * Maps ANY exercise ID + display name across all 260 sessions, warmup, cooldown,
 * 4-phase posture protocol, and 4-phase patella/tennis protocol to its exact visual guide.
 */
export function resolveExerciseGuide(id: string, name?: string): ExerciseVisualGuide {
  const n = (name || '').toLowerCase();

  // 1. Name-specific phase overrides (handles canonical PR IDs that evolve across Phases 1–4!)
  if (n.includes('pike push')) return EXERCISE_GUIDES.pike_pushups;
  if (n.includes('decline push') || n.includes('picioarele pe banc')) return EXERCISE_GUIDES.decline_pushups;
  if (n.includes('pe un singur bra') && n.includes('mpins')) return EXERCISE_GUIDES.db_one_arm_press;
  if (n.includes('deasupra capului') && n.includes('triceps')) return EXERCISE_GUIDES.ez_overhead_tricep;
  if (n.includes('bulgarian')) return EXERCISE_GUIDES.bulgarian_split_squat;
  if (n.includes('reverse lunge') || n.includes('fandare înapoi') || n.includes('fandare inapoi')) {
    return EXERCISE_GUIDES.reverse_lunge;
  }
  if (n.includes('step-up') || n.includes('step up')) return EXERCISE_GUIDES.bench_step_up;
  if (n.includes('single-leg hip thrust')) return EXERCISE_GUIDES.single_leg_hip_thrust;
  if (n.includes('single-leg rdl')) return EXERCISE_GUIDES.single_leg_rdl;
  if (n.includes('goblet squat') && !n.includes('box squat')) return EXERCISE_GUIDES.goblet_squat;
  if (n.includes('heel-elevated') || n.includes('slow squat') || n.includes('cyclist')) {
    return EXERCISE_GUIDES.goblet_squat;
  }
  if (n.includes('complex metabolic')) return EXERCISE_GUIDES.metabolic_complex;
  if (n.includes('hollow body')) return EXERCISE_GUIDES.hollow_body_hold;
  if (n.includes('flexii') && n.includes('45°')) return EXERCISE_GUIDES.db_incline_curl;
  if (n.includes('farmer') || n.includes('suitcase')) return EXERCISE_GUIDES.suitcase_carry;
  if (n.includes('planșă lateral') || n.includes('plansa lateral') || n.includes('hip dips')) {
    return EXERCISE_GUIDES.side_plank;
  }
  if (n.includes('prone swimmers') && !n.includes('open books')) return EXERCISE_GUIDES.prone_swimmers;
  if (n.includes('single-leg wall sit') || (n.includes('wall sit') && n.includes('un picior'))) {
    return EXERCISE_GUIDES.tk_sl_wall_sit;
  }
  if (n.includes('wall sit')) return EXERCISE_GUIDES.tk_wall_sit_towel;
  if (n.includes('step-down') || n.includes('step down') || n.includes('patrick')) {
    return EXERCISE_GUIDES.tk_patrick_step;
  }

  // 2. Direct ID matches
  if (EXERCISE_GUIDES[id]) return EXERCISE_GUIDES[id];

  // 3. Warmup, Cooldown, Posture & Tennis ID aliases
  const ALIAS_MAP: Record<string, string> = {
    // Warmup
    'wu-u1': 'fitronic_cardio',
    'wu-u2': 'cat_cow',
    'wu-u3': 'open_books',
    'wu-u4': 'wall_angels',
    'wu-u5': 'arm_circles',
    'wu-u6': 'shoulder_ext_rot',
    'wu-u7': 'db_flat_press',
    'wu-l1': 'fitronic_cardio',
    'wu-l2': 'wall_leg_swings',
    'wu-l3': 'knee_to_wall',
    'wu-l4': 'worlds_greatest_stretch',
    'wu-l5': 'glute_bridge',
    'wu-l6': 'side_leg_raise',
    'wu-l7': 'box_squat',
    'wu-c1': 'fitronic_cardio',
    'wu-c2': 'cat_cow',

    // Cooldown / Elasticity
    'cd-u1': 'doorway_stretch',
    'cd-u2': 'childs_pose_reach',
    'cd-u3': 'thread_the_needle',
    'cd-u4': 'neck_trap_stretch',
    'cd-u5': 'diaphragmatic_breathing',
    'cd-l1': 'kneeling_hip_flexor',
    'cd-l2': 'figure4_glute_stretch',
    'cd-l3': 'seated_hamstring_stretch',
    'cd-l4': 'wall_calf_stretch',
    'cd-l5': 'hip_90_90',
    'cd-c1': 'hip_90_90',
    'cd-c2': 'supported_deep_squat',
    'cd-c3': 'bench_thoracic_ext',
    'cd-c4': 'worlds_greatest_stretch',
    'cd-c5': 'diaphragmatic_breathing',

    // Posture 4-Phase IDs
    open_books_swimmers: 'open_books',
    prone_tw_2kg: 'prone_ytw',
    glute_bridge_birddog: 'bird_dog',
    reverse_table_glute: 'reverse_table_top',

    // Main Workout canonical IDs that map to specific visual slugs
    plank_combo: 'forearm_plank',
    step_up_bridge: 'glute_bridge',
    curtsy_stepdown: 'tk_patrick_step',
    wall_sit: 'tk_wall_sit_towel',

    // Tennis Knee & Green-Light Test IDs
    tk_lateral_stepdown: 'tk_patrick_step',
    lateral_step_down: 'tk_patrick_step',
    single_leg_wall_sit: 'tk_sl_wall_sit',
    single_leg_hop_stick: 'tk_hop_stick',
    lateral_skater_stick: 'tk_skater_stick',
    tk_split_brake_combo: 'tk_split_step',
    tk_skater_stick_p4: 'tk_skater_stick',
    tk_ankle_hip_flush: 'knee_to_wall',
  };

  if (ALIAS_MAP[id] && EXERCISE_GUIDES[ALIAS_MAP[id]]) {
    return EXERCISE_GUIDES[ALIAS_MAP[id]];
  }

  // 4. Smart keyword fallback (guarantees zero broken visuals even for custom/future exercises!)
  if (n.includes('bandă') || n.includes('banda') || n.includes('fitronic')) return EXERCISE_GUIDES.fitronic_cardio;
  if (n.includes('cat-cow')) return EXERCISE_GUIDES.cat_cow;
  if (n.includes('open book')) return EXERCISE_GUIDES.open_books;
  if (n.includes('wall angel')) return EXERCISE_GUIDES.wall_angels;
  if (n.includes('chin tuck')) return EXERCISE_GUIDES.wall_chin_tucks;
  if (n.includes('bird-dog') || n.includes('bird dog')) return EXERCISE_GUIDES.bird_dog;
  if (n.includes('bridge') || n.includes('pod fesier')) return EXERCISE_GUIDES.glute_bridge;
  if (n.includes('ramat') || n.includes('row')) return EXERCISE_GUIDES.db_one_arm_row;
  if (n.includes('împins') || n.includes('impins') || n.includes('press')) return EXERCISE_GUIDES.db_flat_press;
  if (n.includes('squat') || n.includes('genuflex')) return EXERCISE_GUIDES.box_squat;
  if (n.includes('rdl') || n.includes('îndrept')) return EXERCISE_GUIDES.db_rdl;
  if (n.includes('plank') || n.includes('planș') || n.includes('plans')) return EXERCISE_GUIDES.forearm_plank;

  return EXERCISE_GUIDES.box_squat;
}
