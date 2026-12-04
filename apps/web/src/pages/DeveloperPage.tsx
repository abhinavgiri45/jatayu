import { useState } from 'react';
import { DEFAULT_API_BASE_URL, probeApiEndpoint, type ApiProbeResult } from '../services/apiClient';

const ENDPOINTS = [
  { path: '/api/health', label: 'Health Check' },
  { path: '/api/v1/status', label: 'Platform Status' },
  { path: '/api/v1/position', label: 'Position (Placeholder)' },
  { path: '/api/v1/satellites', label: 'Satellites (Placeholder)' },
  { path: '/api/v1/receiver-policy', label: 'NavIC Policy Metadata' }
] as const;

export function DeveloperPage() {
  const [baseUrl, setBaseUrl] = useState(DEFAULT_API_BASE_URL);
  const [loadingPath, setLoadingPath] = useState<string | null>(null);
  const [result, setResult] = useState<ApiProbeResult | null>(null);

  const runProbe = async (path: string) => {
    setLoadingPath(path);
    const probe = await probeApiEndpoint(baseUrl, path);
    setResult(probe);
    setLoadingPath(null);
  };

  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Cloudflare Workers + Hono</span>
        <h1>Developer Platform &amp; API Inspector</h1>
        <p>
          Inspect JATAYU&apos;s TypeScript edge API endpoints. <code>/api/v1/position</code> and{' '}
          <code>/api/v1/satellites</code> explicitly report unimplemented receiver integration rather
          than fabricating observations.
        </p>
      </div>

      <article className="card">
        <div className="field-group" style={{ maxWidth: '540px', marginBottom: '1rem' }}>
          <label htmlFor="api-base-input">API Base URL</label>
          <input
            id="api-base-input"
            type="url"
            className="input-control"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="http://127.0.0.1:8787"
          />
        </div>

        <div className="action-row">
          {ENDPOINTS.map((ep) => (
            <button
              key={ep.path}
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loadingPath !== null}
              onClick={() => void runProbe(ep.path)}
            >
              {loadingPath === ep.path ? 'Requesting…' : `GET ${ep.path}`}
            </button>
          ))}
        </div>

        {result && (
          <div style={{ marginTop: '1.1rem' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              <strong>Endpoint:</strong> <code>{result.endpoint}</code> &bull;{' '}
              <strong>Status:</strong> {result.statusCode ?? 'Network/CORS Error'} &bull;{' '}
              <strong>Latency:</strong> {result.latencyMs} ms
            </div>
            <pre className="mono-box">
              {JSON.stringify(
                result.errorMessage ? { error: result.errorMessage } : result.payload,
                null,
                2
              )}
            </pre>
          </div>
        )}
      </article>

      <article className="card">
        <h3>Shared TypeScript Domain Contracts</h3>
        <pre className="mono-box" style={{ marginTop: '0.75rem' }}>
{`export interface NavicReceiverInput extends GnssReceiverInput {
  preferredSystem: 'NAVIC';
  talkerId: 'GI' | 'GN' | 'SIM';
  civilBandsSupported: ReadonlyArray<'NAVIC_L5' | 'NAVIC_S' | 'NAVIC_L1'>;
  hardwareConnected: boolean;
}`}
        </pre>
      </article>
    </div>
  );
}
