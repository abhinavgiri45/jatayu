import { useState } from 'react';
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
  originSuggestions: PlaceSearchResult[];
  originSearching: boolean;
  onOriginQueryChange: (val: string) => void;
  onSelectOriginSuggestion: (place: PlaceSearchResult) => void;
  onSearchOrigin: () => void;
  onUseCurrentLocationAsOrigin: () => void;
  destinationLabel: string;
  onSwapEndpoints: () => void;
  profile: RoutingProfile;
  onProfileChange: (profile: RoutingProfile) => void;
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  routingLoading: boolean;
  routingError: string | null;
  onOpenDirections: () => void;
  onClearSelection: () => void;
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
  originSuggestions,
  originSearching,
  onOriginQueryChange,
  onSelectOriginSuggestion,
  onSearchOrigin,
  onUseCurrentLocationAsOrigin,
  destinationLabel,
  onSwapEndpoints,
  profile,
  onProfileChange,
  routes,
  selectedRouteId,
  onSelectRoute,
  routingLoading,
  routingError,
  onOpenDirections,
  onClearSelection,
  onCalculateRoutes,
  onStartNavigation,
  onClose
}: PlaceDirectionsPanelProps) {
  const [stepsExpanded, setStepsExpanded] = useState(false);

  if (mode === 'place' && !selectedPlace) return null;

  const activeRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;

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
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn-solid btn-saffron"
                style={{ flex: 1 }}
                onClick={onOpenDirections}
              >
                Get Directions
              </button>
              <button
                type="button"
                className="btn-solid btn-outline"
                onClick={onClearSelection}
                title="Clear destination"
              >
                Clear
              </button>
            </div>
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
                  placeholder="Starting point (search city or place)"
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

              {originSearching && (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Searching starting points…
                </div>
              )}

              {originSuggestions.length > 0 && (
                <div className="suggestions-list" style={{ border: '1px solid var(--border-subtle)', borderRadius: '9px' }}>
                  {originSuggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="suggestion-item"
                      onClick={() => onSelectOriginSuggestion(s)}
                    >
                      <span className="suggestion-title">{s.name}</span>
                      <span className="suggestion-sub">{s.displayName}</span>
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Start: {originPoint ? originLabel : 'Select a starting point or tap Locate'}
                </span>
                {originPoint && selectedPlace && (
                  <button
                    type="button"
                    className="btn-solid btn-outline"
                    style={{ padding: '3px 8px', fontSize: '0.75rem' }}
                    onClick={onSwapEndpoints}
                    title="Swap starting point and destination"
                  >
                    ⇅ Swap
                  </button>
                )}
              </div>

              <div className="field-input" style={{ background: 'var(--surface-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  <strong>To:</strong> {destinationLabel || 'Search or tap map for destination'}
                </span>
                {selectedPlace && (
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 0, cursor: 'pointer', color: 'var(--text-muted)', fontWeight: 600 }}
                    onClick={onClearSelection}
                    aria-label="Clear destination"
                  >
                    Clear
                  </button>
                )}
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

                {activeRoute && activeRoute.steps.length > 0 && (
                  <div>
                    <button
                      type="button"
                      className="btn-solid btn-outline"
                      style={{ width: '100%', padding: '6px 10px', fontSize: '0.8rem' }}
                      onClick={() => setStepsExpanded((v) => !v)}
                    >
                      {stepsExpanded
                        ? 'Hide Turn Steps'
                        : `View Turn Steps (${activeRoute.steps.length})`}
                    </button>

                    {stepsExpanded && (
                      <ol className="steps-preview-list">
                        {activeRoute.steps.map((st, idx) => (
                          <li key={`${idx}-${st.instruction}`}>
                            <span>{st.instruction}</span>
                            <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                              ({formatDistance(st.distanceMeters)})
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}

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
