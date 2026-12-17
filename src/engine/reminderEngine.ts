import type {
  CityComputation,
  CronicaState,
  DailyLog,
  ReminderRule,
  ReminderSettings,
  ReminderTargetView,
} from '../types/cronica';
import { DAILY_HABITS } from '../data/biblia2027';
import { getDayOfWeekRo, getTodayISO, isDaySuccessful } from './cityEngine';

const FIRED_STORAGE_KEY = 'cronica_reminders_fired_v1';
const DISMISSED_STORAGE_KEY = 'cronica_reminders_dismissed_v1';
const SNOOZE_STORAGE_KEY = 'cronica_reminders_snooze_v1';

export function createDefaultReminderRules(): ReminderRule[] {
  return [
    {
      id: 'rem-morning',
      title: 'Ancora de Dimineață',
      body: '500 ml apă + 10 min rutină spate + lumină naturală fără telefon!',
      time: '06:30',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'morning_anchor',
      targetView: 'citadel',
    },
    {
      id: 'rem-deepwork',
      title: 'Bloc Deep Work (Foto / QA)',
      body: '90 min de focus real fără telefon. Dacă n-ai chef, pornește timer-ul de 5 minute!',
      time: '10:00',
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'deep_work',
      targetView: 'guild',
    },
    {
      id: 'rem-water-mid',
      title: 'Hidratare & Fântâna Cetății',
      body: 'Bea 500 ml de apă pentru digestie, fibre solubile și energie limpede.',
      time: '12:00',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'water_midday',
      targetView: 'apothecary',
    },
    {
      id: 'rem-workout',
      title: 'Antrenamentul de Azi',
      body: 'Deschide Antrenorul Live din Cazarmă (termină înainte de 19:30 pentru somn adânc).',
      time: '16:30',
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'workout',
      targetView: 'barracks',
    },
    {
      id: 'rem-dinner',
      title: 'Ultima Masă & 2 L Lichide',
      body: 'Închide fereastra de mese (cu 2.5–3h înainte de somn) și completează hidratarea!',
      time: '19:00',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'evening_water_meals',
      targetView: 'apothecary',
    },
    {
      id: 'rem-streak-shield',
      title: 'Scut Anti-Rupere Streak',
      body: 'Nu rupe lanțul! Verifică obiceiurile rămase sau activează Planul B (zi grea).',
      time: '20:45',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'streak_shield',
      targetView: 'citadel',
    },
    {
      id: 'rem-telemetry',
      title: 'Check-in Telemetrie (15s)',
      body: 'Notează energia, spatele, genunchii și stresul pentru graficele lunare.',
      time: '21:00',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'daily_telemetry',
      targetView: 'citadel',
    },
    {
      id: 'rem-evening',
      title: 'Ancora de Seară & Lectură',
      body: 'Telefonul departe de pat · spălat față/dinți/cremă + 15–20 min citit cu cronometru.',
      time: '21:30',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: true,
      autoSilenceKind: 'evening_winddown',
      targetView: 'clocktower',
    },
    {
      id: 'rem-weekly-stats',
      title: 'Raport Săptămânal RPG',
      body: 'Vezi evoluția pe 7 zile, Radar-ul de caracter și capitolul nou din Cronicar!',
      time: '19:30',
      daysOfWeek: [7], // Duminică
      enabled: true,
      smartSilence: false,
      autoSilenceKind: 'none',
      targetView: 'stats',
    },
  ];
}

export function createDefaultReminderSettings(): ReminderSettings {
  return {
    masterEnabled: true,
    browserNotificationsEnabled: true,
    inAppBannerEnabled: true,
    soundEnabled: true,
    quietHoursEnabled: true,
    quietStart: '22:30',
    quietEnd: '06:00',
    rules: createDefaultReminderRules(),
  };
}

