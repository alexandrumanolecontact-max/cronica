import type { TravelLogEntry, TravelMode } from '../types/cronica';
import { getTodayISO } from '../engine/cityEngine';

// Reference European & Romanian cities for clean automatic coordinate-to-city labeling
const KNOWN_CITIES: { name: string; country: string; lat: number; lng: number; radiusKm: number }[] = [
  { name: 'Iași', country: 'România', lat: 47.1585, lng: 27.6014, radiusKm: 28 },
  { name: 'Suceava', country: 'România', lat: 47.6514, lng: 26.2556, radiusKm: 25 },
  { name: 'Botoșani', country: 'România', lat: 47.7487, lng: 26.6694, radiusKm: 22 },
  { name: 'Piatra Neamț', country: 'România', lat: 46.9275, lng: 26.3708, radiusKm: 24 },
  { name: 'Bacău', country: 'România', lat: 46.567, lng: 26.9146, radiusKm: 25 },
  { name: 'Vaslui', country: 'România', lat: 46.6407, lng: 27.7276, radiusKm: 22 },
  { name: 'Brașov', country: 'România', lat: 45.6579, lng: 25.6012, radiusKm: 35 },
  { name: 'București', country: 'România', lat: 44.4268, lng: 26.1025, radiusKm: 38 },
  { name: 'Cluj-Napoca', country: 'România', lat: 46.7712, lng: 23.6236, radiusKm: 30 },
  { name: 'Sibiu', country: 'România', lat: 45.7983, lng: 24.1256, radiusKm: 28 },
  { name: 'Timișoara', country: 'România', lat: 45.7489, lng: 21.2087, radiusKm: 30 },
  { name: 'Oradea', country: 'România', lat: 47.0465, lng: 21.9189, radiusKm: 25 },
  { name: 'Constanța', country: 'România', lat: 44.1598, lng: 28.6348, radiusKm: 32 },
  { name: 'Sinaia / Bucegi', country: 'România', lat: 45.35, lng: 25.55, radiusKm: 22 },
  { name: 'Vatra Dornei', country: 'România', lat: 47.346, lng: 25.359, radiusKm: 25 },
  { name: 'Chișinău', country: 'Moldova', lat: 47.0105, lng: 28.8638, radiusKm: 30 },
  { name: 'Budapesta', country: 'Ungaria', lat: 47.4979, lng: 19.0402, radiusKm: 40 },
  { name: 'Viena', country: 'Austria', lat: 48.2082, lng: 16.3738, radiusKm: 40 },
  { name: 'Roma', country: 'Italia', lat: 41.9028, lng: 12.4964, radiusKm: 40 },
  { name: 'Milano', country: 'Italia', lat: 45.4642, lng: 9.19, radiusKm: 40 },
  { name: 'Paris', country: 'Franța', lat: 48.8566, lng: 2.3522, radiusKm: 45 },
  { name: 'Londra', country: 'UK', lat: 51.5074, lng: -0.1278, radiusKm: 50 },
  { name: 'Barcelona', country: 'Spania', lat: 41.3851, lng: 2.1734, radiusKm: 40 },
  { name: 'Atena', country: 'Grecia', lat: 37.9838, lng: 23.7275, radiusKm: 40 },
];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function inferCityFromCoords(lat?: number, lng?: number, address?: string): { city: string; country: string } {
  if (typeof lat === 'number' && typeof lng === 'number') {
    for (const c of KNOWN_CITIES) {
      if (haversineKm(lat, lng, c.lat, c.lng) <= c.radiusKm) {
        return { city: c.name, country: c.country };
      }
    }
  }
  if (address) {
    const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const cityCandidate = parts[parts.length - 2].replace(/\d+/g, '').trim();
      const countryCandidate = parts[parts.length - 1];
      if (cityCandidate) {
        return { city: cityCandidate, country: countryCandidate || 'România' };
      }
    }
  }
  return { city: 'Locație', country: 'România' };
}

function mapGoogleActivityType(raw: string | undefined): TravelMode {
  const s = (raw || '').toUpperCase();
  if (s.includes('WALK') || s.includes('RUN') || s.includes('HIK')) return 'walking';
  if (s.includes('CYCL') || s.includes('BIK')) return 'cycling';
  if (s.includes('FLY') || s.includes('AIR')) return 'flight';
  if (s.includes('TRAIN') || s.includes('BUS') || s.includes('SUBWAY') || s.includes('TRAM') || s.includes('TRANSIT'))
    return 'transit';
  return 'driving';
}

function parseLatLngString(str: string | undefined): [number, number] | null {
  if (!str) return null;
  const cleaned = str.replace(/°/g, '').replace(/^geo:/i, '');
  const parts = cleaned.split(',').map((v) => parseFloat(v.trim()));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return [parts[0], parts[1]];
  }
  return null;
}

