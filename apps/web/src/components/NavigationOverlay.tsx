import type { GeoPoint, RouteOption } from '@jatayu/api-contracts';
import type { ActiveLocationState } from '../hooks/usePositioning';
import { computeRouteProgress } from '../utils/navigationMath';
import { formatDistance, formatDuration } from './PlaceDirectionsPanel';

interface NavigationOverlayProps {
  route: RouteOption;
  destinationName: string;
  location: ActiveLocationState;
  manualStepIndex: number;
  onAdvanceStep: () => void;
  onRecentre: () => void;
  onExit: () => void;
}

export function NavigationOverlay({
  route,
  destinationName,
  location,
  manualStepIndex,
  onAdvanceStep,
  onRecentre,
  onExit
}: NavigationOverlayProps) {
  const hasLivePoint = location.point !== null && !location.isStale;
  const progress = hasLivePoint
    ? computeRouteProgress(location.point as GeoPoint, route)
    : null;

  const activeStep = progress
    ? progress.activeStep
    : (route.steps[manualStepIndex] ?? null);

  const remainingDist = progress
    ? progress.remainingDistanceMeters
    : route.steps.slice(manualStepIndex).reduce((acc, s) => acc + s.distanceMeters, 0) ||
      route.distanceMeters;

  const remainingDur = progress
    ? progress.remainingDurationSeconds
    : route.steps.slice(manualStepIndex).reduce((acc, s) => acc + s.durationSeconds, 0) ||
      route.durationSeconds;

  const etaText = progress?.etaIso
    ? new Date(progress.etaIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  const positionNotice = location.errorMessage
    ? location.errorMessage
    : location.warningMessage
      ? location.warningMessage
      : !hasLivePoint
        ? 'Live device position updates unavailable — showing planned route preview only.'
        : null;

  return (
    <>
      <div className="nav-top-banner" role="status" aria-live="polite">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#38bdf8', fontWeight: 700 }}>
            JATAYU Navigation ({route.profile}) → {destinationName || 'Destination'}
          </span>
          <span style={{ fontSize: '0.73rem', color: '#94a3b8' }}>
            Visual guidance • Voice TTS not yet implemented
          </span>
        </div>

        <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
          {activeStep ? activeStep.instruction : `Follow ${route.summary}`}
        </div>

        <div style={{ fontSize: '0.84rem', color: '#cbd5e1', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {activeStep && (
            <span>
              Segment: {formatDistance(progress?.distanceToNextTurnMeters ?? activeStep.distanceMeters)}
            </span>
          )}
          {progress && (
            <span>
              Progress: {progress.progressPercent}%
              {progress.isOffRoute ? ` (${progress.offRouteMeters} m off route)` : ''}
            </span>
          )}
        </div>

        {positionNotice && (
          <div style={{ fontSize: '0.76rem', color: '#fcd34d', marginTop: '2px' }}>
            {positionNotice}
          </div>
        )}
      </div>

      <div className="nav-bottom-bar">
        <div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--brand-emerald)' }}>
            {remainingDur !== null ? formatDuration(remainingDur) : 'Duration N/A'}
            {etaText ? ` • ETA ${etaText}` : ' • Planned total'}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Remaining: {formatDistance(remainingDist)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {!progress && route.steps.length > 1 && (
            <button
              type="button"
              className="btn-solid btn-outline"
              style={{ padding: '8px 10px' }}
              onClick={onAdvanceStep}
            >
              Next Turn ({Math.min(manualStepIndex + 1, route.steps.length)}/{route.steps.length})
            </button>
          )}
          <button
            type="button"
            className="btn-solid btn-outline"
            style={{ padding: '8px 12px' }}
            onClick={onRecentre}
          >
            Re-centre
          </button>
          <button
            type="button"
            className="btn-solid btn-saffron"
            style={{ padding: '8px 14px' }}
            onClick={onExit}
          >
            Exit
          </button>
        </div>
      </div>
    </>
  );
}
