export function RoadmapPage() {
  const milestones = [
    {
      phase: 'M1 • Foundation (Current)',
      badge: 'badge-implemented',
      status: 'Active Milestone',
      items: [
        'Public GNU GPL-3.0 GitHub repository & lightweight monorepo structure.',
        'Shared constellation-agnostic TypeScript positioning interfaces & simulator.',
        'Cloudflare Workers + Hono API (/api/health and placeholder v1 endpoints).',
        'React + Leaflet + OpenStreetMap web application and M1 documentation.'
      ]
    },
    {
      phase: 'M2 • Receiver Hardware Integration',
      badge: 'badge-dev',
      status: 'Next Milestone (Requires Approval)',
      items: [
        'Compatible NavIC L5/S/L1 USB-UART / serial receiver ingestion daemon.',
        'Strict NMEA-0183 (GI / GN) parser with hardware provenance verification.',
        'Live /api/v1/position and /api/v1/satellites telemetry backed by real fixes.'
      ]
    },
    {
      phase: 'M3 • Maps, Geocoding & Routing',
      badge: 'badge-research',
      status: 'Planned',
      items: [
        'OpenStreetMap road-graph routing & geocoding integration.',
        'Cloudflare D1 persistence for anonymized coverage & receiver diagnostics.',
        'Offline vector tile caching for remote Indian corridors.'
      ]
    },
    {
      phase: 'M4 • Indigenous Receiver & SDR Research',
      badge: 'badge-research',
      status: 'Long-Term Research',
      items: [
        'Open-source RF front-end & SDR baseband exploration for civil NavIC signals.',
        'Multi-constellation integrity monitoring and precision timing benchmarks.',
        'Community hardware kits for Indian universities and makers.'
      ]
    }
  ];

  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Phased Engineering Plan</span>
        <h1>JATAYU Roadmap</h1>
        <p>
          Honest, incremental milestones moving from open-source software foundations to receiver
          hardware and indigenous navigation R&amp;D.
        </p>
      </div>

      <div className="grid-2">
        {milestones.map((m) => (
          <article key={m.phase} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{m.phase}</h3>
              <span className={`badge ${m.badge}`}>{m.status}</span>
            </div>
            <ul className="clean-list">
              {m.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
