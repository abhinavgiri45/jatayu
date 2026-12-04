import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GeoPoint, PositionStatusResponse } from '@jatayu/api-contracts';
import {
  INDIA_SIMULATION_ANCHORS,
  SimulatedNavicReceiver,
  UnconnectedNavICPositionProvider
} from '@jatayu/shared';
import { fetchPositionStatus } from '../services/apiClient';
import { validateGeoReading } from '../utils/navigationMath';

export type LocationMode = 'NONE' | 'DEVICE_BROWSER' | 'SIMULATOR';

export interface ActiveLocationState {
  mode: LocationMode;
  point: GeoPoint | null;
  accuracyMeters: number | null;
  timestampIso: string | null;
  isStale: boolean;
  warningMessage: string | null;
  label: string;
  isNavic: false;
  errorMessage: string | null;
  locating: boolean;
}

function mapGeolocationError(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return 'Location permission denied. Search or tap the map to select a starting point.';
    case err.TIMEOUT:
      return 'Location request timed out. A compatible NavIC receiver or clear sky is required.';
    case err.POSITION_UNAVAILABLE:
    default:
      return 'Device location is currently unavailable. A compatible NavIC receiver is required for NavIC fixes.';
  }
}

/**
 * NavIC-first positioning hook.
 * Handles permission denial, timeouts, stale/inaccurate readings, and permission
 * loss during active navigation—never labelling browser geolocation as NavIC.
 */
export function usePositioning() {
  const localProvider = useMemo(() => new UnconnectedNavICPositionProvider(), []);
  const simReceiver = useMemo(() => new SimulatedNavicReceiver(INDIA_SIMULATION_ANCHORS[0]), []);
  const watchIdRef = useRef<number | null>(null);

  const [navicStatus, setNavicStatus] = useState<PositionStatusResponse>(() => {
    const s = localProvider.getStatus();
    return {
      endpoint: '/api/v1/position/status',
      navicFirstPolicy: true,
      navicAvailable: s.navicAvailable,
      receiverConnected: s.receiverConnected,
      requiresCompatibleReceiver: true,
      gpsSilentlySubstituted: false,
      browserGeolocationIsNavic: false,
      sourceState: 'NAVIC_UNAVAILABLE',
      freshnessSeconds: null,
      accuracyMeters: null,
      officialReferences: [
        'https://www.isro.gov.in/SatelliteNavigationServices.html',
        'https://www.isro.gov.in/FAQ_Applications.html'
      ],
      message: s.message
    };
  });

  const [location, setLocation] = useState<ActiveLocationState>({
    mode: 'NONE',
    point: null,
    accuracyMeters: null,
    timestampIso: null,
    isStale: false,
    warningMessage: null,
    label: 'NavIC receiver not connected',
    isNavic: false,
    errorMessage: null,
    locating: false
  });

  useEffect(() => {
    fetchPositionStatus()
      .then((data) => setNavicStatus(data))
      .catch(() => {
        // Keep honest offline fallback.
      });
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => stopWatching, [stopWatching]);

  const applyBrowserPosition = useCallback((pos: GeolocationPosition) => {
    const acc = Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null;
    const check = validateGeoReading(
      pos.coords.latitude,
      pos.coords.longitude,
      acc,
      pos.timestamp
    );

    if (!check.valid) {
      setLocation((prev) => ({
        ...prev,
        locating: false,
        errorMessage: check.warning ?? 'Invalid device geolocation reading.'
      }));
      return;
    }

    setLocation({
      mode: 'DEVICE_BROWSER',
      point: {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6))
      },
      accuracyMeters: acc,
      timestampIso: new Date(pos.timestamp).toISOString(),
      isStale: check.isStale,
      warningMessage: check.warning,
      label: 'Device Location (Browser — Not NavIC)',
      isNavic: false,
      errorMessage: null,
      locating: false
    });
  }, []);

  const requestBrowserLocation = useCallback(() => {
    stopWatching();
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocation((prev) => ({
        ...prev,
        locating: false,
        errorMessage:
          'Browser geolocation is unavailable in this browser, and no NavIC receiver is connected.'
      }));
      return;
    }

    setLocation((prev) => ({ ...prev, locating: true, errorMessage: null }));

    navigator.geolocation.getCurrentPosition(
      applyBrowserPosition,
      (err) => {
        setLocation((prev) => ({
          ...prev,
          locating: false,
          errorMessage: mapGeolocationError(err)
        }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, [applyBrowserPosition, stopWatching]);

  const startWatchBrowserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocation((prev) => ({
        ...prev,
        errorMessage: 'Device geolocation unavailable during navigation.'
      }));
      return;
    }
    stopWatching();
    watchIdRef.current = navigator.geolocation.watchPosition(
      applyBrowserPosition,
      (err) => {
        setLocation((prev) => ({
          ...prev,
          point: err.code === err.PERMISSION_DENIED ? null : prev.point,
          mode: err.code === err.PERMISSION_DENIED ? 'NONE' : prev.mode,
          errorMessage: mapGeolocationError(err)
        }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
    );
  }, [applyBrowserPosition, stopWatching]);

  const runSimulatedStep = useCallback(
    async (anchorIndex = 0) => {
      stopWatching();
      simReceiver.setAnchor(INDIA_SIMULATION_ANCHORS[anchorIndex] ?? INDIA_SIMULATION_ANCHORS[0]);
      await simReceiver.connect();
      const res = await simReceiver.readObservation();
      if (res.engineOutput?.observation) {
        const c = res.engineOutput.observation.coordinates;
        setLocation({
          mode: 'SIMULATOR',
          point: { latitude: c.latitude, longitude: c.longitude },
          accuracyMeters: null,
          timestampIso: res.engineOutput.observation.observedAtIso,
          isStale: false,
          warningMessage: 'Simulated coordinates only — not real NavIC.',
          label: 'Simulated Receiver (Testing Only — Not Live NavIC)',
          isNavic: false,
          errorMessage: null,
          locating: false
        });
      }
    },
    [simReceiver, stopWatching]
  );

  const clearSimulatedLocation = useCallback(async () => {
    await simReceiver.disconnect();
    setLocation({
      mode: 'NONE',
      point: null,
      accuracyMeters: null,
      timestampIso: null,
      isStale: false,
      warningMessage: null,
      label: 'NavIC receiver not connected',
      isNavic: false,
      errorMessage: null,
      locating: false
    });
  }, [simReceiver]);

  return {
    navicStatus,
    location,
    requestBrowserLocation,
    startWatchBrowserLocation,
    stopWatching,
    runSimulatedStep,
    clearSimulatedLocation
  };
}
