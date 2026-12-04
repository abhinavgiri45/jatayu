import { useState } from 'react';
import { validateCoordinates } from '@jatayu/shared';

export function TechnologyPage() {
  const [latInput, setLatInput] = useState('13.0358');
  const [lonInput, setLonInput] = useState('77.5138');
  const [altInput, setAltInput] = useState('920');

  const lat = Number(latInput);
  const lon = Number(lonInput);
  const alt = altInput.trim() === '' ? null : Number(altInput);

  const validation = validateCoordinates({
    latitude: lat,
    longitude: lon,
    altitudeMeters: alt,
    datum: 'WGS-84'
  });

  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Architecture &amp; Shared Engine</span>
        <h1>Technology Stack</h1>
        <p>
          Designed to stay lightweight, modular, and strictly decoupled from any single foreign GNSS
          constellation.
        </p>
      </div>

      <div className="grid-3">
        <article className="card">
          <h3>Frontend</h3>
          <ul className="clean-list">
            <li>React 19 + TypeScript + Vite</li>
            <li>Leaflet mapping over OpenStreetMap</li>
            <li>Zero heavy UI framework bloat</li>
          </ul>
        </article>
        <article className="card">
          <h3>Backend Edge</h3>
          <ul className="clean-list">
            <li>Cloudflare Workers + Hono + TypeScript</li>
            <li>Strict origin-checked CORS</li>
            <li>Prepared for Cloudflare D1 in later milestones</li>
          </ul>
        </article>
        <article className="card">
          <h3>Positioning Core</h3>
          <ul className="clean-list">
            <li>Pluggable <code>PositioningProvider</code> interface</li>
            <li>Explicit <code>SatelliteSystem</code> &amp; <code>provenance</code> tags</li>
            <li>NavIC L5 / S / L1 civil metadata schema</li>
          </ul>
        </article>
      </div>

      <article className="card">
        <h3>Interactive WGS-84 &amp; NavIC Coverage Validator</h3>
        <p style={{ marginBottom: '1rem' }}>
          Backed directly by <code>validateCoordinates()</code> in <code>@jatayu/shared</code>.
        </p>

        <div className="grid-3" style={{ marginBottom: '1rem' }}>
          <div className="field-group">
            <label htmlFor="val-lat">Latitude (deg)</label>
            <input
              id="val-lat"
              type="text"
              className="input-control"
              value={latInput}
              onChange={(e) => setLatInput(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="val-lon">Longitude (deg)</label>
            <input
              id="val-lon"
              type="text"
              className="input-control"
              value={lonInput}
              onChange={(e) => setLonInput(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="val-alt">Altitude (m, optional)</label>
            <input
              id="val-alt"
              type="text"
              className="input-control"
              value={altInput}
              onChange={(e) => setAltInput(e.target.value)}
            />
          </div>
        </div>

        <pre className="mono-box">{JSON.stringify(validation, null, 2)}</pre>
      </article>
    </div>
  );
}
