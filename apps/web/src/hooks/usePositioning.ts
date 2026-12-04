import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AutomaticPositioningMode, GeoPoint, PositionStatusResponse } from '@jatayu/api-contracts';
import {
  INDIA_SIMULATION_ANCHORS,
  SimulatedNavicReceiver,
  UnconnectedNavICPositionProvider,
  evaluateAutomaticPositioning
} from '@jatayu/shared';
import { fetchPositionStatus } from '../services/apiClient';
import { validateGeoReading } from '../utils/navigationMath';

export type LocationMode = 'NONE' | 'DEVICE_BROWSER' | 'SIMULATOR';

export interface ActiveLocationState {
  mode: LocationMode;
  automaticMode: AutomaticPositioningMode;
  point: GeoPoint | null;
  accuracyMeters: number | null;
  timestampIso: string | null;
  isStale: boolean;
  warningMessage: string | null;
  label: string;
  reason: string;
  isNavic: boolean;
  permissionState: 'prompt' | 'granted' | 'denied' | 'unknown';
  errorMessage: string | null;
  locating: boolean;
}

function mapGeolocationError(err: GeolocationPositionError): {
  message: string;
  denied: boolean;
} {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return {
        message: 'Location permission is needed to show your current position automatically.',
        denied: true
      };
    case err.TIMEOUT:
      return {
        message: 'Location request timed out. Tap Locate to retry.',
        denied: false
      };
    case err.POSITION_UNAVAILABLE:
    default:
      return {
        message: 'Built-in device location is currently unavailable.',
        denied: false
      };
  }
}

/**
 * Automatic Google-Maps-like device positioning hook for JATAYU Web.
 * Automatically requests/watches browser Geolocation API on startup without
 * requiring any external receiver registration, while strictly classifying
 * browser fixes as DEVICE_LOCATION (never NAVIC_VERIFIED).
 */
