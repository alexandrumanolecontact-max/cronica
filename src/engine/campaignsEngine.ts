import type { CityComputation, CronicaState } from '../types/cronica';

export type MonumentKind = 'monument_heart' | 'monument_guild' | 'monument_tennis';

export interface CampaignStepProgress {
  label: string;
  currentText: string;
  percent: number;
  done: boolean;
}

export interface LegendaryCampaignStatus {
  id: 'clean_heart' | 'first_5_photo' | 'back_on_court';
  title: string;
  subtitle: string;
  horizonLabel: string;
  domain: 'apothecary' | 'guild' | 'barracks';
  rewardMonumentName: string;
  rewardMonumentKind: MonumentKind;
  rewardNote: string;
  /** Fixed prestigious monument coordinates on the 3200x1800 Grand Valley map once unlocked */
  mapAnchor: { xPct: number; yPct: number };
  overallPercent: number;
  completed: boolean;
  steps: CampaignStepProgress[];
}

export function computeLegendaryCampaigns(
  state: CronicaState,
  city: CityComputation
): LegendaryCampaignStatus[] {
  const logs = Object.values(state.dailyLogs);

  // 1. Campania „Inimă Curată” (90 zile anti-LDL + profil lipidic retestat)
  const cleanDays = city.stats.cleanDietDays;
  const gregerDays = logs.filter((l) => (l.gregerItems?.length || 0) >= 4).length;
  const lipidEntries = state.measurements.filter((m) => typeof m.ldlCholesterol === 'number');
  const lipidRetested = lipidEntries.length >= 2;
  const cleanPct = Math.min(100, Math.round((cleanDays / 90) * 100));
  const gregerPct = Math.min(100, Math.round((gregerDays / 60) * 100));
  const lipidPct = lipidRetested ? 100 : lipidEntries.length === 1 ? 50 : 0;
  const heartOverall = Math.round(cleanPct * 0.5 + gregerPct * 0.25 + lipidPct * 0.25);

  // 2. Campania „Primii 5 Clienți Foto” (pipeline CRM Ghildă)
  const photoContacts = state.outreachContacts.filter((c) => c.contactType === 'fotografie' || c.contactType === 'parteneriat');
  const sentCount = photoContacts.filter((c) => c.status !== 'de_contactat').length;
  const activeConvos = photoContacts.filter((c) => ['discutie', 'oferta', 'rezervat'].includes(c.status)).length;
  const booked = photoContacts.filter((c) => c.status === 'rezervat').length;
  const sentPct = Math.min(100, Math.round((sentCount / 50) * 100));
  const convoPct = Math.min(100, Math.round((activeConvos / 10) * 100));
  const bookedPct = Math.min(100, Math.round((booked / 5) * 100));
  const guildOverall = Math.round(sentPct * 0.25 + convoPct * 0.25 + bookedPct * 0.5);

  // 3. Campania „Înapoi pe Teren” (32 antrenamente Lower pain-free + greutate țintă -> Teren Tenis)
  const painFreeLower = state.workouts.filter(
    (w) => (w.templateId === 'lower_a' || w.templateId === 'lower_b') && w.kneePainFree
  ).length;
  const lowerPct = Math.min(100, Math.round((painFreeLower / 32) * 100));
  const startKg = state.profile.startingWeightKg;
  const targetKg = state.profile.targetWeightKg;
  const latestKg = city.stats.latestWeightKg;
  const weightDrop = Math.max(0, startKg - latestKg);
  const weightGoal = Math.max(1, startKg - targetKg);
  const weightPct = Math.min(100, Math.round((weightDrop / weightGoal) * 100));
  const tennisOverall = Math.round(lowerPct * 0.65 + weightPct * 0.35);

  return [
    {
      id: 'clean_heart',
      title: 'Campania „Inimă Curată”',
      subtitle: '90 zile protocol anti-LDL & digestie blândă + noul profil lipidic',
      horizonLabel: '90 zile · Apotecar',
      domain: 'apothecary',
      rewardMonumentName: 'Apeductul Inimii',
      rewardMonumentKind: 'monument_heart',
      rewardNote: 'Ridică monumentul unic „Apeductul Inimii” lângă pârâu',
      mapAnchor: { xPct: 73.5, yPct: 50.0 },
      overallPercent: heartOverall,
      completed: cleanDays >= 90 && lipidRetested,
      steps: [
        {
          label: 'Zile meniu curat anti-LDL (<15–18g gr. sat.)',
          currentText: `${cleanDays} / 90 zile`,
          percent: cleanPct,
          done: cleanDays >= 90,
        },
        {
          label: 'Zile cu ≥4 elemente Greger sigure (in, ovăz, fructe pădure)',
          currentText: `${gregerDays} / 60 zile`,
          percent: gregerPct,
          done: gregerDays >= 60,
        },
        {
          label: 'Profil lipidic inițial + retestare LDL la 3 luni',
          currentText: `${lipidEntries.length} / 2 analize LDL`,
          percent: lipidPct,
          done: lipidRetested,
        },
      ],
    },
    {
      id: 'first_5_photo',
      title: 'Campania „Primii 5 Clienți Foto”',
      subtitle: 'Transformă portofoliul și outreach-ul din Iași în 5 contracte reale',
      horizonLabel: '90 zile · Ghildă',
      domain: 'guild',
      rewardMonumentName: 'Arcul Ghildei din Iași',
      rewardMonumentKind: 'monument_guild',
      rewardNote: 'Ridică monumentul unic „Arcul Ghildei” la răscrucea de sud',
      mapAnchor: { xPct: 37.5, yPct: 71.5 },
      overallPercent: guildOverall,
      completed: booked >= 5,
      steps: [
        {
          label: 'Propuneri & mesaje locale trimise în Iași',
          currentText: `${sentCount} / 50 mesaje`,
          percent: sentPct,
          done: sentCount >= 50,
        },
        {
          label: 'Discuții active & oferte trimise',
          currentText: `${activeConvos} / 10 discuții`,
          percent: convoPct,
          done: activeConvos >= 10,
        },
        {
          label: 'Contracte foto rezervate / semnate',
          currentText: `${booked} / 5 clienți`,
          percent: bookedPct,
          done: booked >= 5,
        },
      ],
    },
    {
      id: 'back_on_court',
      title: 'Campania „Înapoi pe Teren”',
      subtitle: 'Stabilizarea rotulelor + recompoziție corporală → Terenul de Tenis',
      horizonLabel: '120 zile · Cazarmă',
      domain: 'barracks',
      rewardMonumentName: 'Trofeul de Zgură',
      rewardMonumentKind: 'monument_tennis',
      rewardNote: 'Deblochează Terenul de Tenis + Monumentul „Trofeul de Zgură” pe hartă',
      mapAnchor: { xPct: 33.5, yPct: 57.0 },
      overallPercent: tennisOverall,
      completed: painFreeLower >= 32 && latestKg <= targetKg + 1,
      steps: [
        {
          label: 'Antrenamente Lower A/B fără durere în rotule',
          currentText: `${painFreeLower} / 32 sesiuni`,
          percent: lowerPct,
          done: painFreeLower >= 32,
        },
        {
          label: `Scădere în greutate spre ținta de ${targetKg} kg`,
          currentText: `${latestKg} kg (țintă ${targetKg} kg)`,
          percent: weightPct,
          done: latestKg <= targetKg + 1,
        },
      ],
    },
  ];
}
