import { GITHUB_REPO_URL } from '../services/apiClient';

export function OpenSourcePage() {
  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Community &amp; Licensing</span>
        <h1>Open Source Governance</h1>
        <p>
          JATAYU software is licensed under the GNU General Public License v3.0 (GPL-3.0) with a ₹0
          free-tier infrastructure target.
        </p>
      </div>

      <div className="grid-2">
        <article className="card">
          <h3>Software Licence: GNU GPL-3.0</h3>
          <p style={{ marginBottom: '0.75rem' }}>
            All original JATAYU source code—frontend, Cloudflare Worker API, positioning models,
            and documentation—is free and open-source under GNU GPL-3.0-or-later.
          </p>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
            Inspect Repository on GitHub
          </a>
        </article>

        <article className="card">
          <h3>Geographic Data: OpenStreetMap ODbL 1.0</h3>
          <p>
            Map tiles and OpenStreetMap geographical datasets remain licensed under the Open
            Database License (ODbL 1.0) by OpenStreetMap contributors. JATAYU never relicenses
            third-party map datasets under GPL-3.0 and always preserves attribution.
          </p>
        </article>
      </div>

      <article className="card">
        <h3>Zero-Cost Engineering Principles</h3>
        <ul className="clean-list">
          <li>No paid proprietary mapping APIs, closed SDKs, or credit-card-gated services.</li>
          <li>Designed to run smoothly on modest hardware and Cloudflare&apos;s free tier.</li>
          <li>Clear separation of concerns between software, open map data, and future hardware.</li>
        </ul>
      </article>
    </div>
  );
}