export function usePositioning() {
  const localProvider = useMemo(() => new UnconnectedNavICPositionProvider(), []);
  const simReceiver = useMemo(() => new SimulatedNavicReceiver(INDIA_SIMULATION_ANCHORS[0]), []);
  const watchIdRef = useRef<number | null>(null);

  const [requireNavicOnly, setRequireNavicOnly] = useState(false);
  const [simActive, setSimActive] = useState(false);
  const [simPoint, setSimPoint] = useState<GeoPoint | null>(null);
  const [simTimestamp, setSimTimestamp] = useState<string | null>(null);

  const [rawReading, setRawReading] = useState<{
    point: GeoPoint | null;
    accuracyMeters: number | null;
    timestampIso: string | null;
    isStale: boolean;
    warningMessage: string | null;
    errorMessage: string | null;
    locating: boolean;
    permissionState: 'prompt' | 'granted' | 'denied' | 'unknown';
  }>({
    point: null,
    accuracyMeters: null,
    timestampIso: null,
    isStale: false,
    warningMessage: null,
    errorMessage: null,
    locating: false,
    permissionState: 'unknown'
  });

  const [navicStatus, setNavicStatus] = useState<PositionStatusResponse>(() => {
    const s = localProvider.getStatus();
    return {
      endpoint: '/api/v1/position/status',
      automaticMode: 'NAVIC_UNAVAILABLE',
      navicFirstPolicy: true,
      navicAvailable: s.navicAvailable,
      receiverConnected: s.receiverConnected,
      requiresCompatibleReceiver: true,
      requiresExternalReceiverSetupForUsers: false,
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

  useEffect(() => {
    fetchPositionStatus()
      .then((data) => setNavicStatus(data))
      .catch(() => {
        // Offline-safe fallback.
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
      setRawReading((prev) => ({
        ...prev,
        locating: false,
        errorMessage: check.warning ?? 'Invalid device geolocation reading.'
      }));
      return;
    }

    setSimActive(false);
    setRawReading({
      point: {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6))
      },
      accuracyMeters: acc,
      timestampIso: new Date(pos.timestamp).toISOString(),
      isStale: check.isStale,
      warningMessage: check.warning,
      errorMessage: null,
      locating: false,
      permissionState: 'granted'
    });
  }, []);

  const startWatchBrowserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    stopWatching();
    watchIdRef.current = navigator.geolocation.watchPosition(
      applyBrowserPosition,
      (err) => {
        const mapped = mapGeolocationError(err);
        setRawReading((prev) => ({
          ...prev,
          point: mapped.denied ? null : prev.point,
          permissionState: mapped.denied ? 'denied' : prev.permissionState,
          locating: false,
          errorMessage: mapped.message
        }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }, [applyBrowserPosition, stopWatching]);

  const requestBrowserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setRawReading((prev) => ({
        ...prev,
        locating: false,
        permissionState: 'denied',
        errorMessage: 'Browser geolocation is not supported on this browser.'
      }));
      return;
    }

    setRawReading((prev) => ({ ...prev, locating: true, errorMessage: null }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyBrowserPosition(pos);
        startWatchBrowserLocation();
      },
      (err) => {
        const mapped = mapGeolocationError(err);
        setRawReading((prev) => ({
          ...prev,
          point: mapped.denied ? null : prev.point,
          permissionState: mapped.denied ? 'denied' : prev.permissionState,
          locating: false,
          errorMessage: mapped.message
        }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, [applyBrowserPosition, startWatchBrowserLocation]);

  // Automatic Google-Maps-like startup: check permission & obtain location automatically.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    let cancelled = false;
    let permStatus: PermissionStatus | null = null;

    const initLocation = async () => {
      if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
        try {
          permStatus = await navigator.permissions.query({ name: 'geolocation' });
          if (cancelled) return;

          setRawReading((prev) => ({
            ...prev,
            permissionState: permStatus!.state
          }));

          if (permStatus.state === 'denied') {
            return;
          }

          permStatus.onchange = () => {
            if (cancelled || !permStatus) return;
            setRawReading((prev) => ({ ...prev, permissionState: permStatus!.state }));
            if (permStatus.state === 'granted') {
              requestBrowserLocation();
            } else if (permStatus.state === 'denied') {
              stopWatching();
              setRawReading((prev) => ({
                ...prev,
                point: null,
                errorMessage: 'Location permission denied.'
              }));
            }
          };
        } catch {
          // Permissions API unavailable; proceed directly with geolocation request.
        }
      }

      requestBrowserLocation();
    };

    void initLocation();

    return () => {
      cancelled = true;
      if (permStatus) permStatus.onchange = null;
    };
  }, [requestBrowserLocation, stopWatching]);

  const runSimulatedStep = useCallback(
    async (anchorIndex = 0) => {
      stopWatching();
      simReceiver.setAnchor(INDIA_SIMULATION_ANCHORS[anchorIndex] ?? INDIA_SIMULATION_ANCHORS[0]);
      await simReceiver.connect();
      const res = await simReceiver.readObservation();
      if (res.engineOutput?.observation) {
        const c = res.engineOutput.observation.coordinates;
        setSimActive(true);
        setSimPoint({ latitude: c.latitude, longitude: c.longitude });
        setSimTimestamp(res.engineOutput.observation.observedAtIso);
      }
    },
    [simReceiver, stopWatching]
  );

  const clearSimulatedLocation = useCallback(async () => {
    await simReceiver.disconnect();
    setSimActive(false);
    setSimPoint(null);
    setSimTimestamp(null);
  }, [simReceiver]);

  const location: ActiveLocationState = useMemo(() => {
    if (simActive && simPoint) {
      return {
        mode: 'SIMULATOR',
        automaticMode: 'DEVICE_LOCATION',
        point: simPoint,
        accuracyMeters: null,
        timestampIso: simTimestamp,
        isStale: false,
        warningMessage: 'Simulated coordinates only — not real NavIC.',
        label: 'Simulator (Testing Only)',
        reason: 'Simulated anchor active for software verification.',
        isNavic: false,
        permissionState: 'granted',
        errorMessage: null,
        locating: false
      };
    }

    const permissionGranted = rawReading.permissionState !== 'denied';
    const evalResult = evaluateAutomaticPositioning({
      platform: 'WEB_BROWSER',
      permissionGranted,
      hasCoordinates: rawReading.point !== null,
      coordinates: rawReading.point
        ? {
            latitude: rawReading.point.latitude,
            longitude: rawReading.point.longitude,
            datum: 'WGS-84'
          }
        : null,
      accuracyMeters: rawReading.accuracyMeters,
      timestampIso: rawReading.timestampIso,
      constellationReportingSupported: false,
      navicSatellitesInView: null,
      navicSatellitesUsedInFix: null,
      otherConstellationsUsedInFix: null,
      requireNavicOnly
    });

    const activePoint =
      evalResult.mode === 'NAVIC_UNAVAILABLE' || evalResult.mode === 'LOCATION_PERMISSION_REQUIRED'
        ? null
        : rawReading.point;

    return {
      mode: activePoint ? 'DEVICE_BROWSER' : 'NONE',
      automaticMode: evalResult.mode,
      point: activePoint,
      accuracyMeters: activePoint ? rawReading.accuracyMeters : null,
      timestampIso: activePoint ? rawReading.timestampIso : null,
      isStale: rawReading.isStale,
      warningMessage: rawReading.warningMessage,
      label: evalResult.statusLabel,
      reason: evalResult.reason,
      isNavic: false,
      permissionState: rawReading.permissionState,
      errorMessage: rawReading.errorMessage,
      locating: rawReading.locating
    };
  }, [simActive, simPoint, simTimestamp, rawReading, requireNavicOnly]);

  return {
    navicStatus,
    location,
    requireNavicOnly,
    setRequireNavicOnly,
    requestBrowserLocation,
    startWatchBrowserLocation,
    stopWatching,
    runSimulatedStep,
    clearSimulatedLocation
  };
}
