import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Eye, EyeOff, Hammer, Lock, MessageCircle, Minus, Plus, Sparkles, X } from 'lucide-react';
import type { BuildingId, CityComputation, DistrictId, SecondaryModuleId } from '../types/cronica';
import { useCronica } from '../context/CronicaContext';
import { BUILDING_DRAW_ORDER, BUILDING_PLACEMENTS } from '../data/buildingAssets';
import { DISTRICTS, getBuildableSpec, getConstructionLevelName, MAP_BUILD_SLOTS } from '../data/cityBuilderCatalog';
import { computeLegendaryCampaigns, type MonumentKind } from '../engine/campaignsEngine';
import { resolveAtmosphere } from '../engine/cityEngine';
import {
  buildVillagerSpeech,
  VALLEY_VILLAGERS,
  type VillagerSpeech,
} from '../engine/villagerDialogueEngine';
import { CityBuilderArt } from './CityBuilderArt';

const CAMPAIGN_MONUMENT_SPRITES: Record<MonumentKind, string> = {
  monument_heart: '/assets/buildings/monument-heart.webp',
  monument_guild: '/assets/buildings/monument-guild.webp',
  monument_tennis: '/assets/buildings/monument-tennis.webp',
};

const CampaignMonumentArt: React.FC<{ kind: MonumentKind; filter?: string }> = ({ kind, filter }) => (
  <img
    src={CAMPAIGN_MONUMENT_SPRITES[kind]}
    alt={kind}
    draggable={false}
    style={{ filter }}
    className="pointer-events-none block h-auto w-full object-contain drop-shadow-[0_8px_12px_rgba(20,14,9,0.44)]"
  />
);

interface IsometricMapProps {
  selectedBuilding: BuildingId | null;
  onSelectBuilding: (id: BuildingId) => void;
  buildMode: boolean;
  onSelectBuildSlot: (slotId: string) => void;
  onSelectLockedDistrict: (districtId: DistrictId) => void;
  onSelectSecondaryModule: (moduleId: SecondaryModuleId) => void;
  onVillagerAction?: (target: NonNullable<VillagerSpeech['actionTarget']>) => void;
  cityOverride?: CityComputation | null;
}

const WORLD_W = 3200;
const WORLD_H = 1800;

const FIREFLIES = [
  { x: 18, y: 58, delay: 0.2 },
  { x: 34, y: 50, delay: 1.4 },
  { x: 43, y: 69, delay: 0.7 },
  { x: 60, y: 49, delay: 2.1 },
  { x: 68, y: 74, delay: 0.9 },
  { x: 81, y: 60, delay: 1.8 },
  { x: 38, y: 82, delay: 2.6 },
  { x: 56, y: 72, delay: 1.1 },
  { x: 28, y: 40, delay: 3.0 },
  { x: 76, y: 47, delay: 0.4 },
];

// Deterministic seasonal weather particles (zero jitter on re-render)
const SEASON_PARTICLES = Array.from({ length: 24 }, (_, i) => ({
  leftPct: (i * 4.3 + (i % 3) * 2.1) % 98,
  delaySec: ((i * 0.73) % 8).toFixed(2),
  durationSec: (7.5 + (i % 5) * 1.4).toFixed(1),
  sizePx: 5 + (i % 4) * 2,
}));

const ConstructionOverlay: React.FC<{ stage: 0 | 1 | 2 | 3; percent: number }> = ({ stage, percent }) => {
  if (percent < 5) return null;
  return (
    <svg
      viewBox="0 0 120 80"
      className="pointer-events-none absolute -bottom-1 -right-2 z-20 w-[42%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <g opacity={0.95}>
        <ellipse cx="86" cy="64" rx="14" ry="7" fill="#6E5A44" opacity="0.55" />
        <path d="M76 64 L82 55 L90 57 L96 64 Z" fill="#A89F91" stroke="#4D4238" strokeWidth="1.2" />
        <path d="M82 65 L86 58 L92 65 Z" fill="#C4BAAB" stroke="#4D4238" strokeWidth="1" />
        <line x1="68" y1="53" x2="68" y2="66" stroke="#6B4423" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="74" y1="55" x2="74" y2="67" stroke="#6B4423" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="66" y1="57" x2="76" y2="59" stroke="#C99A4E" strokeWidth="1.4" />
      </g>
      {stage >= 1 && (
        <g>
          <line x1="34" y1="26" x2="34" y2="64" stroke="#7A4F2B" strokeWidth="3" strokeLinecap="round" />
          <line x1="60" y1="30" x2="60" y2="66" stroke="#7A4F2B" strokeWidth="3" strokeLinecap="round" />
          <line x1="31" y1="42" x2="63" y2="45" stroke="#9B6B3F" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="31" y1="55" x2="63" y2="58" stroke="#9B6B3F" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="35" y1="42" x2="59" y2="57" stroke="#855832" strokeWidth="1.5" />
        </g>
      )}
      {stage >= 2 && (
        <g>
          <rect x="38" y="37" width="18" height="22" rx="1.5" fill="#D5C8B2" stroke="#5A4C3E" strokeWidth="1.3" />
          <line x1="38" y1="44" x2="56" y2="44" stroke="#8B7D6B" strokeWidth="1" />
          <line x1="38" y1="51" x2="56" y2="51" stroke="#8B7D6B" strokeWidth="1" />
          <line x1="47" y1="37" x2="47" y2="44" stroke="#8B7D6B" strokeWidth="1" />
          <line x1="43" y1="44" x2="43" y2="51" stroke="#8B7D6B" strokeWidth="1" />
        </g>
      )}
      {stage >= 3 && (
        <g>
          <path d="M32 37 L47 21 L62 39" fill="none" stroke="#8C4E2C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="47" cy="21" r="4.5" fill="#F5C45E" opacity="0.85" className="animate-pulse" />
        </g>
      )}
    </svg>
  );
};

