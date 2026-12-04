import type {
  GeoPoint,
  PlaceSearchResult,
  RouteOption,
  RoutingProfile
} from '@jatayu/api-contracts';

interface PlaceDirectionsPanelProps {
  mode: 'place' | 'directions';
  selectedPlace: PlaceSearchResult | null;
  originLabel: string;
  originPoint: GeoPoint | null;
  originQuery: string;
  onOriginQueryChange: (val: string) => void;
  onSearchOrigin: () => void;
  onUseCurrentLocationAsOrigin: () => void;
  destinationLabel: string;
  profile: RoutingProfile;
  onProfileChange: (profile: RoutingProfile) => void;
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  routingLoading: boolean;
  routingError: string | null;
  onOpenDirections: () => void;
  onCalculateRoutes: () => void;
  onStartNavigation: () => void;
  onClose: () => void;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${Math.max(1, mins)} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

export function PlaceDirectionsPanel({
  mode,
  selectedPlace,
  originLabel,
  originPoint,
  originQuery,
  onOriginQueryChange,
  onSearchOrigin,
  onUseCurrentLocationAsOrigin,
  destinationLabel,
  profile,
  onProfileChange,
  routes,
  selectedRouteId,
  onSelectRoute,
  routingLoading,
  routingError,
  onOpenDirections,
  onCalculateRoutes,
  onStartNavigation,
  onClose
}: PlaceDirectionsPanelProps) {
  if (mode === 'place' && !selectedPlace) return null;

  return (
    <section className="floating-card" aria-label={mode === 'place' ? 'Selected place' : 'Directions'}>
      <div className="panel-body">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              {mode === 'place' ? selectedPlace?.name : 'Directions'}
            </h2>
            {mode === 'place' && selectedPlace && (
              <p className="panel-sub">{selectedPlace.displayName}</p>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close panel"
            title="Close"
          >
            ✕
          </button>
        </div>

        {mode === 'place' && selectedPlace && (
          <>
            <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {selectedPlace.coordinates.latitude.toFixed(5)}°,{' '}
              {selectedPlace.coordinates.longitude.toFixed(5)}° &bull; {selectedPlace.category}
            </div>
            <button
              type="button"
              className="btn-solid btn-saffron"
              onClick={onOpenDirections}
            >
              Get Directions
            </button>
          </>
        )}

        {mode === 'directions' && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  className="field-input"
                  value={originQuery}
                  onChange={(e) => onOriginQueryChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onSearchOrigin();
                    }
                  }}
                  placeholder="Starting point (type city/place & press Enter)"
                  aria-label="Starting point"
                />
                <button
                  type="button"
                  className="btn-solid btn-outline"
                  style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}
                  onClick={onUseCurrentLocationAsOrigin}
                  title="Use Device Location (Browser)"
                >
                  Locate
                </button>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Start: {originPoint ? originLabel : 'Select a starting point or tap Locate'}
              </div>

              <div className="field-input" style={{ background: 'var(--surface-subtle)' }}>
                <strong>To:</strong> {destinationLabel || 'Search or tap map for destination'}
              </div>
            </div>

            <div className="profile-tabs" role="tablist" aria-label="Travel profile">
              <button
                type="button"
                role="tab"
                aria-selected={profile === 'driving'}
                className={`tab-btn ${profile === 'driving' ? 'active' : ''}`}
                onClick={() => onProfileChange('driving')}
              >
                Driving
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={profile === 'walking'}
                className={`tab-btn ${profile === 'walking' ? 'active' : ''}`}
                onClick={() => onProfileChange('walking')}
              >
                Walking
              </button>
            </div>

            <button
              type="button"
              className="btn-solid btn-outline"
              disabled={routingLoading}
              onClick={onCalculateRoutes}
            >
              {routingLoading ? 'Calculating route…' : 'Calculate Route'}
            </button>

            {routingError && <div className="inline-error">{routingError}</div>}

            {routes.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {routes.map((route, idx) => (
                  <button
                    key={route.id}
                    type="button"
                    className={`route-card ${route.id === selectedRouteId ? 'selected' : ''}`}
                    onClick={() => onSelectRoute(route.id)}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {formatDuration(route.durationSeconds)}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Route {idx + 1}: {route.summary}
                      </div>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--brand-saffron)' }}>
                      {formatDistance(route.distanceMeters)}
                    </div>
                  </button>
                ))}

                <button
                  type="button"
                  className="btn-solid btn-saffron"
                  onClick={onStartNavigation}
                >
                  Start Navigation
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
