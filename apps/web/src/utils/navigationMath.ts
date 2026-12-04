import type { GeoPoint, RouteOption, RouteStep } from '@jatayu/api-contracts';

const EARTH_RADIUS_METERS = 6_371_000;
const STALE_POSITION_THRESHOLD_MS = 60_000;
const LOW_ACCURACY_THRESHOLD_METERS = 500;

export interface GeoReadingValidation {
  valid: boolean;
  isStale: boolean;
  isLowAccuracy: boolean;
  warning: string | null;
}

export interface RouteProgress {
  closestVertexIndex: number;
  offRouteMeters: number;
  isOffRoute: boolean;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number | null;
  etaIso: string | null;
  progressPercent: number;
  activeStep: RouteStep | null;
  activeStepIndex: number;
  distanceToNextTurnMeters: number | null;
}

/** Great-circle Haversine distance in meters between two WGS-84 points. */
export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Validates browser/device geolocation readings for bounds, staleness, and accuracy. */
export function validateGeoReading(
  latitude: number,
  longitude: number,
  accuracyMeters: number | null,
  timestampMs: number,
  nowMs = Date.now()
): GeoReadingValidation {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return {
      valid: false,
      isStale: false,
      isLowAccuracy: false,
      warning: 'Received invalid coordinates from device geolocation.'
    };
  }

  const ageMs = nowMs - timestampMs;
  const isStale = Number.isFinite(ageMs) && ageMs > STALE_POSITION_THRESHOLD_MS;
  const isLowAccuracy =
    accuracyMeters !== null &&
    Number.isFinite(accuracyMeters) &&
    accuracyMeters > LOW_ACCURACY_THRESHOLD_METERS;

  let warning: string | null = null;
  if (isStale) {
    warning = 'Device location reading is stale (older than 60s).';
  } else if (isLowAccuracy) {
    warning = `Low location accuracy (±${Math.round(accuracyMeters!)} m).`;
  }

  return {
    valid: true,
    isStale,
    isLowAccuracy,
    warning
  };
}

/**
 * Computes real route progress from a live user point against a calculated route.
 * Never fabricates route duration or ETA if route totals are unavailable.
 */
export function computeRouteProgress(
  userPoint: GeoPoint,
  route: RouteOption,
  nowMs = Date.now()
): RouteProgress {
  const geom = route.geometry;
  if (!geom || geom.length === 0) {
    return {
      closestVertexIndex: 0,
      offRouteMeters: 0,
      isOffRoute: false,
      remainingDistanceMeters: route.distanceMeters,
      remainingDurationSeconds: route.durationSeconds > 0 ? route.durationSeconds : null,
      etaIso:
        route.durationSeconds > 0
          ? new Date(nowMs + route.durationSeconds * 1000).toISOString()
          : null,
      progressPercent: 0,
      activeStep: route.steps[0] ?? null,
      activeStepIndex: 0,
      distanceToNextTurnMeters: null
    };
  }

  let closestIdx = 0;
  let minDist = Infinity;

  for (let i = 0; i < geom.length; i++) {
    const pt: GeoPoint = { latitude: geom[i][0], longitude: geom[i][1] };
    const d = haversineMeters(userPoint, pt);
    if (d < minDist) {
      minDist = d;
      closestIdx = i;
    }
  }

  let remainingAlongGeom = 0;
  for (let i = closestIdx; i < geom.length - 1; i++) {
    remainingAlongGeom += haversineMeters(
      { latitude: geom[i][0], longitude: geom[i][1] },
      { latitude: geom[i + 1][0], longitude: geom[i + 1][1] }
    );
  }

  const totalDist = route.distanceMeters > 0 ? route.distanceMeters : remainingAlongGeom;
  const clampedRemaining = Math.min(totalDist, Math.max(0, Math.round(remainingAlongGeom)));
  const ratio = totalDist > 0 ? clampedRemaining / totalDist : 0;
  const progressPercent = Math.min(100, Math.max(0, Math.round((1 - ratio) * 100)));

  const remainingDurationSeconds =
    route.durationSeconds > 0 ? Math.round(route.durationSeconds * ratio) : null;
  const etaIso =
    remainingDurationSeconds !== null
      ? new Date(nowMs + remainingDurationSeconds * 1000).toISOString()
      : null;

  // Match nearest upcoming step
  let activeStepIndex = 0;
  if (route.steps.length > 0) {
    let bestStepDist = Infinity;
    for (let s = 0; s < route.steps.length; s++) {
      const sd = haversineMeters(userPoint, route.steps[s].location);
      if (sd < bestStepDist) {
        bestStepDist = sd;
        activeStepIndex = s;
      }
    }
  }

  const activeStep = route.steps[activeStepIndex] ?? null;
  const nextTurn = route.steps[Math.min(activeStepIndex + 1, route.steps.length - 1)] ?? null;
  const distanceToNextTurnMeters = nextTurn
    ? Math.round(haversineMeters(userPoint, nextTurn.location))
    : null;

  return {
    closestVertexIndex: closestIdx,
    offRouteMeters: Math.round(minDist),
    isOffRoute: minDist > 120,
    remainingDistanceMeters: clampedRemaining,
    remainingDurationSeconds,
    etaIso,
    progressPercent,
    activeStep,
    activeStepIndex,
    distanceToNextTurnMeters
  };
}
