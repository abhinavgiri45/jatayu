import { useCallback, useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import type {
  GeoPoint,
  PlaceSearchResult,
  RouteOption,
  RoutingProfile
} from '@jatayu/api-contracts';
import { DiagnosticsModal } from './components/DiagnosticsModal';
import { MapCanvas } from './components/MapCanvas';
import { MapControls } from './components/MapControls';
import { NavigationOverlay } from './components/NavigationOverlay';
import { PlaceDirectionsPanel } from './components/PlaceDirectionsPanel';
import { SearchBar } from './components/SearchBar';
import {
  DEFAULT_INDIA_CENTER,
  DEFAULT_INDIA_ZOOM,
  MAP_STYLE_LAYERS,
  type MapStyleConfig
} from './config/mapStyles';
import { usePositioning } from './hooks/usePositioning';
import {
  calculateRoutes,
  reverseGeocode,
  searchPlaces
} from './services/apiClient';

export function App() {
  const mapInstanceRef = useRef<L.Map | null>(null);
  const {
    navicStatus,
    location,
    requestBrowserLocation,
    startWatchBrowserLocation,
    stopWatching,
    runSimulatedStep,
    clearSimulatedLocation
  } = usePositioning();

  const [activeStyle, setActiveStyle] = useState<MapStyleConfig>(MAP_STYLE_LAYERS[0]);
  const [showIndiaBoundary, setShowIndiaBoundary] = useState(true);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  // Search state
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchEmpty, setSearchEmpty] = useState<string | null>(null);

  // Place & Directions state
  const [panelMode, setPanelMode] = useState<'closed' | 'place' | 'directions'>('closed');
  const [selectedPlace, setSelectedPlace] = useState<PlaceSearchResult | null>(null);
  const [originPoint, setOriginPoint] = useState<GeoPoint | null>(null);
  const [originLabel, setOriginLabel] = useState('');
  const [originQuery, setOriginQuery] = useState('');

  const [profile, setProfile] = useState<RoutingProfile>('driving');
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routingLoading, setRoutingLoading] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);

  // Dedicated Navigation mode
  const [navigating, setNavigating] = useState(false);
  const [navStepIndex, setNavStepIndex] = useState(0);
  const [followUser, setFollowUser] = useState(false);
  const skipNextSuggestRef = useRef(false);

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;

  // Debounced live search suggestions
  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchError(null);
      setSearchEmpty(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);
      setSearchEmpty(null);
      try {
        const res = await searchPlaces(trimmed, location.point ?? undefined);
        setSuggestions(res.results);
        if (res.results.length === 0) {
          setSearchEmpty(res.notice ?? 'No places found for this search.');
        }
      } catch (err) {
        setSuggestions([]);
        setSearchError(err instanceof Error ? err.message : 'Unable to reach search service.');
      } finally {
        setSearchLoading(false);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query, location.point]);

  const handleSubmitSearch = useCallback(async () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setSearchLoading(true);
    setSearchError(null);
    setSearchEmpty(null);
    try {
      const res = await searchPlaces(trimmed, location.point ?? undefined);
      setSuggestions(res.results);
      if (res.results.length === 0) {
        setSearchEmpty(res.notice ?? 'No places found for this search.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Search request failed.');
    } finally {
      setSearchLoading(false);
    }
  }, [query, location.point]);

  const handleSelectSuggestion = useCallback((place: PlaceSearchResult) => {
    skipNextSuggestRef.current = true;
    setSelectedPlace(place);
    setQuery(place.name);
    setSuggestions([]);
    setSearchEmpty(null);
    setPanelMode('place');
    setRoutes([]);
    setSelectedRouteId(null);

    const map = mapInstanceRef.current;
    if (map) {
      map.setView([place.coordinates.latitude, place.coordinates.longitude], 14, {
        animate: true
      });
    }
  }, []);

  const handleMapClick = useCallback(
    async (point: GeoPoint) => {
      if (navigating) return;
      setSuggestions([]);
      try {
        const rev = await reverseGeocode(point);
        const place: PlaceSearchResult = rev.place ?? {
          id: `${point.latitude},${point.longitude}`,
          name: 'Dropped Pin',
          displayName: `${point.latitude.toFixed(5)}°, ${point.longitude.toFixed(5)}°`,
          category: 'pin',
          type: 'coordinate',
          coordinates: point,
          source: 'Map Tap',
          attribution: '© OpenStreetMap contributors (ODbL 1.0)'
        };
        setSelectedPlace(place);
        setPanelMode('place');
      } catch {
        setSelectedPlace({
          id: `${point.latitude},${point.longitude}`,
          name: 'Selected Point',
          displayName: `${point.latitude.toFixed(5)}°, ${point.longitude.toFixed(5)}°`,
          category: 'pin',
          type: 'coordinate',
          coordinates: point,
          source: 'Map Tap',
          attribution: '© OpenStreetMap contributors (ODbL 1.0)'
        });
        setPanelMode('place');
      }
    },
    [navigating]
  );

  // Sync device/simulated location into origin automatically when available and origin unset
  useEffect(() => {
    if (location.point && !originPoint) {
      setOriginPoint(location.point);
      setOriginLabel(location.label);
    }
  }, [location.point, location.label, originPoint]);

  // Pan to location when user explicitly triggers locate or simulator
  useEffect(() => {
    if (location.point && mapInstanceRef.current && !navigating) {
      mapInstanceRef.current.setView(
        [location.point.latitude, location.point.longitude],
        Math.max(mapInstanceRef.current.getZoom(), 13),
        { animate: true }
      );
    }
  }, [location.point, navigating]);

  const handleSearchOrigin = useCallback(async () => {
    const trimmed = originQuery.trim();
    if (trimmed.length < 2) return;
    setRoutingError(null);
    try {
      const res = await searchPlaces(trimmed, undefined, 1);
      if (res.results.length === 0) {
        setRoutingError(`No starting point found matching "${trimmed}".`);
        return;
      }
      const first = res.results[0];
      setOriginPoint(first.coordinates);
      setOriginLabel(first.name);
      setOriginQuery(first.name);
    } catch (err) {
      setRoutingError(err instanceof Error ? err.message : 'Unable to resolve starting point.');
    }
  }, [originQuery]);

  const handleCalculateRoutes = useCallback(async () => {
    if (!originPoint || !selectedPlace) {
      setRoutingError('Select both a starting point and a destination.');
      return;
    }

    setRoutingLoading(true);
    setRoutingError(null);
    try {
      const res = await calculateRoutes({
        origin: originPoint,
        destination: selectedPlace.coordinates,
        profile,
        alternatives: true
      });
      if (res.routes.length === 0) {
        setRoutes([]);
        setSelectedRouteId(null);
        setRoutingError(res.notice ?? 'No route available between these points.');
        return;
      }
      setRoutes(res.routes);
      setSelectedRouteId(res.routes[0].id);
    } catch (err) {
      setRoutes([]);
      setSelectedRouteId(null);
      setRoutingError(err instanceof Error ? err.message : 'Unable to calculate route.');
    } finally {
      setRoutingLoading(false);
    }
  }, [originPoint, selectedPlace, profile]);

  const handleStartNavigation = useCallback(() => {
    if (!selectedRoute) return;
    setNavigating(true);
    setNavStepIndex(0);
    setFollowUser(true);
    if (location.mode === 'DEVICE_BROWSER') {
      startWatchBrowserLocation();
    }
  }, [selectedRoute, location.mode, startWatchBrowserLocation]);

  const handleExitNavigation = useCallback(() => {
    setNavigating(false);
    setFollowUser(false);
    stopWatching();
  }, [stopWatching]);

  const handleRecentre = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const focus = location.point ?? originPoint ?? selectedPlace?.coordinates;
    if (focus) {
      map.setView([focus.latitude, focus.longitude], 15, { animate: true });
    }
    setFollowUser(true);
  }, [location.point, originPoint, selectedPlace]);

  const handleResetOrientation = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView(DEFAULT_INDIA_CENTER, DEFAULT_INDIA_ZOOM, { animate: true });
  }, []);

  const statusDotClass =
    location.mode === 'DEVICE_BROWSER'
      ? 'dot-blue'
      : location.mode === 'SIMULATOR'
        ? 'dot-emerald'
        : 'dot-amber';

  return (
    <div className={`map-shell ${navigating ? 'is-navigating' : ''}`}>
      <MapCanvas
        center={DEFAULT_INDIA_CENTER}
        zoom={DEFAULT_INDIA_ZOOM}
        styleConfig={activeStyle}
        showIndiaBoundary={showIndiaBoundary}
        userPoint={location.point}
        originPoint={panelMode === 'directions' || navigating ? originPoint : null}
        destinationPoint={selectedPlace?.coordinates ?? null}
        routes={routes}
        selectedRouteId={selectedRouteId}
        followUser={followUser}
        onMapReady={(map) => {
          mapInstanceRef.current = map;
        }}
        onMapClick={handleMapClick}
        onSelectRoute={setSelectedRouteId}
      />

      {!navigating && (
        <div className="top-left-overlay">
          <SearchBar
            query={query}
            onQueryChange={setQuery}
            onSubmitSearch={handleSubmitSearch}
            onClear={() => {
              setQuery('');
              setSuggestions([]);
              setSearchError(null);
              setSearchEmpty(null);
            }}
            onOpenDirections={() => {
              setSuggestions([]);
              setSearchEmpty(null);
              setPanelMode('directions');
            }}
            onOpenDiagnostics={() => setDiagnosticsOpen(true)}
            suggestions={suggestions}
            loading={searchLoading}
            errorMessage={searchError}
            emptyNotice={searchEmpty}
            onSelectSuggestion={handleSelectSuggestion}
          />

          {location.errorMessage && <div className="inline-error">{location.errorMessage}</div>}

          {panelMode !== 'closed' && (
            <PlaceDirectionsPanel
              mode={panelMode}
              selectedPlace={selectedPlace}
              originLabel={originLabel}
              originPoint={originPoint}
              originQuery={originQuery}
              onOriginQueryChange={setOriginQuery}
              onSearchOrigin={handleSearchOrigin}
              onUseCurrentLocationAsOrigin={() => {
                requestBrowserLocation();
                if (location.point) {
                  setOriginPoint(location.point);
                  setOriginLabel(location.label);
                }
              }}
              destinationLabel={selectedPlace?.name ?? ''}
              profile={profile}
              onProfileChange={setProfile}
              routes={routes}
              selectedRouteId={selectedRouteId}
              onSelectRoute={setSelectedRouteId}
              routingLoading={routingLoading}
              routingError={routingError}
              onOpenDirections={() => {
              setSuggestions([]);
              setSearchEmpty(null);
              setPanelMode('directions');
            }}
              onCalculateRoutes={handleCalculateRoutes}
              onStartNavigation={handleStartNavigation}
              onClose={() => {
                setPanelMode('closed');
                setRoutes([]);
                setSelectedRouteId(null);
              }}
            />
          )}
        </div>
      )}

      {navigating && selectedRoute && (
        <NavigationOverlay
          route={selectedRoute}
          stepIndex={navStepIndex}
          onAdvanceStep={() =>
            setNavStepIndex((idx) => Math.min(idx + 1, Math.max(0, selectedRoute.steps.length - 1)))
          }
          onRecentre={handleRecentre}
          onExit={handleExitNavigation}
        />
      )}

      <MapControls
        activeStyle={activeStyle}
        onSelectStyle={setActiveStyle}
        showIndiaBoundary={showIndiaBoundary}
        onToggleIndiaBoundary={setShowIndiaBoundary}
        onZoomIn={() => mapInstanceRef.current?.zoomIn()}
        onZoomOut={() => mapInstanceRef.current?.zoomOut()}
        onResetOrientation={handleResetOrientation}
        onLocateMe={requestBrowserLocation}
        locating={location.locating}
      />

      {!navigating && (
        <div className="bottom-left-bar">
          <button
            type="button"
            className="status-chip"
            onClick={() => setDiagnosticsOpen(true)}
            title="View NavIC positioning status & settings"
          >
            <span className={`dot ${statusDotClass}`} />
            <span>
              {location.mode === 'NONE'
                ? 'NavIC Receiver Required'
                : location.mode === 'SIMULATOR'
                  ? 'Simulator Active (Not NavIC)'
                  : 'Device Location (Not NavIC)'}
            </span>
          </button>
        </div>
      )}

      <DiagnosticsModal
        open={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        navicStatus={navicStatus}
        location={location}
        onRunSimulator={(idx) => {
          void runSimulatedStep(idx);
        }}
        onClearLocation={() => {
          void clearSimulatedLocation();
        }}
      />
    </div>
  );
}

export default App;
