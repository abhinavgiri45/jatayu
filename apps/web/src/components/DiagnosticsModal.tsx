import type { PositionStatusResponse } from '@jatayu/api-contracts';
import { INDIA_SIMULATION_ANCHORS } from '@jatayu/shared';
import type { ActiveLocationState } from '../hooks/usePositioning';
import { API_BASE_URL, GITHUB_REPO_URL } from '../services/apiClient';

interface DiagnosticsModalProps {
  open: boolean;
  onClose: () => void;
  navicStatus: PositionStatusResponse;
  location: ActiveLocationState;
  onRunSimulator: (anchorIdx: number) => void;
  onClearLocation: () => void;
}

export function DiagnosticsModal({
  open,
  onClose,
  navicStatus,
  location,
  onRunSimulator,
  onClearLocation
}: DiagnosticsModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="JATAYU Settings and NavIC Diagnostics">
      <div className="modal-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">JATAYU — Settings &amp; NavIC Diagnostics</h2>
            <p className="panel-sub">One Nation. Independent Navigation. &bull; GNU GPL-3.0</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            ✕
          </button>
        </div>

        <div className="inline-note">
          <strong>NavIC Positioning Status:</strong>{' '}
          {navicStatus.navicAvailable ? 'Connected' : 'Receiver Required (Not Connected)'}.{' '}
          {navicStatus.message}
        </div>

        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div>
            <strong>Active Location Source:</strong> {location.label}
          </div>
          <div>
            <strong>GPS Silently Substituted:</strong>{' '}
            {navicStatus.gpsSilentlySubstituted ? 'Yes' : 'No (Strict NavIC-first policy)'}
          </div>
          <div>
            <strong>Browser Geolocation Labelled as NavIC:</strong> Never
          </div>
          <div>
            <strong>Backend API:</strong> <code>{API_BASE_URL}</code>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '6px' }}>
            Development Positioning Simulator (Testing Only)
          </div>
          <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Simulates a reference coordinate inside India strictly for software testing—never
            claims real NavIC satellite reception.
          </p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {INDIA_SIMULATION_ANCHORS.slice(0, 3).map((anchor, idx) => (
              <button
                key={anchor.id}
                type="button"
                className="btn-solid btn-outline"
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                onClick={() => onRunSimulator(idx)}
              >
                Simulate {anchor.state}
              </button>
            ))}
            {location.mode === 'SIMULATOR' && (
              <button
                type="button"
                className="btn-solid btn-outline"
                style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                onClick={onClearLocation}
              >
                Clear Simulator
              </button>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div>
            <strong>Official ISRO References:</strong>{' '}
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
            <strong>Attribution &amp; Source:</strong> Map data © OpenStreetMap contributors (ODbL
            1.0). Official India composite boundary overlay derived from Survey of India-aligned
            DataMeet dataset (CC-0). Software licensed under GNU GPL-3.0 on{' '}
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
