import { ArchitectureDiagram } from '../components/ArchitectureDiagram';
import { OrbitalHeroGraphic } from '../components/OrbitalHeroGraphic';
import { GITHUB_REPO_URL } from '../services/apiClient';
import type { PageId } from '../types/navigation';

interface HomePageProps {
  onSelectPage: (page: PageId) => void;
}

export function HomePage({ onSelectPage }: HomePageProps) {
  return (
    <div className="page-section card-stack">
      <section className="hero-grid">
        <div>
          <span className="eyebrow">Milestone 1 • Open-Source Foundation v0.1.0</span>
          <h1 className="hero-title">JATAYU</h1>
          <p className="hero-tagline">One Nation. Independent Navigation.</p>
          <p className="hero-description">
            An open-source initiative to develop India&apos;s independent navigation technology
            ecosystem.
          </p>
          <div className="action-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onSelectPage('technology')}
            >
              Explore Technology
            </button>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              View Source Code
            </a>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onSelectPage('maps')}
            >
              Open Map Simulator
            </button>
          </div>
        </div>

        <OrbitalHeroGraphic />
      </section>

      <section aria-labelledby="project-status-heading">
        <div className="section-header">
          <h2 id="project-status-heading">Project Status &amp; Engineering Transparency</h2>
          <p>
            JATAYU builds software to consume compatible NavIC receiver data. JATAYU does not own
            or operate satellites, and real receiver hardware integration is scheduled for
            Milestone 2.
          </p>
        </div>

        <div className="grid-3">
          <article className="card">
            <span className="badge badge-implemented">Currently Implemented (M1)</span>
            <h3 style={{ marginTop: '0.7rem' }}>Foundation Platform</h3>
            <ul className="clean-list">
              <li>TypeScript monorepo with modular <code>@jatayu/shared</code> domain models.</li>
              <li>Constellation-agnostic positioning simulator and coordinate validator.</li>
              <li>Cloudflare Workers + Hono API with <code>/api/health</code> and placeholder v1 routes.</li>
              <li>Responsive React + Leaflet + OpenStreetMap web platform.</li>
              <li>GNU GPL-3.0 licensing and OpenStreetMap ODbL attribution compliance.</li>
            </ul>
          </article>

          <article className="card">
            <span className="badge badge-dev">Under Development (M2–M3)</span>
            <h3 style={{ marginTop: '0.7rem' }}>Receiver &amp; Routing Layers</h3>
            <ul className="clean-list">
              <li>NMEA-0183 (<code>GI</code> / <code>GN</code>) parser for compatible NavIC L5/S/L1 receivers.</li>
              <li>Local WebSerial / WebSocket bridge to feed real hardware packets.</li>
              <li>OpenStreetMap-backed routing engine and offline tile caching.</li>
              <li>Cloudflare D1 persistence for anonymized telemetry benchmarks.</li>
            </ul>
          </article>

          <article className="card">
            <span className="badge badge-research">Future Research Goals (M4+)</span>
            <h3 style={{ marginTop: '0.7rem' }}>Indigenous Ecosystem</h3>
            <ul className="clean-list">
              <li>Open hardware reference designs for dual-band NavIC L5 + S receivers.</li>
              <li>Indigenous baseband SDR signal-processing and positioning engine.</li>
              <li>Multi-constellation integrity monitoring across Indian terrain.</li>
              <li>Long-term study toward sovereign navigation infrastructure.</li>
            </ul>
          </article>
        </div>
      </section>

      <section aria-label="System Architecture">
        <ArchitectureDiagram />
      </section>
    </div>
  );
}