export function resolveReminderSettings(raw?: ReminderSettings): ReminderSettings {
  if (!raw || !Array.isArray(raw.rules) || raw.rules.length === 0) {
    return createDefaultReminderSettings();
  }
  return {
    ...createDefaultReminderSettings(),
    ...raw,
    rules: raw.rules,
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = (hhmm || '08:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 480;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function isWithinQuietHours(settings: ReminderSettings, nowMinutes: number): boolean {
  if (!settings.quietHoursEnabled) return false;
  const start = parseTimeToMinutes(settings.quietStart);
  const end = parseTimeToMinutes(settings.quietEnd);
  if (start === end) return false;
  if (start > end) {
    // Overnight quiet window (e.g. 22:30 -> 06:00)
    return nowMinutes >= start || nowMinutes < end;
  }
  return nowMinutes >= start && nowMinutes < end;
}

export function isRuleSatisfiedToday(rule: ReminderRule, todayLog: DailyLog): boolean {
  if (!rule.smartSilence) return false;
  switch (rule.autoSilenceKind) {
    case 'morning_anchor':
      return Boolean(todayLog.habits.water_morning && todayLog.habits.back_routine);
    case 'water_midday':
      return (todayLog.waterMl || 0) >= 1000;
    case 'deep_work':
      return Boolean(todayLog.habits.deep_work);
    case 'workout':
      return Boolean(todayLog.habits.workout_cardio);
    case 'evening_water_meals':
      return (todayLog.waterMl || 0) >= 2000 && (todayLog.mealsCompleted?.length || 0) >= 3;
    case 'streak_shield':
      return isDaySuccessful(todayLog);
    case 'evening_winddown':
      return Boolean(
        todayLog.habits.phone_away_evening &&
          todayLog.habits.evening_skincare &&
          todayLog.habits.reading_15min
      );
    case 'daily_telemetry':
      return (
        todayLog.moodScore !== undefined ||
        todayLog.backPainScore !== undefined ||
        todayLog.stressScore !== undefined
      );
    default:
      return false;
  }
}

export function buildDynamicReminderBody(
  rule: ReminderRule,
  todayLog: DailyLog,
  city: CityComputation,
  state: CronicaState
): string {
  const completedCount = DAILY_HABITS.filter((h) => todayLog.habits[h.id]).length;
  const neededForStreak = Math.max(0, (todayLog.planMode === 'B' ? 3 : 6) - completedCount);

  switch (rule.autoSilenceKind) {
    case 'water_midday':
    case 'evening_water_meals': {
      const remL = Math.max(0, (2000 - (todayLog.waterMl || 0)) / 1000).toFixed(1);
      return `Ai băut ${((todayLog.waterMl || 0) / 1000).toFixed(2)} L azi — mai ai ${remL} L până la ținta de 2 L!`;
    }
    case 'streak_shield': {
      if (city.missedConsecutiveDays >= 1) {
        return `⚠️ Regula „Niciodată de două ori la rând”! Mai ai nevoie de ${neededForStreak} obiceiuri (sau Plan B = 3) ca să menții continuitatea.`;
      }
      return `Streak ${city.currentStreak} zile în joc! Ai ${completedCount}/11 obiceiuri — mai bifează ${neededForStreak} (sau comută pe Plan B).`;
    }
    case 'evening_winddown': {
      const activeBook = state.books.find((b) => b.status === 'reading');
      return activeBook
        ? `Telefonul departe de pat · spălat față/dinți/cremă + 15 min din „${activeBook.title}”.`
        : rule.body;
    }
    default:
      return rule.body;
  }
}

// --- Local Deduplication, Dismiss & Snooze Persistence ---

function readJsonMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeJsonMap<T>(key: string, map: Record<string, T>) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function wasReminderFiredToday(ruleId: string, todayISO: string): boolean {
  const map = readJsonMap<string>(FIRED_STORAGE_KEY);
  return map[ruleId] === todayISO;
}

export function markReminderFiredToday(ruleId: string, todayISO: string) {
  const map = readJsonMap<string>(FIRED_STORAGE_KEY);
  map[ruleId] = todayISO;
  writeJsonMap(FIRED_STORAGE_KEY, map);
}

export function isReminderDismissedToday(ruleId: string, todayISO: string): boolean {
  const map = readJsonMap<string>(DISMISSED_STORAGE_KEY);
  return map[ruleId] === todayISO;
}

export function dismissReminderToday(ruleId: string, todayISO: string) {
  const map = readJsonMap<string>(DISMISSED_STORAGE_KEY);
  map[ruleId] = todayISO;
  writeJsonMap(DISMISSED_STORAGE_KEY, map);
  // Also clear snooze if any
  const snooze = readJsonMap<number>(SNOOZE_STORAGE_KEY);
  if (snooze[ruleId]) {
    delete snooze[ruleId];
    writeJsonMap(SNOOZE_STORAGE_KEY, snooze);
  }
}

export function getSnoozeUntilMs(ruleId: string): number | null {
  const map = readJsonMap<number>(SNOOZE_STORAGE_KEY);
  const ts = map[ruleId];
  return typeof ts === 'number' && ts > Date.now() ? ts : null;
}

export function snoozeReminder(ruleId: string, minutes = 30) {
  const map = readJsonMap<number>(SNOOZE_STORAGE_KEY);
  map[ruleId] = Date.now() + minutes * 60_000;
  writeJsonMap(SNOOZE_STORAGE_KEY, map);
  // Allow re-firing once snooze expires
  const fired = readJsonMap<string>(FIRED_STORAGE_KEY);
  if (fired[ruleId]) {
    delete fired[ruleId];
    writeJsonMap(FIRED_STORAGE_KEY, fired);
  }
}

export type EvaluatedRuleStatus = 'done' | 'due' | 'snoozed' | 'upcoming' | 'dismissed' | 'quiet';

export interface EvaluatedReminder {
  rule: ReminderRule;
  status: EvaluatedRuleStatus;
  dynamicBody: string;
  scheduledMin: number;
  minutesUntil: number; // negative if past scheduled time
  snoozedUntilMs: number | null;
}

export interface ContinuityEvaluation {
  todayISO: string;
  nowMinutes: number;
  inQuietHours: boolean;
  items: EvaluatedReminder[];
  dueItems: EvaluatedReminder[];
  nextUpcoming: EvaluatedReminder | null;
  streakRiskLevel: 'safe' | 'attention' | 'critical';
  streakMessage: string;
}

export function evaluateTodayReminders(
  settings: ReminderSettings,
  todayLog: DailyLog,
  city: CityComputation,
  state: CronicaState,
  nowDate = new Date()
): ContinuityEvaluation {
  const todayISO = getTodayISO();
  const dow = getDayOfWeekRo(todayISO);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const inQuietHours = isWithinQuietHours(settings, nowMinutes);

  const todayRules = settings.rules
    .filter((r) => r.enabled && r.daysOfWeek.includes(dow))
    .sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

  const items: EvaluatedReminder[] = todayRules.map((rule) => {
    const scheduledMin = parseTimeToMinutes(rule.time);
    const minutesUntil = scheduledMin - nowMinutes;
    const dynamicBody = buildDynamicReminderBody(rule, todayLog, city, state);
    const snoozedUntilMs = getSnoozeUntilMs(rule.id);

    if (isRuleSatisfiedToday(rule, todayLog)) {
      return { rule, status: 'done', dynamicBody, scheduledMin, minutesUntil, snoozedUntilMs: null };
    }
    if (isReminderDismissedToday(rule.id, todayISO)) {
      return { rule, status: 'dismissed', dynamicBody, scheduledMin, minutesUntil, snoozedUntilMs: null };
    }
    if (snoozedUntilMs) {
      return { rule, status: 'snoozed', dynamicBody, scheduledMin, minutesUntil, snoozedUntilMs };
    }
    if (minutesUntil > 0) {
      return { rule, status: 'upcoming', dynamicBody, scheduledMin, minutesUntil, snoozedUntilMs: null };
    }
    if (inQuietHours) {
      return { rule, status: 'quiet', dynamicBody, scheduledMin, minutesUntil, snoozedUntilMs: null };
    }
    return { rule, status: 'due', dynamicBody, scheduledMin, minutesUntil, snoozedUntilMs: null };
  });

  const dueItems = settings.masterEnabled ? items.filter((it) => it.status === 'due') : [];
  const nextUpcoming = items.find((it) => it.status === 'upcoming') || null;

  // Continuity / Streak Risk Assessment
  const todayOk = isDaySuccessful(todayLog);
  const completedCount = DAILY_HABITS.filter((h) => todayLog.habits[h.id]).length;
  const needed = Math.max(0, (todayLog.planMode === 'B' ? 3 : 6) - completedCount);

  let streakRiskLevel: 'safe' | 'attention' | 'critical' = 'safe';
  let streakMessage = `Ziua de azi este câștigată (${completedCount}/11 obiceiuri)! Streak-ul de ${city.currentStreak} zile este în siguranță.`;

  if (!todayOk) {
    if (city.missedConsecutiveDays >= 1 && nowMinutes >= 17 * 60) {
      streakRiskLevel = 'critical';
      streakMessage = `Regula „Niciodată de două ori la rând”: ieri ai ratat ziua. Mai ai nevoie de ${needed} obiceiuri (sau Plan B = 3) azi!`;
    } else if (nowMinutes >= 18 * 60 || city.missedConsecutiveDays >= 1) {
      streakRiskLevel = 'attention';
      streakMessage =
        city.missedConsecutiveDays >= 1
          ? `Atenție: ieri a fost zi ratată. Bifează azi minim ${needed} obiceiuri ca să păstrezi ritmul!`
          : `Mai ai nevoie de ${needed} obiceiuri până diseară pentru a bifa ziua (sau activează Planul B).`;
    } else {
      streakRiskLevel = 'attention';
      streakMessage = `Progres azi: ${completedCount}/11 obiceiuri · țintă minimă ${todayLog.planMode === 'B' ? 3 : 6} pentru streak.`;
    }
  }

  return {
    todayISO,
    nowMinutes,
    inQuietHours,
    items,
    dueItems,
    nextUpcoming,
    streakRiskLevel,
    streakMessage,
  };
}

// --- Native Browser / PWA OS Notification Helpers ---

export type NotificationPermState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getBrowserNotificationPermission(): NotificationPermState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return Notification.permission;
  }
}