function isoDateFromTimestamp(ts: string | number | undefined): string {
  if (!ts) return getTodayISO();
  const dt = new Date(typeof ts === 'number' ? ts : ts);
  if (Number.isNaN(dt.getTime())) return getTodayISO();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

function uid(prefix: string, idx: number): string {
  return `${prefix}-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Parses Google Maps Timeline JSON exports:
 *  1) Modern on-device export (`semanticSegments`)
 *  2) Google Takeout Semantic Location History (`timelineObjects`)
 *  3) Legacy Records.json (`locations`)
 */
export function parseGoogleTimelineJson(jsonText: string): TravelLogEntry[] {
  const data = JSON.parse(jsonText) as Record<string, unknown>;
  const entries: TravelLogEntry[] = [];
  let idx = 0;

  // Format 1: Modern On-Device Google Maps Timeline (`semanticSegments`)
  if (Array.isArray(data.semanticSegments)) {
    for (const seg of data.semanticSegments as Record<string, unknown>[]) {
      const date = isoDateFromTimestamp(seg.startTime as string | undefined);
      const startMs = seg.startTime ? Date.parse(seg.startTime as string) : 0;
      const endMs = seg.endTime ? Date.parse(seg.endTime as string) : 0;
      const durationMin = startMs && endMs && endMs > startMs ? Math.round((endMs - startMs) / 60000) : undefined;

      const activity = seg.activity as Record<string, unknown> | undefined;
      if (activity) {
        const startPt = parseLatLngString((activity.start as Record<string, string>)?.latLng);
        const endPt = parseLatLngString((activity.end as Record<string, string>)?.latLng);
        const distM = Number(activity.distanceMeters || 0);
        const distKm =
          distM > 0
            ? Number((distM / 1000).toFixed(2))
            : startPt && endPt
              ? Number(haversineKm(startPt[0], startPt[1], endPt[0], endPt[1]).toFixed(2))
              : 0;
        if (distKm >= 0.1) {
          const top = activity.topCandidate as Record<string, string> | undefined;
          const mode = mapGoogleActivityType(top?.type);
          const refPt = endPt || startPt;
          const inferred = inferCityFromCoords(refPt?.[0], refPt?.[1]);
          entries.push({
            id: uid('gm-act', idx++),
            date,
            mode,
            distanceKm: distKm,
            durationMin,
            placeName: `${mode === 'walking' ? 'Mers' : mode === 'driving' ? 'Drum auto' : 'Traseu'} · ${inferred.city}`,
            city: inferred.city,
            country: inferred.country,
            lat: refPt?.[0],
            lng: refPt?.[1],
            pathPoints: startPt && endPt ? [startPt, endPt] : undefined,
            source: 'google_timeline',
          });
        }
      }

      const visit = seg.visit as Record<string, unknown> | undefined;
      if (visit) {
        const top = visit.topCandidate as Record<string, unknown> | undefined;
        const pt = parseLatLngString((top?.placeLocation as Record<string, string>)?.latLng);
        if (pt) {
          const inferred = inferCityFromCoords(pt[0], pt[1]);
          entries.push({
            id: uid('gm-vis', idx++),
            date,
            mode: 'visit',
            distanceKm: 0,
            durationMin,
            placeName: (top?.semanticType as string) || `Vizită ${inferred.city}`,
            city: inferred.city,
            country: inferred.country,
            lat: pt[0],
            lng: pt[1],
            source: 'google_timeline',
          });
        }
      }

      if (entries.length >= 2500) break; // safety cap for huge multi-year exports
    }
    return entries;
  }

  // Format 2: Google Takeout Semantic Location History (`timelineObjects`)
  if (Array.isArray(data.timelineObjects)) {
    for (const obj of data.timelineObjects as Record<string, unknown>[]) {
      const seg = obj.activitySegment as Record<string, unknown> | undefined;
      if (seg) {
        const dur = seg.duration as Record<string, string> | undefined;
        const date = isoDateFromTimestamp(dur?.startTimestamp);
        const startLoc = seg.startLocation as Record<string, number> | undefined;
        const endLoc = seg.endLocation as Record<string, number> | undefined;
        const startPt: [number, number] | null =
          startLoc?.latitudeE7 !== undefined ? [startLoc.latitudeE7 / 1e7, startLoc.longitudeE7 / 1e7] : null;
        const endPt: [number, number] | null =
          endLoc?.latitudeE7 !== undefined ? [endLoc.latitudeE7 / 1e7, endLoc.longitudeE7 / 1e7] : null;
        const distM = Number(seg.distance || 0);
        const distKm =
          distM > 0
            ? Number((distM / 1000).toFixed(2))
            : startPt && endPt
              ? Number(haversineKm(startPt[0], startPt[1], endPt[0], endPt[1]).toFixed(2))
              : 0;
        if (distKm >= 0.1) {
          const mode = mapGoogleActivityType(seg.activityType as string | undefined);
          const refPt = endPt || startPt;
          const inferred = inferCityFromCoords(refPt?.[0], refPt?.[1]);
          entries.push({
            id: uid('gt-act', idx++),
            date,
            mode,
            distanceKm: distKm,
            placeName: `${mode === 'walking' ? 'Mers pe jos' : 'Călătorie'} · ${inferred.city}`,
            city: inferred.city,
            country: inferred.country,
            lat: refPt?.[0],
            lng: refPt?.[1],
            pathPoints: startPt && endPt ? [startPt, endPt] : undefined,
            source: 'google_timeline',
          });
        }
      }

      const visit = obj.placeVisit as Record<string, unknown> | undefined;
      if (visit) {
        const dur = visit.duration as Record<string, string> | undefined;
        const loc = visit.location as Record<string, unknown> | undefined;
        const date = isoDateFromTimestamp(dur?.startTimestamp);
        const lat = typeof loc?.latitudeE7 === 'number' ? loc.latitudeE7 / 1e7 : undefined;
        const lng = typeof loc?.longitudeE7 === 'number' ? loc.longitudeE7 / 1e7 : undefined;
        const address = (loc?.address as string) || '';
        const inferred = inferCityFromCoords(lat, lng, address);
        entries.push({
          id: uid('gt-vis', idx++),
          date,
          mode: 'visit',
          distanceKm: 0,
          placeName: (loc?.name as string) || inferred.city,
          city: inferred.city,
          country: inferred.country,
          lat,
          lng,
          source: 'google_timeline',
        });
      }

      if (entries.length >= 2500) break;
    }
    return entries;
  }

  // Format 3: Legacy Records.json (`locations`) — aggregate by day
  if (Array.isArray(data.locations)) {
    const byDay = new Map<string, [number, number][]>();
    for (const loc of (data.locations as Record<string, unknown>[]).slice(-12000)) {
      const lat = typeof loc.latitudeE7 === 'number' ? loc.latitudeE7 / 1e7 : null;
      const lng = typeof loc.longitudeE7 === 'number' ? loc.longitudeE7 / 1e7 : null;
      if (lat === null || lng === null) continue;
      const date = isoDateFromTimestamp((loc.timestamp as string) || Number(loc.timestampMs));
      const arr = byDay.get(date) || [];
      arr.push([lat, lng]);
      byDay.set(date, arr);
    }

    for (const [date, pts] of byDay.entries()) {
      let dist = 0;
      for (let i = 1; i < pts.length; i++) {
        const step = haversineKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
        if (step < 180) dist += step;
      }
      const center = pts[Math.floor(pts.length / 2)];
      const inferred = inferCityFromCoords(center[0], center[1]);
      entries.push({
        id: uid('gl-day', idx++),
        date,
        mode: dist > 18 ? 'driving' : 'walking',
        distanceKm: Number(dist.toFixed(1)),
        placeName: `Activitate GPS · ${inferred.city}`,
        city: inferred.city,
        country: inferred.country,
        lat: center[0],
        lng: center[1],
        source: 'google_timeline',
      });
    }
    return entries;
  }

  throw new Error(
    'Format JSON nerecunoscut. Încarcă un export Google Maps Timeline (`Timeline.json`, `Semantic Location History` sau `Records.json`).'
  );
}

/**
 * Parses standard `.gpx` files (Garmin, Strava, Komoot, Apple Watch, Google Earth)
 * calculating exact Haversine distance, duration, average speed mode, and simplified polyline.
 */
export function parseGpxXml(xmlText: string, fileName: string): TravelLogEntry[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Fișier GPX invalid sau corupt.');
  }

  const trkpts = Array.from(doc.querySelectorAll('trkpt'));
  const wpts = Array.from(doc.querySelectorAll('wpt'));
  const points: { lat: number; lng: number; timeMs?: number }[] = [];

  for (const pt of trkpts.length > 0 ? trkpts : wpts) {
    const lat = parseFloat(pt.getAttribute('lat') || '');
    const lng = parseFloat(pt.getAttribute('lon') || '');
    if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
    const timeText = pt.querySelector('time')?.textContent;
    const timeMs = timeText ? Date.parse(timeText) : undefined;
    points.push({ lat, lng, timeMs: timeMs && !Number.isNaN(timeMs) ? timeMs : undefined });
  }

  if (points.length === 0) {
    throw new Error('Nu au fost găsite coordonate GPS (`<trkpt>` sau `<wpt>`) în fișierul GPX.');
  }

  let totalKm = 0;
  for (let i = 1; i < points.length; i++) {
    totalKm += haversineKm(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  }

  const firstTime = points.find((p) => p.timeMs)?.timeMs;
  const lastTime = [...points].reverse().find((p) => p.timeMs)?.timeMs;
  const durationMin =
    firstTime && lastTime && lastTime > firstTime ? Math.max(1, Math.round((lastTime - firstTime) / 60000)) : undefined;

  const avgKmh = durationMin && durationMin > 0 ? totalKm / (durationMin / 60) : 5;
  const mode: TravelMode = avgKmh > 28 ? 'driving' : avgKmh > 12 ? 'cycling' : 'walking';

  // Downsample route to max 40 polyline points for crisp SVG rendering
  const stride = Math.max(1, Math.floor(points.length / 40));
  const pathPoints: [number, number][] = [];
  for (let i = 0; i < points.length; i += stride) {
    pathPoints.push([points[i].lat, points[i].lng]);
  }
  const lastPt = points[points.length - 1];
  pathPoints.push([lastPt.lat, lastPt.lng]);

  const titleFromXml = doc.querySelector('trk > name')?.textContent?.trim();
  const cleanName = titleFromXml || fileName.replace(/\.gpx$/i, '');
  const mid = points[Math.floor(points.length / 2)];
  const inferred = inferCityFromCoords(mid.lat, mid.lng);

  return [
    {
      id: uid('gpx', 0),
      date: isoDateFromTimestamp(firstTime),
      mode,
      distanceKm: Number(totalKm.toFixed(2)),
      durationMin,
      placeName: cleanName,
      city: inferred.city,
      country: inferred.country,
      lat: mid.lat,
      lng: mid.lng,
      pathPoints,
      source: 'gpx',
    },
  ];
}

/**
 * Sample realistic Iași & Romania travel entries so the user can test the World Map,
 * Time Machine travel card, and Life Wrapped travel slide immediately.
 */
export function createDemoTravelEntries(todayISO: string): TravelLogEntry[] {
  return [
    {
      id: 'demo-tr-1',
      date: todayISO,
      mode: 'walking',
      distanceKm: 4.8,
      durationMin: 55,
      placeName: 'Plimbare matinală · Parcul Copou & Grădina Botanică',
      city: 'Iași',
      country: 'România',
      lat: 47.179,
      lng: 27.567,
      pathPoints: [
        [47.172, 27.574],
        [47.179, 27.567],
        [47.186, 27.554],
      ],
      source: 'demo',
    },
    {
      id: 'demo-tr-2',
      date: '2027-01-18',
      mode: 'walking',
      distanceKm: 6.4,
      durationMin: 72,
      placeName: 'Traseu Lacul Ciric & Pădurea Ciric',
      city: 'Iași',
      country: 'România',
      lat: 47.178,
      lng: 27.618,
      pathPoints: [
        [47.171, 27.61],
        [47.178, 27.618],
        [47.187, 27.624],
      ],
      source: 'demo',
    },
    {
      id: 'demo-tr-3',
      date: '2027-02-07',
      mode: 'driving',
      distanceKm: 148,
      durationMin: 135,
      placeName: 'Weekend foto în Bucovina (Cetatea de Scaun)',
      city: 'Suceava',
      country: 'România',
      lat: 47.644,
      lng: 26.271,
      pathPoints: [
        [47.1585, 27.6014],
        [47.245, 26.72],
        [47.644, 26.271],
      ],
      source: 'demo',
    },
    {
      id: 'demo-tr-4',
      date: '2027-03-14',
      mode: 'driving',
      distanceKm: 312,
      durationMin: 270,
      placeName: 'Excursie montană & drumeție Tâmpa',
      city: 'Brașov',
      country: 'România',
      lat: 45.6427,
      lng: 25.5887,
      pathPoints: [
        [47.1585, 27.6014],
        [46.567, 26.9146],
        [45.6427, 25.5887],
      ],
      source: 'demo',
    },
    {
      id: 'demo-tr-5',
      date: '2027-04-20',
      mode: 'walking',
      distanceKm: 11.2,
      durationMin: 150,
      placeName: 'Drumeție Masivul Ceahlău (Cabana Dochia)',
      city: 'Piatra Neamț',
      country: 'România',
      lat: 46.976,
      lng: 25.948,
      pathPoints: [
        [46.995, 25.92],
        [46.982, 25.94],
        [46.976, 25.948],
      ],
      source: 'demo',
    },
    {
      id: 'demo-tr-6',
      date: '2027-05-11',
      mode: 'driving',
      distanceKm: 392,
      durationMin: 340,
      placeName: 'Eveniment Foto & Vizită Cluj-Napoca',
      city: 'Cluj-Napoca',
      country: 'România',
      lat: 46.7712,
      lng: 23.6236,
      pathPoints: [
        [47.1585, 27.6014],
        [47.346, 25.359],
        [46.7712, 23.6236],
      ],
      source: 'demo',
    },
  ];
}
