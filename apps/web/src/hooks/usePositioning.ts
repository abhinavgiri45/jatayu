import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GeoPoint, PositionStatusResponse } from '@jatayu/api-contracts';
import {
  INDIA_SIMULATION_ANCHORS,
  SimulatedNavicReceiver,
  UnconnectedNavICPositionProvider
} from '@jatayu/shared';
import { fetchPositionStatus } from '../services/apiClient';

export type LocationMode = 'NONE' | 'DEVICE_BROWSER' | 'SIMULATOR';

export interface ActiveLocationState {
  mode: LocationMode;
  point: GeoPoint | null;
  accuracyMeters: number | null;
  timestampIso: string | null;
  label: string;
  isNavic: false;
  errorMessage: string | null;
  locating: boolean;
}

/**
 * NavIC-first positioning hook.
 * Never labels browser geolocation as NavIC and never silently substitutes GPS
 * when NavIC receiver hardware is unavailable.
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
    label: 'NavIC receiver not connected',
    isNavic: false,
    errorMessage: null,
    locating: false
  });

  useEffect(() => {
    fetchPositionStatus()
      .then((data) => setNavicStatus(data))
      .catch(() => {
        // Keep local honest unconnected state if backend is offline.
      });
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => stopWatching, [stopWatching]);

  /**
   * Requests optional ordinary browser device geolocation.
   * Explicitly labelled as browser device location (NEVER NavIC).
   */
  const requestBrowserLocation = useCallback(() => {
    stopWatching();
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocation((prev) => ({
        ...prev,
        locating: false,
        errorMessage:
          'Browser geolocation is unavailable, and no NavIC receiver is connected.'
      }));
      return;
    }

    setLocation((prev) => ({ ...prev, locating: true, errorMessage: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          mode: 'DEVICE_BROWSER',
          point: {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6))
          },
          accuracyMeters: Math.round(pos.coords.accuracy),
          timestampIso: new Date(pos.timestamp).toISOString(),
          label: 'Device Location (Browser — Not NavIC)',
          isNavic: false,
          errorMessage: null,
          locating: false
        });
      },
      (err) => {
        const reason =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. You can still search or pick points on the map.'
            : 'Unable to determine device location. A compatible NavIC receiver is required for NavIC fixes.';
        setLocation((prev) => ({
          ...prev,
          locating: false,
          errorMessage: reason
        }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, [stopWatching]);

  const startWatchBrowserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    stopWatching();
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setLocation({
          mode: 'DEVICE_BROWSER',
          point: {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6))
          },
          accuracyMeters: Math.round(pos.coords.accuracy),
          timestampIso: new Date(pos.timestamp).toISOString(),
          label: 'Device Location (Browser — Not NavIC)',
          isNavic: false,
          errorMessage: null,
          locating: false
        });
      },
      () => {
        // Keep last valid point or fallback cleanly without fabricating.
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  }, [stopWatching]);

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
