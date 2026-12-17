import type { BuildingId, CityComputation, CronicaState, DailyLog } from '../types/cronica';
import { daysBetweenISO, getTodayISO } from './cityEngine';

export interface VillagerProfile {
  id: string;
  name: string;
  role: string;
  cloak: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  duration: number;
  delay: number;
}

export interface VillagerSpeech {
  villager: VillagerProfile;
  quote: string;
  actionLabel?: string;
  actionTarget?: BuildingId | 'taverna' | 'capsules' | 'chronicler' | 'build_mode';
}

export const VALLEY_VILLAGERS: VillagerProfile[] = [
  {
    id: 'apothecary-radu',
    name: 'Radu',
    role: 'Apotecarul Fântânii',
    cloak: '#355E43',
    x1: 50,
    y1: 55,
    x2: 67,
    y2: 59,
    duration: 21,
    delay: 2,
  },
  {
    id: 'blacksmith-ion',
    name: 'Ion',
    role: 'Fierarul Cazarmei',
    cloak: '#8C3B2B',
    x1: 48,
    y1: 40,
    x2: 49,
    y2: 55,
    duration: 18,
    delay: 0,
  },
  {
    id: 'librarian-elena',
    name: 'Elena',
    role: 'Bibliotecara',
    cloak: '#3C5975',
    x1: 29,
    y1: 45,
    x2: 48,
    y2: 54,
    duration: 22,
    delay: 5,
  },
  {
    id: 'innkeeper-maria',
    name: 'Maria',
    role: 'Hangița Tavernei',
    cloak: '#634A6E',
    x1: 29,
    y1: 63,
    x2: 48,
    y2: 55,
    duration: 23,
    delay: 3,
  },
  {
    id: 'merchant-andrei',
    name: 'Andrei',
    role: 'Negustorul Ghildei',
    cloak: '#9C6B32',
    x1: 49,
    y1: 56,
    x2: 47,
    y2: 75,
    duration: 19,
    delay: 1,
  },
  {
    id: 'chronicler-petru',
    name: 'Petru',
    role: 'Cronicarul Bătrân',
    cloak: '#7A5438',
    x1: 61,
    y1: 41,
    x2: 50,
    y2: 54,
    duration: 21,
    delay: 6,
  },
  {
    id: 'watchman-matei',
    name: 'Matei',
    role: 'Străjerul Ceasului',
    cloak: '#4D6B48',
    x1: 67,
    y1: 61,
    x2: 50,
    y2: 75,
    duration: 20,
    delay: 4,
  },
  {
    id: 'builder-vlad',
    name: 'Vlad',
    role: 'Meșterul Constructor',
    cloak: '#874D3C',
    x1: 46,
    y1: 76,
    x2: 29,
    y2: 65,
    duration: 24,
    delay: 7,
  },
];

/**
 * Generates a live, personal dialogue line for any valley villager directly from today's real database.
 */