export const IsometricMap: React.FC<IsometricMapProps> = ({
  selectedBuilding,
  onSelectBuilding,
  buildMode,
  onSelectBuildSlot,
  onSelectLockedDistrict,
  onSelectSecondaryModule,
  onVillagerAction,
  cityOverride,
}) => {
  const { state, city: liveCity, todayLog, todayISO, toasts } = useCronica();
  const city = cityOverride || liveCity;
  const isTimelapse = Boolean(cityOverride);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const [showLabels, setShowLabels] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [activeVillagerId, setActiveVillagerId] = useState<string | null>(null);

  const touchDragRef = useRef<{ id: number; x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);
  const touchPinchRef = useRef<{ dist: number; scale: number; midX: number; midY: number; tx: number; ty: number } | null>(null);
  const mouseDragRef = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);
  const lastTouchTimeRef = useRef(0);
  const suppressNextClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);

  const atmosphere = useMemo(() => resolveAtmosphere(state.profile.atmosphereMode), [state.profile.atmosphereMode]);
  const season = city.season;

  const clampTransform = useCallback((x: number, y: number, scale: number) => {
    const el = containerRef.current;
    if (!el) return transformRef.current;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return transformRef.current;

    const minScale = Math.max(rect.width / WORLD_W, rect.height / WORLD_H);
    const isNarrowMobile = rect.width < 768;
    const maxScale = isNarrowMobile
      ? Math.min(Math.max(minScale * 4.4, 2.35), 2.75)
      : Math.max(minScale * 5.2, 3.2);

    const rawScale = Number.isFinite(scale) && scale > 0 ? scale : minScale;
    const s = Math.min(maxScale, Math.max(minScale, rawScale));

    const worldW = WORLD_W * s;
    const worldH = WORLD_H * s;
    const minX = Math.min(0, rect.width - worldW);
    const maxX = Math.max(0, (rect.width - worldW) / 2);
    const minY = Math.min(0, rect.height - worldH);
    const maxY = Math.max(0, (rect.height - worldH) / 2);

    const safeX = Number.isFinite(x) ? x : (rect.width - worldW) / 2;
    const safeY = Number.isFinite(y) ? y : (rect.height - worldH) / 2;

    return {
      scale: s,
      x: Math.min(maxX, Math.max(minX, safeX)),
      y: Math.min(maxY, Math.max(minY, safeY)),
    };
  }, []);

  const applyTransform = useCallback(
    (x: number, y: number, scale: number) => {
      const next = clampTransform(x, y, scale);
      transformRef.current = next;
      if (worldRef.current) {
        worldRef.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.scale})`;
      }
    },
    [clampTransform]
  );

  const fitCamera = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const isPortrait = rect.height > rect.width;
    const coverScale = Math.max(rect.width / WORLD_W, rect.height / WORLD_H);
    const initialScale = isPortrait ? coverScale * 1.12 : coverScale * 1.02;
    const x = (rect.width - WORLD_W * initialScale) / 2;
    const y = (rect.height - WORLD_H * initialScale) * (isPortrait ? 0.54 : 0.50);

    applyTransform(x, y, initialScale);
  }, [applyTransform]);

  useEffect(() => {
    fitCamera();
    const onResize = () => fitCamera();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, [fitCamera]);

  const zoomBy = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const cx = clientX !== undefined ? clientX - rect.left : rect.width / 2;
      const cy = clientY !== undefined ? clientY - rect.top : rect.height / 2;

      const prev = transformRef.current;
      const target = clampTransform(prev.x, prev.y, prev.scale * factor);
      const ratio = prev.scale > 0 ? target.scale / prev.scale : 1;
      const nx = cx - (cx - prev.x) * ratio;
      const ny = cy - (cy - prev.y) * ratio;
      applyTransform(nx, ny, target.scale);
    },
    [applyTransform, clampTransform]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.14 : 0.88, e.clientX, e.clientY);
    };

    const scheduleSuppressClear = () => {
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 120);
    };

    // Native Touch Engine: 1-finger smooth pan anywhere + optional 2-finger pinch zoom
    const handleTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement | null)?.closest('[data-map-overlay]')) {
        return;
      }
      lastTouchTimeRef.current = Date.now();

      if (e.touches.length === 1) {
        const t = e.touches[0];
        const cur = transformRef.current;
        touchDragRef.current = {
          id: t.identifier,
          x: t.clientX,
          y: t.clientY,
          tx: cur.x,
          ty: cur.y,
          moved: false,
        };
        touchPinchRef.current = null;
      } else if (e.touches.length >= 2) {
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const rect = el.getBoundingClientRect();
        const cur = transformRef.current;
        touchPinchRef.current = {
          dist: Math.max(12, dist),
          scale: cur.scale,
          midX: (t0.clientX + t1.clientX) / 2 - rect.left,
          midY: (t0.clientY + t1.clientY) / 2 - rect.top,
          tx: cur.x,
          ty: cur.y,
        };
        touchDragRef.current = null;
        suppressNextClickRef.current = true;
        setIsDragging(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if ((e.target as HTMLElement | null)?.closest('[data-map-overlay]')) {
        return;
      }
      lastTouchTimeRef.current = Date.now();

      if (e.touches.length >= 2) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const rect = el.getBoundingClientRect();
        const curDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
        const curMidX = (t0.clientX + t1.clientX) / 2 - rect.left;
        const curMidY = (t0.clientY + t1.clientY) / 2 - rect.top;

        if (!touchPinchRef.current) {
          const cur = transformRef.current;
          touchPinchRef.current = {
            dist: Math.max(12, curDist),
            scale: cur.scale,
            midX: curMidX,
            midY: curMidY,
            tx: cur.x,
            ty: cur.y,
          };
          touchDragRef.current = null;
          suppressNextClickRef.current = true;
        }

        const pinch = touchPinchRef.current;
        const rawRatio = Math.max(0.2, Math.min(5, curDist / pinch.dist));
        const clampedTarget = clampTransform(pinch.tx, pinch.ty, pinch.scale * rawRatio);
        const effectiveRatio = pinch.scale > 0 ? clampedTarget.scale / pinch.scale : 1;

        const nx = curMidX - (pinch.midX - pinch.tx) * effectiveRatio;
        const ny = curMidY - (pinch.midY - pinch.ty) * effectiveRatio;
        applyTransform(nx, ny, clampedTarget.scale);
        return;
      }

      if (e.touches.length === 1) {
        const t = e.touches[0];
        if (!touchDragRef.current) {
          const cur = transformRef.current;
          touchDragRef.current = {
            id: t.identifier,
            x: t.clientX,
            y: t.clientY,
            tx: cur.x,
            ty: cur.y,
            moved: false,
          };
        }
        const drag = touchDragRef.current;
        const dx = t.clientX - drag.x;
        const dy = t.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 5) {
          drag.moved = true;
          suppressNextClickRef.current = true;
          setIsDragging(true);
        }
        if (drag.moved) {
          e.preventDefault();
          applyTransform(drag.tx + dx, drag.ty + dy, transformRef.current.scale);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      lastTouchTimeRef.current = Date.now();
      if (e.touches.length === 1) {
        const t = e.touches[0];
        const cur = transformRef.current;
        touchPinchRef.current = null;
        touchDragRef.current = {
          id: t.identifier,
          x: t.clientX,
          y: t.clientY,
          tx: cur.x,
          ty: cur.y,
          moved: true,
        };
        suppressNextClickRef.current = true;
        return;
      }

      if (e.touches.length === 0) {
        const didMove = Boolean(touchDragRef.current?.moved || touchPinchRef.current);
        touchDragRef.current = null;
        touchPinchRef.current = null;
        setIsDragging(false);
        if (didMove) {
          scheduleSuppressClear();
        }
      }
    };

    // Desktop Mouse Pan Engine (window-scoped move/up — zero setPointerCapture bugs)
    const handleMouseMove = (e: MouseEvent) => {
      const drag = mouseDragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        suppressNextClickRef.current = true;
        setIsDragging(true);
      }
      if (drag.moved) {
        applyTransform(drag.tx + dx, drag.ty + dy, transformRef.current.scale);
      }
    };

    const handleMouseUp = () => {
      const drag = mouseDragRef.current;
      if (!drag) return;
      const didMove = drag.moved;
      mouseDragRef.current = null;
      setIsDragging(false);
      if (didMove) {
        scheduleSuppressClear();
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [applyTransform, clampTransform, zoomBy]);

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (Date.now() - lastTouchTimeRef.current < 500) return;
    if ((e.target as HTMLElement).closest('[data-map-overlay]')) {
      return;
    }
    const cur = transformRef.current;
    mouseDragRef.current = {
      x: e.clientX,
      y: e.clientY,
      tx: cur.x,
      ty: cur.y,
      moved: false,
    };
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-map-overlay]')) {
      return;
    }
    if (suppressNextClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressNextClickRef.current = false;
    }
  };

  // Combine Season filter + Time-of-Day atmosphere filter!
  const visualStyle = useMemo(() => {
    const seasonFilter =
      season === 'spring'
        ? 'saturate(1.12) brightness(1.03) hue-rotate(4deg)'
        : season === 'autumn'
          ? 'sepia(0.24) saturate(1.22) hue-rotate(-14deg) brightness(0.98)'
          : season === 'winter'
            ? 'saturate(0.62) brightness(1.05) contrast(1.04) hue-rotate(10deg)'
            : 'saturate(1.04) brightness(1.0)';

    const seasonOverlay =
      season === 'spring'
        ? 'linear-gradient(180deg, rgba(255, 224, 236, 0.1) 0%, rgba(168, 224, 178, 0.06) 60%, rgba(0,0,0,0) 100%)'
        : season === 'autumn'
          ? 'linear-gradient(180deg, rgba(220, 126, 48, 0.16) 0%, rgba(186, 102, 36, 0.1) 60%, rgba(72, 38, 16, 0.12) 100%)'
          : season === 'winter'
            ? 'linear-gradient(180deg, rgba(215, 232, 245, 0.28) 0%, rgba(228, 240, 248, 0.16) 55%, rgba(185, 208, 224, 0.18) 100%)'
            : 'none';

    let timeFilter = '';
    let timeOverlay = 'linear-gradient(180deg, rgba(255, 244, 219, 0.05) 0%, rgba(0, 0, 0, 0) 60%)';
    if (atmosphere === 'dawn') {
      timeFilter = 'brightness(0.97) contrast(1.02)';
      timeOverlay = 'linear-gradient(180deg, rgba(242, 169, 128, 0.24) 0%, rgba(255, 221, 179, 0.08) 55%, rgba(62, 72, 95, 0.14) 100%)';
    } else if (atmosphere === 'golden') {
      timeFilter = 'saturate(1.1) brightness(0.96) sepia(0.09)';
      timeOverlay = 'linear-gradient(180deg, rgba(224, 134, 58, 0.24) 0%, rgba(245, 189, 102, 0.11) 60%, rgba(45, 28, 18, 0.18) 100%)';
    } else if (atmosphere === 'night') {
      timeFilter = 'brightness(0.62) contrast(1.08) hue-rotate(-6deg)';
      timeOverlay = 'linear-gradient(180deg, rgba(16, 24, 46, 0.52) 0%, rgba(23, 33, 56, 0.34) 60%, rgba(16, 20, 32, 0.48) 100%)';
    }

    return {
      filter: `${seasonFilter} ${timeFilter}`.trim(),
      seasonOverlay,
      timeOverlay,
    };
  }, [atmosphere, season]);

  const activeVillagersCount = Math.min(
    VALLEY_VILLAGERS.length,
    Math.max(4, Math.floor(city.population / 3) + 2)
  );
  const activeVillagerSpeech: VillagerSpeech | null = useMemo(() => {
    if (!activeVillagerId || isTimelapse) return null;
    const v = VALLEY_VILLAGERS.find((x) => x.id === activeVillagerId);
    if (!v) return null;
    return buildVillagerSpeech(v, state, city, todayLog, todayISO);
  }, [activeVillagerId, isTimelapse, state, city, todayLog, todayISO]);
  const isWarmLit = atmosphere === 'night' || atmosphere === 'golden';
  const eastUnlocked = city.unlockedDistrictIds.includes('east_quarter');

  // Sort build slots by Y so placed constructions layer naturally back-to-front
  const sortedBuildSlots = useMemo(
    () => [...MAP_BUILD_SLOTS].sort((a, b) => a.yPct - b.yPct),
    []
  );

  // Legendary Campaign Unique Monuments (unlocked when 100% completed, OR previewed in Capital T3!)
  const unlockedCampaignMonuments = useMemo(() => {
    const camps = computeLegendaryCampaigns(state, city);
    return camps.filter((c) => c.completed || state.profile.previewTierOverride === 3);
  }, [state, city]);

  return (
    <div
      ref={containerRef}
      onMouseDown={onMouseDown}
      onClickCapture={onClickCapture}
      className={`relative h-full w-full select-none overflow-hidden bg-[#1D241E] touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Transformed Isometric World Canvas */}
      <div
        ref={worldRef}
        style={{
          width: WORLD_W,
          height: WORLD_H,
          transformOrigin: '0 0',
        }}
        className="relative"
      >
        {/* 1. Painted Grand Carpathian/Alpine Valley Panorama (3200x1800) */}
        <img
          src="/assets/terrain-grand-valley.webp"
          alt="Marea Vale Alpină Medievală"
          draggable={false}
          style={{ filter: visualStyle.filter }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-[filter] duration-700"
        />

        {/* 2. Dynamic Layer-2 Roads, Walls, Stream Shimmer & Trail Lanterns (3200x1800 space) */}
        <svg viewBox="0 0 3200 1800" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="lanternSoftGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE599" stopOpacity="0.88" />
              <stop offset="45%" stopColor="#FFBC52" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#FF9E2C" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Winding Eastern Alpine Stream Shimmer */}
          <g opacity={season === 'winter' ? 0.35 : 0.58}>
            <ellipse cx="2315" cy="655" rx="34" ry="9" fill="#E8F6FF" className="animate-pulse" />
            <ellipse cx="2470" cy="880" rx="38" ry="10" fill="#E8F6FF" className="animate-pulse" />
            <ellipse cx="2510" cy="1195" rx="42" ry="11" fill="#E8F6FF" className="animate-pulse" />
            <ellipse cx="2560" cy="1540" rx="44" ry="11" fill="#E8F6FF" className="animate-pulse" />
          </g>

          {/* Upgraded Cobblestone Pathways radiating from Central Crossroads (Road Tier 2+) */}
          {city.roadTier >= 2 && (
            <g stroke={season === 'winter' ? '#E4ECEF' : '#D2C4AB'} strokeLinecap="round" fill="none" opacity="0.62">
              <path
                d="M 1536 685 Q 1548 820 1562 972 M 1562 972 Q 1230 890 865 785 M 1562 972 Q 1235 1065 895 1140 M 1562 972 Q 1785 835 1995 705 M 1562 972 Q 1865 1015 2165 1048 M 1562 972 Q 1532 1170 1504 1370"
                strokeWidth="18"
                strokeDasharray="9 20"
              />
              {eastUnlocked && (
                <path
                  d="M 2180 1035 Q 2380 860 2530 795 Q 2740 870 2860 1050 Q 2770 1310 2620 1505"
                  strokeWidth="16"
                  strokeDasharray="9 20"
                />
              )}
            </g>
          )}

          {/* Road Tier 3 Trail Lanterns */}
          {city.roadTier >= 3 && (
            <g>
              {[
                [1290, 910],
                [1830, 915],
                [1545, 1175],
                [1190, 1080],
                [1915, 1045],
                [1545, 810],
                [1765, 825],
                [1280, 815],
              ].map(([lx, ly], idx) => (
                <g key={idx}>
                  <line x1={lx} y1={ly} x2={lx} y2={ly - 34} stroke="#44352A" strokeWidth="5" strokeLinecap="round" />
                  <circle cx={lx} cy={ly - 37} r={isWarmLit ? 52 : 24} fill="url(#lanternSoftGlow)" opacity={isWarmLit ? 0.92 : 0.48} />
                  <circle cx={lx} cy={ly - 37} r="5.5" fill="#FFF1C2" />
                </g>
              ))}
            </g>
          )}

          {/* Perimeter Fence / Palisade / Stone Wall embracing Central Meadow */}
          {city.wallTier >= 1 && (
            <g opacity={city.wallTier === 1 ? 0.72 : 0.88}>
              <path
                d="M 555 815 Q 505 1065 595 1320 Q 1085 1595 1685 1570 Q 2145 1485 2365 1235"
                fill="none"
                stroke={city.wallTier === 3 ? '#B9B0A0' : city.wallTier === 2 ? '#7C5430' : '#8C6743'}
                strokeWidth={city.wallTier === 3 ? 16 : city.wallTier === 2 ? 12 : 8}
                strokeDasharray={city.wallTier === 1 ? '22 12' : city.wallTier === 2 ? '12 5' : '32 5'}
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>

        {/* 2B. LIVING INTERACTIVE VILLAGERS (Click/Tap for live dialogue from your real data!) */}
        {!city.hasMist &&
          VALLEY_VILLAGERS.slice(0, activeVillagersCount).map((v) => {
            const isTalking = activeVillagerId === v.id;
            return (
              <button
                key={v.id}
                type="button"
                data-interactive={`villager-${v.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isTimelapse) return;
                  setActiveVillagerId((prev) => (prev === v.id ? null : v.id));
                }}
                style={
                  {
                    '--vx1': `${v.x1}%`,
                    '--vy1': `${v.y1}%`,
                    '--vx2': `${v.x2}%`,
                    '--vy2': `${v.y2}%`,
                    '--vdur': `${v.duration}s`,
                    '--vdelay': `-${v.delay}s`,
                    transform: 'translate(-50%, -65%)',
                  } as React.CSSProperties
                }
                className={`animate-villager-stroll group absolute z-[85] flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 outline-none ${
                  isTalking ? 'animate-villager-paused z-[97]' : ''
                }`}
                title={`${v.name} — ${v.role} (Apasă pentru a vorbi)`}
                aria-label={`Vorbește cu ${v.name}, ${v.role}`}
              >
                {isTalking && (
                  <span className="pointer-events-none absolute inset-0 rounded-full bg-[#F4C462]/40 ring-2 ring-[#F5D692] animate-pulse" />
                )}
                <svg viewBox="-12 -16 24 28" className="h-9 w-9 overflow-visible transition-transform group-hover:scale-125">
                  <ellipse cx="0" cy="8" rx="6.5" ry="3" fill="rgba(20,16,12,0.42)" />
                  <path d="M-4.5 7 L0 -5.5 L4.5 7 Z" fill={v.cloak} stroke="#241B14" strokeWidth="1.2" />
                  <circle cx="0" cy="-7.5" r="3.4" fill="#E8C6A2" stroke="#241B14" strokeWidth="1.1" />
                  {isWarmLit && <circle cx="4.5" cy="0" r="10" fill="#FFCB6B" opacity="0.45" />}
                </svg>
                {showLabels && !isTimelapse && (
                  <span className="pointer-events-none absolute -top-3.5 whitespace-nowrap rounded-md bg-[#201913]/85 px-1.5 py-0.5 text-[8px] font-bold text-[#F5E8D0] opacity-0 shadow transition group-hover:opacity-100">
                    {v.name}
                  </span>
                )}
              </button>
            );
          })}

        {/* 3A. THE 7 MAIN PAINTED BUILDINGS */}
        {BUILDING_DRAW_ORDER.map((id) => {
          const place = BUILDING_PLACEMENTS[id];
          const b = city.buildings[id];
          const spriteUrl = place.sprites[b.visualTier];
          const widthPct = place.widthPctByTier[b.visualTier];
          const isSelected = selectedBuilding === id;
          const buildingToasts = isTimelapse ? [] : toasts.filter((t) => t.building === id);

          return (
            <button
              key={id}
              type="button"
              data-interactive={`building-${id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectBuilding(id);
              }}
              style={{
                left: `${place.xPct}%`,
                top: `${place.yPct}%`,
                width: `${widthPct}%`,
                transform: 'translate(-50%, -62%)',
                zIndex: Math.round(place.yPct),
              }}
              className="group absolute flex flex-col items-center border-0 bg-transparent p-0 text-left outline-none transition-transform duration-300 hover:z-[95] hover:scale-[1.045] focus-visible:z-[95]"
              aria-label={`${b.name} Nivel ${b.level}`}
            >
              {buildingToasts.map((t) => (
                <div
                  key={t.id}
                  className={`animate-resource-pop pointer-events-none absolute -top-10 left-1/2 z-40 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold shadow-lg ${
                    t.tone === 'upgrade'
                      ? 'border border-[#F5D283] bg-[#3B2611]/95 text-[#FFE7A8]'
                      : 'border border-[#E2C286]/50 bg-[#221B15]/92 text-[#F5E8D0]'
                  }`}
                >
                  {t.label}
                </div>
              ))}

              <div
                className={`pointer-events-none absolute bottom-[6%] left-1/2 h-[22%] w-[78%] -translate-x-1/2 rounded-full transition-all duration-300 ${
                  isSelected
                    ? 'bg-[#F4C462]/45 blur-md ring-2 ring-[#F4C462]/70'
                    : 'bg-[#1A1510]/35 blur-md group-hover:bg-[#E7BA61]/30'
                }`}
              />

              {isWarmLit && place.lanternOffsetPct && (
                <div
                  style={{ left: `${place.lanternOffsetPct.x}%`, top: `${place.lanternOffsetPct.y}%` }}
                  className="animate-lantern pointer-events-none absolute z-20 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFBA49]/35 blur-xl"
                />
              )}

              {/* Cozy chimney smoke (richer in Winter!) */}
              {(place.hasSmoke || season === 'winter') && place.smokeOffsetPct && !city.hasMist && (
                <div
                  style={{ left: `${place.smokeOffsetPct.x}%`, top: `${place.smokeOffsetPct.y}%` }}
                  className="pointer-events-none absolute z-20"
                >
                  <div
                    className={`animate-smoke rounded-full bg-[#F5EFE6]/65 blur-[2px] ${
                      season === 'winter' ? 'h-4 w-4' : 'h-3 w-3'
                    }`}
                  />
                  <div
                    className="animate-smoke absolute left-1 top-0 h-3 w-3 rounded-full bg-[#F5EFE6]/50 blur-[2px]"
                    style={{ animationDelay: '1.7s' }}
                  />
                </div>
              )}

              <div className="relative w-full">
                <img
                  src={spriteUrl}
                  alt={b.name}
                  draggable={false}
                  style={{
                    filter: isSelected
                      ? `${visualStyle.filter} drop-shadow(0 0 14px rgba(244, 196, 98, 0.72))`
                      : `${visualStyle.filter} drop-shadow(0 8px 10px rgba(22, 16, 11, 0.42))`,
                  }}
                  className="pointer-events-none block h-auto w-full transition-all duration-300"
                />
                <ConstructionOverlay stage={b.constructionStage} percent={b.progressPercent} />
              </div>

              {showLabels && (
                <div
                  className={`-mt-2 flex flex-col items-center rounded-xl border px-2.5 py-1 transition-all duration-200 ${
                    isSelected
                      ? 'border-[#E7BE6B] bg-[#2B2016]/95 shadow-[0_4px_16px_rgba(231,190,107,0.35)]'
                      : 'border-[#D9BE8F]/45 bg-[#201913]/82 group-hover:border-[#E7BE6B]/80 group-hover:bg-[#271E16]/92'
                  }`}
                >
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      style={{ backgroundColor: place.badgeColor }}
                      className="inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-[#FFF9EE] tabular-nums"
                    >
                      {b.level}
                    </span>
                    <span className="font-display text-[11px] font-semibold tracking-wide text-[#F6ECE0]">
                      {b.name}
                    </span>
                  </div>
                  <div className="mt-1 flex w-full min-w-[82px] items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#3D3127]">
                      <div
                        style={{
                          width: `${Math.max(4, b.progressPercent)}%`,
                          backgroundColor: b.lockedByCitadel ? '#C97B49' : '#E0B05B',
                        }}
                        className="h-full rounded-full transition-all duration-500"
                      />
                    </div>
                    <span className="text-[9px] font-semibold text-[#D6C4AA] tabular-nums">{b.progressPercent}%</span>
                  </div>
                </div>
              )}
            </button>
          );
        })}

        {/* 3B. THE 40 EXPANDED BUILDABLE SLOTS & MULTI-LEVEL CONSTRUCTIONS */}
        {sortedBuildSlots.map((slot) => {
          const districtUnlocked = city.unlockedDistrictIds.includes(slot.districtId);
          const placed = city.activeConstructions[slot.id];

          if (!districtUnlocked) return null;

          // Occupied slot: always visible on the map with its exact upgrade level!
          if (placed) {
            const spec = getBuildableSpec(placed.itemId);
            const placedLevel: 1 | 2 | 3 = placed.level || 1;
            const isFunctional = Boolean(spec.unlocksModule);
            const displayWidthPct = spec.widthPct * (1 + (placedLevel - 1) * 0.11);
            return (
              <button
                key={slot.id}
                type="button"
                data-interactive={`placed-${slot.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isTimelapse) return;
                  if (buildMode) {
                    onSelectBuildSlot(slot.id);
                  } else if (spec.unlocksModule) {
                    onSelectSecondaryModule(spec.unlocksModule);
                  } else {
                    onSelectBuildSlot(slot.id);
                  }
                }}
                style={{
                  left: `${slot.xPct}%`,
                  top: `${slot.yPct}%`,
                  width: `${displayWidthPct}%`,
                  transform: 'translate(-50%, -62%)',
                  zIndex: Math.round(slot.yPct),
                }}
                className="group absolute flex flex-col items-center border-0 bg-transparent p-0 outline-none transition-transform duration-200 hover:z-[96] hover:scale-105"
                title={getConstructionLevelName(spec, placedLevel)}
              >
                {/* Warm glow for placed street lanterns & forge at sunset/night */}
                {isWarmLit && (placed.itemId === 'street_lantern' || placed.itemId === 'blacksmith') && (
                  <div className="animate-lantern pointer-events-none absolute left-1/2 top-[35%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFBC4E]/40 blur-xl" />
                )}

                {/* Cozy chimney smoke on cottages & blacksmith */}
                {(placed.itemId === 'villager_cottage' || placed.itemId === 'blacksmith') && !city.hasMist && (
                  <div className="pointer-events-none absolute left-[64%] top-[8%] z-20">
                    <div className="animate-smoke h-3.5 w-3.5 rounded-full bg-[#F5EFE6]/60 blur-[2px]" />
                  </div>
                )}

                <CityBuilderArt
                  itemId={placed.itemId}
                  level={placedLevel}
                  season={season}
                  isWarmLit={isWarmLit}
                  className="h-auto w-full drop-shadow-[0_8px_11px_rgba(22,16,11,0.42)]"
                />

                {(isFunctional || buildMode || placedLevel > 1) && showLabels && (
                  <div
                    className={`-mt-1 flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-[10px] font-bold shadow ${
                      isFunctional
                        ? 'border-[#E7BE6B]/75 bg-[#2A2016]/92 text-[#F8E2B0]'
                        : 'border-[#D9BE8F]/45 bg-[#201913]/85 text-[#E5D7C3]'
                    }`}
                  >
                    {spec.maxLevel > 1 && (
                      <span className="rounded bg-[#C69232] px-1 py-0.2 text-[8.5px] font-bold text-[#1E150C] tabular-nums">
                        Lv {placedLevel}
                      </span>
                    )}
                    <span>{spec.name}</span>
                  </div>
                )}
              </button>
            );
          }

          // Empty slot: only shown in Build Mode (keeps the valley super serene normally!)
          if (!buildMode || isTimelapse) return null;

          return (
            <button
              key={slot.id}
              type="button"
              data-interactive={`slot-${slot.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectBuildSlot(slot.id);
              }}
              style={{
                left: `${slot.xPct}%`,
                top: `${slot.yPct}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 88,
              }}
              className="group absolute flex flex-col items-center gap-1 outline-none transition-transform hover:scale-115"
              title={`Construiește pe ${slot.label}`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#F5D692] bg-[#2A2118]/88 text-[#F7DC9E] shadow-[0_0_20px_rgba(232,188,102,0.6)] transition group-hover:bg-[#A97A38] group-hover:text-white">
                <Plus className="h-6 w-6 stroke-[2.5]" />
              </span>
              <span className="whitespace-nowrap rounded-md bg-[#201913]/85 px-2 py-0.5 text-[11px] font-semibold text-[#EFE2CC] opacity-0 transition group-hover:opacity-100">
                {slot.label}
              </span>
            </button>
          );
        })}

        {/* 3C. UNIQUE LEGENDARY CAMPAIGN MONUMENTS ON THE MAP */}
        {unlockedCampaignMonuments.map((camp) => (
          <button
            key={camp.id}
            type="button"
            data-interactive={`monument-${camp.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectBuilding('citadel');
            }}
            style={{
              left: `${camp.mapAnchor.xPct}%`,
              top: `${camp.mapAnchor.yPct}%`,
              width: '7.0%',
              transform: 'translate(-50%, -68%)',
              zIndex: Math.round(camp.mapAnchor.yPct),
            }}
            className="group absolute flex flex-col items-center border-0 bg-transparent p-0 outline-none transition-transform hover:z-[96] hover:scale-110"
            title={`Monument Unic: ${camp.rewardMonumentName} (${camp.title})`}
          >
            <CampaignMonumentArt kind={camp.rewardMonumentKind} filter={visualStyle.filter} />
            {showLabels && (
              <span className="-mt-1 whitespace-nowrap rounded-md border border-[#E5B863]/70 bg-[#2C2014]/90 px-1.5 py-0.5 text-[8.5px] font-bold text-[#F9E3AE]">
                ★ {camp.rewardMonumentName}
              </span>
            )}
          </button>
        ))}

        {/* 4. FOG OF WAR OVER LOCKED EXPANSION DISTRICTS */}
        {DISTRICTS.filter((d) => d.id !== 'central_meadow' && !city.unlockedDistrictIds.includes(d.id)).map((dist) => (
          <div
            key={dist.id}
            style={{
              left: `${dist.fogRegion.leftPct}%`,
              top: `${dist.fogRegion.topPct}%`,
              width: `${dist.fogRegion.widthPct}%`,
              height: `${dist.fogRegion.heightPct}%`,
            }}
            className="pointer-events-none absolute z-[82]"
          >
            {/* Soft storybook painterly fog banks */}
            <div
              className="animate-fog-drift h-full w-full rounded-[45%]"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 50%, rgba(235, 240, 242, 0.72) 0%, rgba(218, 226, 230, 0.48) 55%, rgba(206, 218, 224, 0) 82%)',
                filter: 'blur(12px)',
              }}
            />

            {/* Clickable District Seal (prominent in Build Mode, subtle otherwise) */}
            {!isTimelapse && (
              <button
                type="button"
                data-interactive={`district-${dist.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectLockedDistrict(dist.id);
                }}
                className={`pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3 py-1.5 text-xs font-bold shadow-lg transition hover:scale-105 ${
                  buildMode
                    ? 'border-[#E5B863] bg-[#261E17]/95 text-[#FFF2D4]'
                    : 'border-[#D4C3A8]/55 bg-[#241D17]/75 text-[#E8DBC6] opacity-85 hover:opacity-100'
                }`}
              >
                <Lock className="h-3.5 w-3.5 text-[#E5B863]" />
                <span>{dist.name}</span>
                <span className="rounded-full bg-[#E5B863]/20 px-1.5 py-0.5 text-[10px] text-[#F2CA7A]">
                  TH {dist.minTownHallLevel}
                </span>
              </button>
            )}
          </div>
        ))}

        {/* 5. Seasonal & Time-of-Day Atmospheric Washes */}
        {visualStyle.seasonOverlay !== 'none' && (
          <div
            style={{ background: visualStyle.seasonOverlay }}
            className="pointer-events-none absolute inset-0 z-[90] transition-all duration-700"
          />
        )}
        <div
          style={{ background: visualStyle.timeOverlay }}
          className="pointer-events-none absolute inset-0 z-[91] transition-all duration-700"
        />

        {/* 6. Night Fireflies */}
        {atmosphere === 'night' && (
          <div className="pointer-events-none absolute inset-0 z-[92]">
            {FIREFLIES.map((f, idx) => (
              <div
                key={idx}
                style={{ left: `${f.x}%`, top: `${f.y}%`, animationDelay: `${f.delay}s` }}
                className="animate-firefly absolute h-2.5 w-2.5 rounded-full bg-[#FFE082] shadow-[0_0_12px_4px_rgba(255,216,110,0.75)]"
              />
            ))}
          </div>
        )}

        {/* 7. Gentle Calm Mist (Only when 2+ consecutive days missed after first day) */}
        {city.hasMist && (
          <div
            className="pointer-events-none absolute inset-0 z-[93]"
            style={{
              background:
                'radial-gradient(ellipse at 50% 62%, rgba(226, 232, 236, 0.34) 0%, rgba(208, 218, 224, 0.22) 55%, rgba(190, 204, 214, 0.08) 100%)',
            }}
          />
        )}
      </div>

      {/* 8. Viewport-Space Seasonal Weather Particles (Snowflakes / Cherry Petals / Autumn Leaves) */}
      {(season === 'winter' || season === 'spring' || season === 'autumn') && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
          {SEASON_PARTICLES.map((p, idx) => {
            if (season === 'winter') {
              return (
                <div
                  key={idx}
                  style={{
                    left: `${p.leftPct}%`,
                    top: '-4%',
                    width: p.sizePx,
                    height: p.sizePx,
                    animationDelay: `${p.delaySec}s`,
                    animationDuration: `${p.durationSec}s`,
                  }}
                  className="animate-snow absolute rounded-full bg-white/85 shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                />
              );
            }
            if (season === 'spring') {
              if (idx % 2 === 1) return null; // delicate petal density
              return (
                <div
                  key={idx}
                  style={{
                    left: `${p.leftPct}%`,
                    top: '-4%',
                    width: p.sizePx + 2,
                    height: p.sizePx - 1,
                    animationDelay: `${p.delaySec}s`,
                    animationDuration: `${Number(p.durationSec) + 2}s`,
                  }}
                  className="animate-petal absolute rounded-[60%_40%_60%_40%] bg-[#F7C5D3]/85"
                />
              );
            }
            // autumn copper/golden leaves
            if (idx % 2 === 1) return null;
            return (
              <div
                key={idx}
                style={{
                  left: `${p.leftPct}%`,
                  top: '-4%',
                  width: p.sizePx + 3,
                  height: p.sizePx,
                  animationDelay: `${p.delaySec}s`,
                  animationDuration: `${Number(p.durationSec) + 1.5}s`,
                  backgroundColor: idx % 4 === 0 ? '#D47B38' : '#E3A746',
                }}
                className="animate-leaf absolute rounded-[70%_30%_70%_30%] opacity-85"
              />
            );
          })}
        </div>
      )}

      {/* Build Mode Active Banner */}
      {buildMode && !isTimelapse && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 sm:top-20">
          <div className="hud-glass flex items-center gap-2 rounded-full border-[#E5B863]/70 px-3.5 py-1.5 text-xs font-semibold text-[#FFF2D4]">
            <Hammer className="h-3.5 w-3.5 text-[#E8BC66]" />
            <span>Mod Construcție — apasă pe orice lot (+) sau district cu ceață</span>
          </div>
        </div>
      )}

      {/* Preview Mode Banner */}
      {state.profile.previewTierOverride && !buildMode && !isTimelapse && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 sm:top-20">
          <div className="hud-glass flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-[#F8E7C2]">
            <Sparkles className="h-3.5 w-3.5 text-[#E8BC66]" />
            <span>Viziune Viitor (Stadiul {state.profile.previewTierOverride}/3) — datele tale reale rămân neschimbate</span>
          </div>
        </div>
      )}

      {/* Calm Mist Banner */}
      {city.hasMist && !state.profile.previewTierOverride && !buildMode && !isTimelapse && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 sm:top-20">
          <div className="hud-glass rounded-full px-3.5 py-1.5 text-xs text-[#E4ECEF]">
            O ceață liniștită s-a lăsat peste vale. Bifează un singur obicei azi și soarele revine.
          </div>
        </div>
      )}

      {/* Living Villager Live Dialogue Bubble (Centered & Never Clipped!) */}
      {activeVillagerSpeech && !selectedBuilding && (
        <div
          data-map-overlay="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-none fixed inset-x-3 bottom-20 z-30 flex justify-center landscape:bottom-4"
        >
          <div className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border-2 border-[#D4B170] bg-[#FAF4E4]/96 p-3.5 text-[#2C241E] shadow-[0_14px_38px_rgba(12,8,4,0.55)] backdrop-blur-md">
            <div
              style={{ backgroundColor: activeVillagerSpeech.villager.cloak }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#241B14]/30 text-[#FFF5E2] shadow-inner"
            >
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold text-[#8A5F24]">
                  {activeVillagerSpeech.villager.name}{' '}
                  <span className="font-medium text-[#6B5B4D]">· {activeVillagerSpeech.villager.role}</span>
                </div>
                <button
                  type="button"
                  data-interactive="villager-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveVillagerId(null);
                  }}
                  className="rounded-lg p-1 text-[#7D6C5A] hover:bg-[#EAE0CC] hover:text-[#2C241E]"
                  aria-label="Închide dialogul"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 font-serif-editorial text-[15px] leading-snug text-[#2C241E]">
                „{activeVillagerSpeech.quote}”
              </p>
              {activeVillagerSpeech.actionLabel && activeVillagerSpeech.actionTarget && (
                <button
                  type="button"
                  data-interactive="villager-action"
                  onClick={(e) => {
                    e.stopPropagation();
                    const tgt = activeVillagerSpeech.actionTarget!;
                    setActiveVillagerId(null);
                    onVillagerAction?.(tgt);
                  }}
                  className="mt-2 inline-flex items-center gap-1 rounded-xl bg-[#2C241E] px-3 py-1.5 text-[11px] font-bold text-[#F5D692] transition hover:bg-[#3E3228]"
                >
                  {activeVillagerSpeech.actionLabel} →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Map Camera Controls */}
      <div
        data-map-overlay="true"
        onPointerDown={(e) => e.stopPropagation()}
        className="safe-right absolute bottom-24 right-3 z-30 flex flex-col gap-2 landscape:bottom-4"
      >
        <button
          type="button"
          data-interactive="map-zoom-in"
          onClick={(e) => {
            e.stopPropagation();
            zoomBy(1.28);
          }}
          className="hud-glass flex h-9 w-9 items-center justify-center rounded-xl text-[#F2E6D2] transition hover:bg-[#342920] active:scale-95"
          title="Mărește harta"
          aria-label="Mărește harta"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-interactive="map-zoom-out"
          onClick={(e) => {
            e.stopPropagation();
            zoomBy(0.78);
          }}
          className="hud-glass flex h-9 w-9 items-center justify-center rounded-xl text-[#F2E6D2] transition hover:bg-[#342920] active:scale-95"
          title="Micșorează harta"
          aria-label="Micșorează harta"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-interactive="map-recenter"
          onClick={(e) => {
            e.stopPropagation();
            fitCamera();
          }}
          className="hud-glass flex h-9 w-9 items-center justify-center rounded-xl text-[#F2E6D2] transition hover:bg-[#342920] active:scale-95"
          title="Recentrează valea"
          aria-label="Recentrează valea"
        >
          <Compass className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-interactive="map-toggle-labels"
          onClick={(e) => {
            e.stopPropagation();
            setShowLabels((v) => !v);
          }}
          className="hud-glass flex h-9 w-9 items-center justify-center rounded-xl text-[#F2E6D2] transition hover:bg-[#342920] active:scale-95"
          title={showLabels ? 'Ascunde etichetele' : 'Arată etichetele'}
          aria-label="Comută etichetele clădirilor"
        >
          {showLabels ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
};
