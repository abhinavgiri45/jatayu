import type { PositionStatusResponse } from '@jatayu/api-contracts';
import { INDIA_SIMULATION_ANCHORS } from '@jatayu/shared';
import type { ActiveLocationState } from '../hooks/usePositioning';
import { API_BASE_URL, GITHUB_REPO_URL } from '../services/apiClient';

interface DiagnosticsModalProps {
  open: boolean;
  onClose: () => void;
  navicStatus: PositionStatusResponse;
  location: ActiveLocationState;
  requireNavicOnly: boolean;
  onToggleNavicOnly: (enabled: boolean) => void;
  onRequestLocation: () => void;
  onRunSimulator: (anchorIdx: number) => void;
  onClearLocation: () => void;
}

export function DiagnosticsModal({
  open,
  onClose,
  navicStatus,
  location,
  requireNavicOnly,
  onToggleNavicOnly,
  onRequestLocation,
  onRunSimulator,
  onClearLocation
}: DiagnosticsModalProps) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="JATAYU Location and NavIC Status"
    >
      <div className="modal-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">JATAYU — Location &amp; NavIC Status</h2>
            <p className="panel-sub">Automatic built-in positioning &bull; GNU GPL-3.0</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            ✕
          </button>
        </div>

        <div className="inline-note">
          <strong>Current Mode: {location.automaticMode.replace(/_/g, ' ')}</strong>
          <div style={{ marginTop: '4px' }}>{location.reason}</div>
        </div>

        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <div>
            <strong>Location Source:</strong> {location.label}
          </div>
          <div>
            <strong>NavIC Verification:</strong>{' '}
            {location.automaticMode === 'NAVIC_VERIFIED'
              ? 'Verified via device constellation observations'
              : 'Not verifiable from standard Web Browser Geolocation API'}
          </div>
          <div>
            <strong>GPS Silently Substituted in NavIC-Only Mode:</strong>{' '}
            {navicStatus.gpsSilentlySubstituted ? 'Yes' : 'No (Never substituted)'}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={requireNavicOnly}
              onChange={(e) => onToggleNavicOnly(e.target.checked)}
            />
            <span>Strict NavIC-Only Mode</span>
          </label>
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            When enabled, JATAYU refuses ordinary device location unless NavIC constellation
            participation is verified (on web browsers, this enters{' '}
            <code>NAVIC_UNAVAILABLE</code> without falling back to GPS).
          </p>

          {location.automaticMode === 'LOCATION_PERMISSION_REQUIRED' && (
            <button
              type="button"
              className="btn-solid btn-saffron"
              style={{ alignSelf: 'flex-start', padding: '7px 12px', fontSize: '0.82rem' }}
              onClick={onRequestLocation}
            >
              Grant Location Permission
            </button>
          )}
        </div>

        <details style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
          <summary style={{ fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            Developer Testing &amp; API Diagnostics
          </summary>
          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Backend API: <code>{API_BASE_URL}</code>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {INDIA_SIMULATION_ANCHORS.slice(0, 3).map((anchor, idx) => (
                <button
                  key={anchor.id}
                  type="button"
                  className="btn-solid btn-outline"
                  style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                  onClick={() => onRunSimulator(idx)}
                >
                  Simulate {anchor.state}
                </button>
              ))}
              {location.mode === 'SIMULATOR' && (
                <button
                  type="button"
                  className="btn-solid btn-outline"
                  style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                  onClick={onClearLocation}
                >
                  Clear Simulator
                </button>
              )}
            </div>
          </div>
        </details>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div>
            <strong>ISRO NavIC Reference:</strong>{' '}
            <a
              href="https://www.isro.gov.in/SatelliteNavigationServices.html"
              target="_blank"
              rel="noreferrer"
            >
              Satellite Navigation Services
            </a>{' '}
            &bull;{' '}
            <a
              href="https://www.isro.gov.in/FAQ_Applications.html"
              target="_blank"
              rel="noreferrer"
            >
              ISRO FAQ
            </a>
          </div>
          <div>
            <strong>Attribution &amp; License:</strong> © OpenStreetMap contributors (ODbL 1.0),
            Survey-of-India-aligned boundary overlay (CC-0), GNU GPL-3.0 on{' '}
            <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
