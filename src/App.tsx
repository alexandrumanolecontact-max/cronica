import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  Castle,
  Clock,
  Coffee,
  Coins,
  Dumbbell,
  Flame,
  Hammer,
  History,
  Leaf,
  MoreHorizontal,
  Mountain,
  RotateCcw,
  ScrollText,
  Settings,
  Sparkles,
  Star,
  Trees,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type {
  BuildingId,
  DistrictId,
  ReminderRule,
  ReminderTargetView,
  SecondaryModuleId,
} from './types/cronica';
import { CronicaProvider, useCronica } from './context/CronicaContext';
import { DAILY_HABITS } from './data/biblia2027';
import {
  addDaysISO,
  buildOneYearTimelapseDemoState,
  computeCityState,
  daysBetweenISO,
} from './engine/cityEngine';
import {
  dismissReminderToday,
  dispatchSystemNotification,
  evaluateTodayReminders,
  markReminderFiredToday,
  resolveReminderSettings,
  snoozeReminder,
  wasReminderFiredToday,
} from './engine/reminderEngine';
import { playGentleChime } from './lib/chime';
import { IsometricMap } from './components/IsometricMap';
import { BuildingSheet } from './components/BuildingSheet';
import { SettingsModal } from './components/SettingsModal';
import { BuildCatalogModal } from './components/BuildCatalogModal';
import { TimelapseBar } from './components/TimelapseBar';
import { SecondaryBuildingSheet } from './components/SecondaryBuildingSheet';
import { TavernaSheet } from './components/TavernaSheet';
import { OnThisDayWidget } from './components/OnThisDayWidget';
import { LiveClockPill } from './components/LiveClockPill';
import { RemindersModal } from './components/RemindersModal';
import { ReminderBanner } from './components/ReminderBanner';
import { PlayerLevelModal } from './components/PlayerLevelModal';
import { formatCompactDateRo } from './components/ActiveDateBar';
import type { ChronicleTabId } from './components/modules/ChronicleModule';
import type { VillagerSpeech } from './engine/villagerDialogueEngine';

const NAV_ITEMS: { id: BuildingId; short: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'citadel', short: 'Azi', icon: Castle },
  { id: 'barracks', short: 'Sală', icon: Dumbbell },
  { id: 'apothecary', short: 'Meniu', icon: Leaf },
  { id: 'library', short: 'Cărți', icon: BookOpen },
  { id: 'guild', short: 'Bani', icon: Coins },
  { id: 'clocktower', short: 'Somn', icon: Clock },
  { id: 'chronicle', short: 'Cronică', icon: Trophy },
];