export async function dispatchSystemNotification(params: {
  title: string;
  body: string;
  tag: string;
  targetView: ReminderTargetView;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(params.title, {
          body: params.body,
          icon: '/favicon.svg',
          badge: '/favicon.svg',
          tag: params.tag,
          data: { targetView: params.targetView },
        });
        return true;
      }
    }
  } catch {
    // Fall back to direct Notification constructor below
  }

  try {
    const n = new Notification(params.title, {
      body: params.body,
      icon: '/favicon.svg',
      tag: params.tag,
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

// --- RFC-5545 Recurring Phone Calendar Export (.ics) for 100% Lock-Screen Reliability ---

const ICS_DAY_CODES: Record<number, string> = {
  1: 'MO',
  2: 'TU',
  3: 'WE',
  4: 'TH',
  5: 'FR',
  6: 'SA',
  7: 'SU',
};

function escapeIcsText(s: string): string {
  return (s || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildRemindersIcsContent(settings: ReminderSettings, startDateISO = getTodayISO()): string {
  const enabledRules = settings.rules.filter((r) => r.enabled && r.daysOfWeek.length > 0);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ymd = startDateISO.replace(/-/g, '');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cronica Orasul Vietii Tale//Remindere Continuitate//RO',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Cronica — Remindere Zilnice',
    'X-WR-TIMEZONE:Europe/Bucharest',
  ];

  for (const r of enabledRules) {
    const [hh, mm] = (r.time || '08:00').split(':');
    const hPad = String(Number(hh) || 8).padStart(2, '0');
    const mPad = String(Number(mm) || 0).padStart(2, '0');
    const endTotal = parseTimeToMinutes(r.time) + 15;
    const eh = String(Math.floor(endTotal / 60) % 24).padStart(2, '0');
    const em = String(endTotal % 60).padStart(2, '0');
    const byDay = r.daysOfWeek
      .map((d) => ICS_DAY_CODES[d])
      .filter(Boolean)
      .join(',');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${r.id}@cronica.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Bucharest:${ymd}T${hPad}${mPad}00`,
      `DTEND;TZID=Europe/Bucharest:${ymd}T${eh}${em}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:${escapeIcsText(`🏰 Cronica: ${r.title}`)}`,
      `DESCRIPTION:${escapeIcsText(r.body)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(r.title)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadRemindersIcs(settings: ReminderSettings, startDateISO = getTodayISO()) {
  const content = buildRemindersIcsContent(settings, startDateISO);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cronica-remindere-zilnice-${startDateISO}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
