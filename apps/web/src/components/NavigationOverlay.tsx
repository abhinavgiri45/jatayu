import type { RouteOption } from '@jatayu/api-contracts';
import { formatDistance, formatDuration } from './PlaceDirectionsPanel';

interface NavigationOverlayProps {
  route: RouteOption;
  stepIndex: number;
  onAdvanceStep: () => void;
  onRecentre: () => void;
  onExit: () => void;
}

export function NavigationOverlay({
  route,
  stepIndex,
  onAdvanceStep,
  onRecentre,
  onExit
}: NavigationOverlayProps) {
  const steps = route.steps;
  const activeStep = steps[stepIndex] ?? null;

  const remainingDistance = steps
    .slice(stepIndex)
    .reduce((acc, s) => acc + s.distanceMeters, 0);
  const remainingDuration = steps
    .slice(stepIndex)
    .reduce((acc, s) => acc + s.durationSeconds, 0);

  const etaDate = new Date(Date.now() + (remainingDuration || route.durationSeconds) * 1000);
  const etaText = etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <div className="nav-top-banner" role="status" aria-live="polite">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#38bdf8', fontWeight: 700 }}>
            JATAYU Navigation ({route.profile})
          </span>
          <span style={{ fontSize: '0.73rem', color: '#94a3b8' }}>
            Visual turn preview • Voice TTS not yet implemented
          </span>
        </div>
        <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
          {activeStep ? activeStep.instruction : `Follow ${route.summary}`}
        </div>
        {activeStep && (
          <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
            Next maneuver segment: {formatDistance(activeStep.distanceMeters)}
          </div>
        )}
      </div>

      <div className="nav-bottom-bar">
        <div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--brand-emerald)' }}>
            {formatDuration(remainingDuration || route.durationSeconds)} &bull; ETA {etaText}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Remaining: {formatDistance(remainingDistance || route.distanceMeters)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {steps.length > 1 && (
            <button
              type="button"
              className="btn-solid btn-outline"
              style={{ padding: '8px 10px' }}
              onClick={onAdvanceStep}
            >
              Next Turn ({Math.min(stepIndex + 1, steps.length)}/{steps.length})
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