export function buildVillagerSpeech(
  villager: VillagerProfile,
  state: CronicaState,
  city: CityComputation,
  todayLog: DailyLog,
  todayISO = getTodayISO()
): VillagerSpeech {
  switch (villager.id) {
    case 'apothecary-radu': {
      const drankMl = todayLog.waterMl || 0;
      const remainingMl = Math.max(0, 2000 - drankMl);
      if (remainingMl > 0) {
        const remL = (remainingMl / 1000).toFixed(remainingMl % 1000 === 0 ? 0 : 1);
        return {
          villager,
          quote: `Fântâna așteaptă — mai ai ${remL} L de lichide până la ținta ta ideală de 2 L azi.`,
          actionLabel: 'Deschide Fântâna',
          actionTarget: 'apothecary',
        };
      }
      const bonusNote = drankMl > 2000 ? ` (+${((drankMl - 2000) / 1000).toFixed(2)} L bonus!)` : '';
      if (todayLog.habits.menu_respected && todayLog.habits.no_junk) {
        return {
          villager,
          quote: `Grădina înflorește! Ținta de 2 L atinsă${bonusNote} și zero junk food azi — colesterolul LDL scade zi după zi.`,
          actionLabel: 'Vezi Meniul',
          actionTarget: 'apothecary',
        };
      }
      return {
        villager,
        quote: `Hidratarea e bifată (2 L${bonusNote})! Nu uita de fibrele solubile (ovăz, in măcinat, legume gătite).`,
        actionLabel: 'Vezi Protocolul Greger',
        actionTarget: 'apothecary',
      };
    }

    case 'blacksmith-ion': {
      const prWorkout = state.workouts.find((w) => w.prBrokenNames && w.prBrokenNames.length > 0);
      if (prWorkout && prWorkout.prBrokenNames) {
        return {
          villager,
          quote: `Fierarul încă vorbește despre recordul tău nou la ${prWorkout.prBrokenNames[0]} (${prWorkout.date})!`,
          actionLabel: 'Vezi PR-urile',
          actionTarget: 'barracks',
        };
      }
      if (!todayLog.habits.back_routine) {
        return {
          villager,
          quote: `10 minute pentru spate (Cat-Cow, Bird-Dog, Wall Angels) îți țin coloana tânără. Le bifăm azi?`,
          actionLabel: 'Deschide Cazarma',
          actionTarget: 'barracks',
        };
      }
      if (city.stats.totalWorkouts > 0) {
        return {
          villager,
          quote: `Au răsunat greutățile în vale: ${(city.stats.totalTonnageKg / 1000).toFixed(1)} tone ridicate în ${city.stats.totalWorkouts} sesiuni!`,
          actionLabel: 'Antrenament Nou',
          actionTarget: 'barracks',
        };
      }
      return {
        villager,
        quote: `Nicovala e caldă și banca de acasă te așteaptă — primul antrenament pune piatră solidă la ziduri!`,
        actionLabel: 'Intră în Cazarmă',
        actionTarget: 'barracks',
      };
    }

    case 'librarian-elena': {
      const readingBook = state.books.find((b) => b.status === 'reading') || state.books[0];
      if (readingBook && readingBook.status !== 'finished') {
        const left = Math.max(0, readingBook.totalPages - readingBook.currentPage);
        return {
          villager,
          quote: `Am păstrat lampa aprinsă pentru „${readingBook.title}” — mai ai ${left} pagini până la ultima filă.`,
          actionLabel: 'Loghează Pagini',
          actionTarget: 'library',
        };
      }
      if (city.stats.totalBooksFinished > 0) {
        return {
          villager,
          quote: `Rafturile strălucesc! Ai terminat deja ${city.stats.totalBooksFinished} ${city.stats.totalBooksFinished === 1 ? 'carte' : 'cărți'} și ${city.stats.totalPagesRead} pagini reale.`,
          actionLabel: 'Deschide Biblioteca',
          actionTarget: 'library',
        };
      }
      return {
        villager,
        quote: `15 minute de citit înainte de culcare aduc liniște și pergamente noi pentru Turnul Cărturarului.`,
        actionLabel: 'Deschide Biblioteca',
        actionTarget: 'library',
      };
    }

    case 'innkeeper-maria': {
      const latestExp = (state.experiences || [])[0];
      if (latestExp) {
        return {
          villager,
          quote: `În Tavernă încă se povestește cu zâmbet despre „${latestExp.title}” (${latestExp.rating}★${latestExp.withWhom ? `, ${latestExp.withWhom}` : ''})!`,
          actionLabel: 'Deschide Taverna',
          actionTarget: 'taverna',
        };
      }
      return {
        villager,
        quote: `Viața nu e doar disciplină — treci pe la Tavernă să păstrezi filmele, jocurile și locurile faine din Iași!`,
        actionLabel: 'Intră în Tavernă',
        actionTarget: 'taverna',
      };
    }

    case 'merchant-andrei': {
      if (todayLog.habits.deep_work) {
        return {
          villager,
          quote: `Munca de azi a umplut visteria! Ai strâns ${city.stats.houseSavingsRon.toLocaleString('ro-RO')} RON spre mobila casei.`,
          actionLabel: 'Vezi Trezoreria',
          actionTarget: 'guild',
        };
      }
      if (state.outreachContacts.length > 0) {
        return {
          villager,
          quote: `Ghilda are ${state.outreachContacts.length} contacte în registru — o sesiune de Deep Work poate aduce următorul contract foto!`,
          actionLabel: 'Pornește Deep Work',
          actionTarget: 'guild',
        };
      }
      return {
        villager,
        quote: `Motivația apare după primele 10 minute. Pornește un bloc de 15–90 min în Ghildă și învinge inerția!`,
        actionLabel: 'Deschide Ghilda',
        actionTarget: 'guild',
      };
    }

    case 'chronicler-petru': {
      const capsules = state.timeCapsules || [];
      const readyCap = capsules.find((c) => !c.openedAt && c.unlockDate <= todayISO);
      if (readyCap) {
        return {
          villager,
          quote: `O scrisoare sigilată cu ceară te așteaptă chiar azi: „${readyCap.title}”! Rupe-i sigiliul!`,
          actionLabel: 'Desigilează Scrisoarea',
          actionTarget: 'capsules',
        };
      }
      const nextCap = capsules
        .filter((c) => !c.openedAt && c.unlockDate > todayISO)
        .sort((a, b) => a.unlockDate.localeCompare(b.unlockDate))[0];
      if (nextCap) {
        const daysLeft = Math.max(1, daysBetweenISO(todayISO, nextCap.unlockDate));
        return {
          villager,
          quote: `Păstrez sub sigiliu de ceară „${nextCap.title}” — se va deschide peste ${daysLeft} zile.`,
          actionLabel: 'Vezi Capsulele',
          actionTarget: 'capsules',
        };
      }
      if (city.currentStreak >= 2) {
        return {
          villager,
          quote: `Am notat cu cerneală aurie: ${city.currentStreak} zile la rând de constanță în ${state.profile.cityName}!`,
          actionLabel: 'Citește Cronica',
          actionTarget: 'chronicler',
        };
      }
      return {
        villager,
        quote: `Scrie azi o scrisoare către tine peste 6 luni — o voi ține sigilată cu ceară până în ziua aleasă.`,
        actionLabel: 'Scrie o Scrisoare',
        actionTarget: 'capsules',
      };
    }

    case 'watchman-matei': {
      const hour = new Date().getHours();
      if (hour >= 20) {
        return {
          villager,
          quote: `Turnul cu Ceas anunță liniștea serii: la 21:30 telefonul merge la încărcat departe de pat!`,
          actionLabel: 'Rutina de Seară',
          actionTarget: 'clocktower',
        };
      }
      if (todayLog.sleepHours) {
        return {
          villager,
          quote: `${todayLog.sleepHours} ore de somn consemnate — cel mai bun combustibil pentru o minte limpede!`,
          actionLabel: 'Turnul cu Ceas',
          actionTarget: 'clocktower',
        };
      }
      return {
        villager,
        quote: `Lumina dimineții și 8 ore de somn țin orașul viu. Notează-ți somnul de azi în Turnul cu Ceas.`,
        actionLabel: 'Turnul cu Ceas',
        actionTarget: 'clocktower',
      };
    }

    default: {
      return {
        villager,
        quote: `${state.profile.cityName} este ${city.townHallTitle} (TH ${city.townHallLevel}) · Ai ${city.resources.wood} Lemn și ${city.resources.stone} Piatră gata de construcție!`,
        actionLabel: 'Mod Construcție',
        actionTarget: 'build_mode',
      };
    }
  }
}
