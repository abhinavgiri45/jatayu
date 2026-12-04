export function AboutPage() {
  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Mission &amp; Vision</span>
        <h1>About JATAYU</h1>
        <p>
          An open-source Indian navigation technology initiative aiming to develop an independent
          navigation ecosystem using Indian satellite navigation infrastructure, indigenous software,
          and open geographical data.
        </p>
      </div>

      <div className="grid-2">
        <article className="card">
          <h3>Our Mission</h3>
          <p>
            Develop an Indian-owned, community-auditable navigation platform capable of providing
            positioning, maps, routing, and navigation without depending on US GPS for its intended
            positioning service.
          </p>
        </article>

        <article className="card">
          <h3>Long-Term Vision</h3>
          <p>
            Research indigenous navigation receivers, open positioning engines, and eventually
            independent satellite navigation infrastructure—starting with accessible software tools
            built at zero licensing cost on open standards.
          </p>
        </article>
      </div>

      <article className="card">
        <h3>Important Technical Distinction</h3>
        <p style={{ marginBottom: '0.85rem' }}>
          JATAYU maintains strict engineering honesty across three distinct technology layers:
        </p>
        <div className="grid-3">
          <div className="kv-item">
            <span className="kv-label">1. Satellite Positioning</span>
            <p style={{ marginTop: '0.4rem', fontSize: '0.88rem' }}>
              Computing coordinates from radio signals broadcast by constellations such as India&apos;s
              NavIC/IRNSS. JATAYU does <strong>not</strong> own or operate NavIC satellites; it builds
              software to consume compatible receiver output.
            </p>
          </div>
          <div className="kv-item">
            <span className="kv-label">2. Map Hosting</span>
            <p style={{ marginTop: '0.4rem', fontSize: '0.88rem' }}>
              Rendering street, terrain, and boundary tiles visually on screen using Leaflet and
              OpenStreetMap vector/raster data licensed under ODbL 1.0.
            </p>
          </div>
          <div className="kv-item">
            <span className="kv-label">3. Geocoding &amp; Routing</span>
            <p style={{ marginTop: '0.4rem', fontSize: '0.88rem' }}>
              Translating place names into coordinates and calculating turn-by-turn paths over a road
              graph—separate from satellite signal reception itself.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