const CronicaWorkspace: React.FC = () => {
  const {
    state,
    city,
    playerLevel,
    levelUpBanner,
    dismissLevelUpBanner,
    loaded,
    todayISO,
    todayLog,
    activeDate,
    isEditingPastDate,
    resetToToday,
    updateProfile,
  } = useCronica();

  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId | null>(null);
  const [chronicleInitialTab, setChronicleInitialTab] = useState<ChronicleTabId | undefined>(undefined);
  const [selectedSecondary, setSelectedSecondary] = useState<SecondaryModuleId | null>(null);
  const [tavernaOpen, setTavernaOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // v9.0 Smart Continuity Reminders & Daily Notifications state
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [reminderTick, setReminderTick] = useState(0);
  const [activeBanner, setActiveBanner] = useState<{ rule: ReminderRule; body: string } | null>(null);

  // v2.0 Active City Builder state
  const [buildMode, setBuildMode] = useState(false);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [districtModalId, setDistrictModalId] = useState<DistrictId | null>(null);

  // v2.0 City Timelapse state
  const [timelapseOpen, setTimelapseOpen] = useState(false);
  const [timelapseMode, setTimelapseMode] = useState<'real' | 'demo'>('real');
  const [timelapseDayIdx, setTimelapseDayIdx] = useState(0);
  const [timelapsePlaying, setTimelapsePlaying] = useState(false);

  const todayHabitsDone = DAILY_HABITS.filter((h) => todayLog.habits[h.id]).length;

  // Prepare Real vs 1-Year Demo Timelapse timeline
  const demoState = useMemo(
    () => (timelapseOpen && timelapseMode === 'demo' ? buildOneYearTimelapseDemoState(state) : null),
    [timelapseOpen, timelapseMode, state]
  );

  const realStartDate = useMemo(() => {
    const dates = Object.keys(state.dailyLogs).sort();
    return dates[0] || todayISO;
  }, [state.dailyLogs, todayISO]);

  const tlStartDate = timelapseMode === 'demo' ? '2027-01-04' : realStartDate;
  const tlEndDate = timelapseMode === 'demo' ? addDaysISO('2027-01-04', 364) : todayISO;
  const tlTotalDays = Math.max(1, daysBetweenISO(tlStartDate, tlEndDate));
  const tlClampedIdx = Math.min(tlTotalDays, Math.max(0, timelapseDayIdx));
  const tlCurrentDate = addDaysISO(tlStartDate, tlClampedIdx);

  const timelapseCity = useMemo(() => {
    if (!timelapseOpen) return null;
    const src = timelapseMode === 'demo' && demoState ? demoState : state;
    return computeCityState(src, tlCurrentDate, true);
  }, [timelapseOpen, timelapseMode, demoState, state, tlCurrentDate]);

  const displayedCity = timelapseCity || city;

  const openTimelapse = () => {
    setSelectedBuilding(null);
    setSelectedSecondary(null);
    setTavernaOpen(false);
    setBuildMode(false);
    // If user only has 0-1 real days logged so far, start in inspiring 1-Year Demo projection automatically!
    const realSpan = daysBetweenISO(realStartDate, todayISO);
    const initialMode = realSpan < 2 ? 'demo' : 'real';
    setTimelapseMode(initialMode);
    setTimelapseDayIdx(0);
    setTimelapsePlaying(false);
    setTimelapseOpen(true);
  };

  const openChronicleTab = useCallback((tab: ChronicleTabId) => {
    setSelectedSecondary(null);
    setTavernaOpen(false);
    setBuildMode(false);
    setChronicleInitialTab(tab);
    setSelectedBuilding('chronicle');
  }, []);

  const navigateReminderTarget = useCallback(
    (target: ReminderTargetView) => {
      setActiveBanner(null);
      setRemindersOpen(false);
      if (target === 'stats') {
        openChronicleTab('stats');
      } else if (target === 'taverna') {
        setSelectedBuilding(null);
        setSelectedSecondary(null);
        setBuildMode(false);
        setTavernaOpen(true);
      } else {
        setSelectedSecondary(null);
        setTavernaOpen(false);
        setBuildMode(false);
        setSelectedBuilding(target);
      }
    },
    [openChronicleTab]
  );

  // --- v9.0 Live Continuity Reminder Evaluation & 20-Second Scheduler ---
  const reminderSettings = useMemo(
    () => resolveReminderSettings(state.profile.reminderSettings),
    [state.profile.reminderSettings]
  );

  const reminderEval = useMemo(
    () => evaluateTodayReminders(reminderSettings, todayLog, city, state, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reminderSettings, todayLog, city, state, reminderTick]
  );

  useEffect(() => {
    const id = window.setInterval(() => setReminderTick((t) => t + 1), 20_000);
    return () => window.clearInterval(id);
  }, []);

  // Trigger newly-due smart reminders (within a 60-minute live window so morning backlog never spams!)
  useEffect(() => {
    if (!loaded || !reminderSettings.masterEnabled || reminderEval.inQuietHours) return;
    for (const item of reminderEval.dueItems) {
      const withinLiveWindow = item.minutesUntil <= 0 && item.minutesUntil >= -60;
      if (!withinLiveWindow) continue;
      if (wasReminderFiredToday(item.rule.id, reminderEval.todayISO)) continue;

      markReminderFiredToday(item.rule.id, reminderEval.todayISO);
      if (reminderSettings.soundEnabled) playGentleChime('step');
      if (reminderSettings.inAppBannerEnabled) {
        setActiveBanner({ rule: item.rule, body: item.dynamicBody });
      }
      if (reminderSettings.browserNotificationsEnabled) {
        dispatchSystemNotification({
          title: `🏰 Cronica — ${item.rule.title}`,
          body: item.dynamicBody,
          tag: `cronica-${item.rule.id}-${reminderEval.todayISO}`,
          targetView: item.rule.targetView,
        });
      }
      break; // At most one active banner per tick
    }
  }, [loaded, reminderSettings, reminderEval]);

  // Listen for Service Worker notification click deep-links
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'CRONICA_NOTIFICATION_CLICK' && event.data?.targetView) {
        navigateReminderTarget(event.data.targetView as ReminderTargetView);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, [navigateReminderTarget]);

  const handleVillagerAction = (target: NonNullable<VillagerSpeech['actionTarget']>) => {
    if (target === 'taverna') {
      setSelectedBuilding(null);
      setSelectedSecondary(null);
      setBuildMode(false);
      setTavernaOpen(true);
    } else if (target === 'capsules') {
      openChronicleTab('capsules');
    } else if (target === 'chronicler') {
      openChronicleTab('chronicler');
    } else if (target === 'build_mode') {
      setSelectedBuilding(null);
      setSelectedSecondary(null);
      setTavernaOpen(false);
      setBuildMode(true);
    } else {
      setSelectedSecondary(null);
      setTavernaOpen(false);
      setBuildMode(false);
      setSelectedBuilding(target);
    }
  };

  if (!loaded) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#1C1612] text-[#F6ECE0]">
        <Castle className="h-10 w-10 animate-pulse text-[#E0B05B]" />
        <div className="mt-3 font-display text-lg tracking-wider">Cronica</div>
        <div className="mt-1 text-xs text-[#BDAE99]">Se încarcă Valea Cetății...</div>
      </div>
    );
  }

  const anySheetOpen = Boolean(selectedBuilding || selectedSecondary || tavernaOpen);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#1C1612]">
      {/* Fullscreen Interactive Alpine Isometric Valley */}
      <IsometricMap
        selectedBuilding={selectedBuilding}
        onSelectBuilding={(id) => {
          setSelectedSecondary(null);
          setTavernaOpen(false);
          setBuildMode(false);
          setSelectedBuilding(id);
        }}
        buildMode={buildMode}
        onSelectBuildSlot={(slotId) => setActiveSlotId(slotId)}
        onSelectLockedDistrict={(distId) => setDistrictModalId(distId)}
        onSelectSecondaryModule={(modId) => {
          setSelectedBuilding(null);
          setTavernaOpen(false);
          setSelectedSecondary(modId);
        }}
        onVillagerAction={handleVillagerAction}
        cityOverride={timelapseCity}
      />

      {/* TOP FLOATING TIMBER-GLASS HUD */}
      <header className="safe-top safe-left safe-right pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-1.5 px-2 pt-2 sm:gap-2 sm:px-2.5">
        {/* Left Group: City Emblem + Live Clock & Date (never overlapped by right side drawer!) */}
        <div className="pointer-events-none flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedSecondary(null);
              setTavernaOpen(false);
              setSelectedBuilding('citadel');
            }}
            className="hud-glass pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl px-2 py-1.5 text-left text-[#F6ECE0] transition hover:bg-[#2F251D] sm:gap-2.5 sm:px-3 sm:py-2"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#D8A754] to-[#8F6022] font-display text-xs font-bold text-[#1D150E] shadow-inner tabular-nums sm:h-9 sm:w-9 sm:text-sm">
              {displayedCity.townHallLevel}
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-[11px] font-bold tracking-wide text-[#FFF5E2] sm:text-sm">
                {state.profile.cityName}
              </div>
              <div className="flex items-center gap-1.5 text-[9.5px] text-[#D4C3AB] sm:gap-2 sm:text-[10px]">
                <span className="hidden truncate sm:inline">{displayedCity.townHallTitle}</span>
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#F4B662] tabular-nums">
                  <Flame className="h-3 w-3" /> {displayedCity.currentStreak}z
                </span>
                <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums">
                  <Users className="h-3 w-3" /> {displayedCity.population}
                </span>
              </div>
            </div>
          </button>

          {/* Desktop / Tablet / Landscape Live Clock & Date */}
          <LiveClockPill
            compact
            onClick={() => {
              setSelectedSecondary(null);
              setTavernaOpen(false);
              setBuildMode(false);
              setSelectedBuilding('clocktower');
            }}
            className="hidden sm:flex landscape:flex"
          />

          {/* Desktop / Tablet / Landscape Standalone Player Level Pill (Lv 1 → 100) */}
          <button
            type="button"
            onClick={() => setLevelModalOpen(true)}
            className="hud-glass pointer-events-auto hidden items-center gap-2 rounded-2xl border border-[#E5B863]/55 px-2.5 py-1.5 text-left text-[#FFF4DE] transition hover:bg-[#32271F] active:scale-95 sm:flex landscape:flex"
            title={`Nivelul tău: LV ${playerLevel.level} (${playerLevel.rankTitle}) — ${playerLevel.totalXp.toLocaleString('ro-RO')} XP`}
            aria-label={`Nivel Personal ${playerLevel.level} din 100`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F2C464] to-[#A67123] text-[#1D150E] shadow-inner">
              <Star className="h-3.5 w-3.5 fill-current" />
            </span>
            <div className="min-w-[66px]">
              <div className="flex items-baseline justify-between gap-1.5 text-[11px] font-extrabold leading-none tabular-nums">
                <span className="text-[#F5D084]">LV {playerLevel.level}</span>
                <span className="text-[9.5px] font-bold text-[#D9C7AE]">
                  {playerLevel.isMaxLevel ? 'MAX' : `${playerLevel.progressPercent}%`}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#D8A754] to-[#F7D78A] transition-all duration-500"
                  style={{ width: `${playerLevel.progressPercent}%` }}
                />
              </div>
            </div>
          </button>
        </div>

        {/* Right: Active Spendable Balance (4 Resources) + Bell + Settings */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (!timelapseOpen) setBuildMode((v) => !v);
            }}
            className="hud-glass flex items-center gap-1.5 rounded-2xl px-2 py-2 text-[10px] font-bold text-[#F5EAD8] transition hover:bg-[#32271F] sm:gap-3 sm:px-3.5 sm:text-[11px]"
            title="Sold disponibil (Produse − Cheltuite). Apasă pentru Mod Construcție!"
          >
            <span className="inline-flex items-center gap-0.5 tabular-nums sm:gap-1">
              <Trees className="h-3 w-3 text-[#7AC08A] sm:h-3.5 sm:w-3.5" />
              {displayedCity.resources.wood}
            </span>
            <span className="inline-flex items-center gap-0.5 tabular-nums sm:gap-1">
              <Mountain className="h-3 w-3 text-[#B6C5CE] sm:h-3.5 sm:w-3.5" />
              {displayedCity.resources.stone}
            </span>
            <span className="inline-flex items-center gap-0.5 tabular-nums sm:gap-1">
              <Coins className="h-3 w-3 text-[#F0C264] sm:h-3.5 sm:w-3.5" />
              {displayedCity.resources.gold}
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex tabular-nums">
              <ScrollText className="h-3.5 w-3.5 text-[#E8C59B]" />
              {displayedCity.resources.scrolls}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRemindersOpen(true)}
            className="hud-glass relative flex h-9 w-9 items-center justify-center rounded-2xl text-[#F5EAD8] transition hover:bg-[#32271F] sm:h-10 sm:w-10"
            title="Clopotul Cetății — Remindere & Notificări zilnice"
            aria-label="Remindere și notificări zilnice"
          >
            {reminderEval.dueItems.length > 0 ? (
              <BellRing className="h-4 w-4 text-[#F2C464]" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {reminderEval.dueItems.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D95D39] px-1 text-[9.5px] font-extrabold text-white shadow tabular-nums">
                {reminderEval.dueItems.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="hud-glass flex h-9 w-9 items-center justify-center rounded-2xl text-[#F5EAD8] transition hover:bg-[#32271F] sm:h-10 sm:w-10"
            aria-label="Setări și sincronizare"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* CLEAN 1-ROW QUICK ACTION BAR (Construiește + Calendar + Statistici + Mai multe) */}
      {!anySheetOpen && !timelapseOpen && (
        <>
          <div className="pointer-events-none fixed left-2 top-[3.9rem] z-30 flex items-center gap-1.5 sm:left-2.5 sm:top-[4.35rem] landscape:bottom-3 landscape:left-[4.5rem] landscape:top-auto">
            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen(false);
                setBuildMode((v) => !v);
              }}
              className={`pointer-events-auto flex items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-[11px] font-bold transition hover:scale-[1.02] active:scale-95 sm:px-3 sm:py-2 sm:text-xs ${
                buildMode
                  ? 'border border-[#F5D692] bg-[#A97A38] text-white shadow-[0_0_20px_rgba(229,184,99,0.5)]'
                  : 'hud-glass text-[#FFF4DE]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              <span>{buildMode ? 'Ieși' : 'Construiește'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen(false);
                openChronicleTab('timemachine');
              }}
              className="hud-glass pointer-events-auto flex items-center gap-1.5 rounded-2xl border-[#E5B863]/40 px-2.5 py-1.5 text-[11px] font-bold text-[#FFF4DE] transition hover:scale-[1.02] active:scale-95 sm:px-3 sm:py-2 sm:text-xs"
              title="Calendar Istoric"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[#F2C464]" />
              <span>Calendar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen(false);
                openChronicleTab('stats');
              }}
              className="hud-glass pointer-events-auto flex items-center gap-1.5 rounded-2xl border-[#82C994]/40 px-2.5 py-1.5 text-[11px] font-bold text-[#FFF4DE] transition hover:scale-[1.02] active:scale-95 sm:px-3 sm:py-2 sm:text-xs"
              title="Statistici RPG & Grafice"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#82C994]" />
              <span>Statistici</span>
            </button>

            {/* Compact More Pill (Tavernă & Timelapse) — keeps mobile map uncluttered! */}
            <div className="pointer-events-auto relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                className={`flex h-8 w-8 items-center justify-center rounded-2xl transition active:scale-95 sm:h-9 sm:w-9 ${
                  moreMenuOpen
                    ? 'border border-[#F5D692] bg-[#3B2E23] text-[#F5D692]'
                    : 'hud-glass text-[#F5EAD8]'
                }`}
                title="Tavernă & Timelapse"
                aria-label="Mai multe acțiuni"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {moreMenuOpen && (
                <div className="hud-glass absolute left-0 top-10 z-40 w-40 space-y-1 rounded-2xl p-1.5 shadow-2xl landscape:bottom-11 landscape:top-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setSelectedBuilding(null);
                      setSelectedSecondary(null);
                      setBuildMode(false);
                      setTavernaOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-[#FFF4DE] transition hover:bg-white/10"
                  >
                    <Coffee className="h-3.5 w-3.5 text-[#F2C464]" />
                    <span>Tavernă</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      openTimelapse();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-[#FFF4DE] transition hover:bg-white/10"
                  >
                    <History className="h-3.5 w-3.5 text-[#E5B863]" />
                    <span>Timelapse</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Unmistakable Amber Pill when user left a past day selected (1-tap snap back to real Today!) */}
          {isEditingPastDate && (
            <div className="pointer-events-none fixed left-2 top-[6.6rem] z-30 sm:left-2.5 sm:top-[7.2rem] landscape:bottom-14 landscape:left-[4.5rem] landscape:top-auto">
              <button
                type="button"
                onClick={resetToToday}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl border border-[#F5D084] bg-[#4A300C]/95 px-2.5 py-1.5 text-[11px] font-extrabold text-[#FFF1CF] shadow-lg backdrop-blur-xs transition hover:bg-[#5E3E11] active:scale-95"
                title="Ești în modul de editare zi trecută. Apasă ca să revii la ziua reală de azi."
              >
                <History className="h-3.5 w-3.5 text-[#F5D084]" />
                <span>Editezi: {formatCompactDateRo(activeDate, todayISO)}</span>
                <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-lg bg-[#F5D084] px-1.5 py-0.5 text-[9.5px] font-black text-[#1E1409]">
                  <RotateCcw className="h-2.5 w-2.5" /> Azi
                </span>
              </button>
            </div>
          )}

          {/* Portrait Bottom-Left Strip: Standalone Player Level (Lv 1–100) + Live Clock (zero top-bar crowding!) */}
          <div className="pointer-events-none fixed bottom-[5.15rem] left-2.5 z-20 flex items-center gap-1.5 sm:hidden landscape:hidden">
            <button
              type="button"
              onClick={() => setLevelModalOpen(true)}
              className="hud-glass pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-[#E5B863]/55 px-2 py-1 text-left text-[#FFF4DE] transition active:scale-95"
              title={`Nivelul tău: LV ${playerLevel.level} (${playerLevel.rankTitle})`}
              aria-label={`Nivel Personal ${playerLevel.level} din 100`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#F2C464] to-[#A67123] text-[#1D150E]">
                <Star className="h-3 w-3 fill-current" />
              </span>
              <div className="min-w-[54px]">
                <div className="flex items-baseline justify-between gap-1 text-[10.5px] font-extrabold leading-none tabular-nums">
                  <span className="text-[#F5D084]">LV {playerLevel.level}</span>
                  <span className="text-[8.5px] font-bold text-[#D9C7AE]">
                    {playerLevel.isMaxLevel ? 'MAX' : `${playerLevel.progressPercent}%`}
                  </span>
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D8A754] to-[#F7D78A] transition-all duration-500"
                    style={{ width: `${playerLevel.progressPercent}%` }}
                  />
                </div>
              </div>
            </button>

            <LiveClockPill
              compact
              onClick={() => {
                setSelectedSecondary(null);
                setTavernaOpen(false);
                setBuildMode(false);
                setSelectedBuilding('clocktower');
              }}
              className="pointer-events-auto py-1"
            />
          </div>
        </>
      )}

      {/* Discreet Google-Photos-style "În ziua asta, acum..." + Ready Wax-Seal Alert */}
      {!anySheetOpen && !timelapseOpen && (
        <OnThisDayWidget
          onOpenCapsules={() => openChronicleTab('capsules')}
          onOpenTimeMachine={() => openChronicleTab('timemachine')}
        />
      )}

      {/* RESPONSIVE NAVIGATION: Bottom Dock in Portrait | Compact Left Rail below Top Header in Landscape */}
      {!timelapseOpen && (
        <nav
          aria-label="Clădirile Orașului"
          className="safe-bottom safe-left pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-2 landscape:bottom-2 landscape:left-0 landscape:right-auto landscape:top-16 landscape:flex-col landscape:justify-center landscape:px-2 landscape:pb-0"
        >
          <div className="hud-glass pointer-events-auto flex w-full max-w-md items-center justify-between gap-0.5 rounded-2xl p-1.5 landscape:max-h-full landscape:w-auto landscape:flex-col landscape:gap-0.5 landscape:overflow-y-auto landscape:p-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = selectedBuilding === item.id;
              const b = city.buildings[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSecondary(null);
                    setTavernaOpen(false);
                    setBuildMode(false);
                    setSelectedBuilding(active ? null : item.id);
                  }}
                  className={`relative flex flex-1 flex-col items-center justify-center rounded-xl px-1.5 py-1.5 transition landscape:w-11 landscape:flex-none landscape:py-1 ${
                    active ? 'bg-[#D8A754] text-[#1F1711] shadow-sm' : 'text-[#E7DAC6] hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 landscape:h-3.5 landscape:w-3.5" />
                  <span className="mt-0.5 text-[9px] font-bold tracking-tight landscape:text-[8px]">{item.short}</span>
                  {item.id === 'citadel' && !active && (
                    <span className="absolute -top-1 right-0.5 rounded-full bg-[#E5B863] px-1 text-[8px] font-extrabold leading-tight text-[#21170E] tabular-nums shadow">
                      {todayHabitsDone}/11
                    </span>
                  )}
                  {item.id !== 'citadel' && b.progressPercent >= 75 && !active && (
                    <Hammer className="absolute right-1 top-1 h-2.5 w-2.5 text-[#F2C464]" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Main 7 Buildings Sheet */}
      <BuildingSheet
        buildingId={selectedBuilding}
        chronicleInitialTab={chronicleInitialTab}
        onNavigateBuilding={(id) => {
          setSelectedSecondary(null);
          setTavernaOpen(false);
          setBuildMode(false);
          setSelectedBuilding(id);
        }}
        onClose={() => setSelectedBuilding(null)}
      />

      {/* Taverna & Pavilionul de Cultură 1-Tap Sheet */}
      <TavernaSheet open={tavernaOpen} onClose={() => setTavernaOpen(false)} />

      {/* 4 Functional Secondary Building Modules (Fierăria, Atelier Foto, Moara de Apă, Teren Tenis) */}
      <SecondaryBuildingSheet moduleId={selectedSecondary} onClose={() => setSelectedSecondary(null)} />

      {/* Build Catalog & District Fog-of-War Unlock Modal */}
      <BuildCatalogModal
        slotId={activeSlotId}
        districtToUnlock={districtModalId}
        onClose={() => {
          setActiveSlotId(null);
          setDistrictModalId(null);
        }}
        onOpenSecondaryModule={(modId) => {
          setBuildMode(false);
          setSelectedSecondary(modId);
        }}
      />

      {/* City Timelapse Floating Player */}
      <TimelapseBar
        open={timelapseOpen}
        mode={timelapseMode}
        onModeChange={(m) => {
          setTimelapsePlaying(false);
          setTimelapseMode(m);
          setTimelapseDayIdx(0);
        }}
        startDate={tlStartDate}
        endDate={tlEndDate}
        dayIndex={tlClampedIdx}
        totalDays={tlTotalDays}
        currentDate={tlCurrentDate}
        season={displayedCity.season}
        townHallLevel={displayedCity.townHallLevel}
        townHallTitle={displayedCity.townHallTitle}
        population={displayedCity.population}
        constructionsCount={displayedCity.stats.constructionsCount}
        playing={timelapsePlaying}
        onTogglePlay={() => setTimelapsePlaying((p) => !p)}
        onChangeDayIndex={(idx) => setTimelapseDayIdx(idx)}
        onClose={() => {
          setTimelapsePlaying(false);
          setTimelapseOpen(false);
        }}
      />

      {/* Settings, Atmosphere, Seasons, Future Vision & Cloud Sync Modal */}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* v10.3 Standalone Player Level (Lv 1 → 100) & Constant XP Breakdown Modal */}
      <PlayerLevelModal
        open={levelModalOpen}
        playerLevel={playerLevel}
        onClose={() => setLevelModalOpen(false)}
      />

      {/* v10.3 Global Level-Up Celebration Banner (visible even over open sheets!) */}
      {levelUpBanner && (
        <div className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex justify-center">
          <div
            role="status"
            onClick={() => {
              dismissLevelUpBanner();
              setLevelModalOpen(true);
            }}
            className="pointer-events-auto flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#F5D084] bg-gradient-to-r from-[#2A1E15] via-[#3A291B] to-[#2A1E15] px-3.5 py-2.5 text-[#FFF5E2] shadow-[0_12px_36px_rgba(0,0,0,0.55)] transition hover:scale-[1.02]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F4C868] to-[#A67123] text-[#1D150E] shadow">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#F5D084]">
                ★ Level Up!
              </div>
              <div className="font-display text-sm font-bold text-[#FFF8EB]">
                Ai atins Nivelul {levelUpBanner.level} · {levelUpBanner.rankTitle}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissLevelUpBanner();
              }}
              aria-label="Închide notificarea de Level Up"
              className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#E5D5BC] hover:bg-white/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* v9.0 Clopotul Cetății — Continuity Reminders & Daily Notifications Modal */}
      <RemindersModal
        open={remindersOpen}
        onClose={() => setRemindersOpen(false)}
        settings={reminderSettings}
        evaluation={reminderEval}
        onUpdateSettings={(next) => {
          updateProfile({ reminderSettings: next });
          setReminderTick((t) => t + 1);
        }}
        onRefreshEvaluation={() => setReminderTick((t) => t + 1)}
        onNavigateTarget={navigateReminderTarget}
        onTriggerTestBanner={(rule) => setActiveBanner({ rule, body: rule.body })}
      />

      {/* v9.0 Floating In-App Continuity Reminder Banner */}
      {!remindersOpen && !settingsOpen && (
        <ReminderBanner
          rule={activeBanner?.rule || null}
          body={activeBanner?.body || ''}
          onAction={(target) => {
            if (activeBanner && activeBanner.rule.id !== 'rem-test-preview') {
              dismissReminderToday(activeBanner.rule.id, todayISO);
              setReminderTick((t) => t + 1);
            }
            navigateReminderTarget(target);
          }}
          onSnooze={() => {
            if (activeBanner && activeBanner.rule.id !== 'rem-test-preview') {
              snoozeReminder(activeBanner.rule.id, 30);
              setReminderTick((t) => t + 1);
            }
            setActiveBanner(null);
          }}
          onDismiss={() => {
            if (activeBanner && activeBanner.rule.id !== 'rem-test-preview') {
              dismissReminderToday(activeBanner.rule.id, todayISO);
              setReminderTick((t) => t + 1);
            }
            setActiveBanner(null);
          }}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <CronicaProvider>
      <CronicaWorkspace />
    </CronicaProvider>
  );
}
