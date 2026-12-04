/**
 * Architecture pipeline diagram:
 * NavIC receiver -> Positioning software -> JATAYU API -> Applications
 */
export function ArchitectureDiagram() {
  const stages = [
    {
      step: '01',
      title: 'NavIC Receiver',
      subtitle: 'Compatible L5 / S / L1 hardware',
      status: 'Planned (M2)',
      badgeClass: 'badge-dev',
      detail: 'NMEA-0183 (GI/GN) & serial/USB bridge input'
    },
    {
      step: '02',
      title: 'Positioning Software',
      subtitle: '@jatayu/shared Engine',
      status: 'M1 Simulator + Models',
      badgeClass: 'badge-implemented',
      detail: 'Constellation-agnostic validation & observation output'
    },
    {
      step: '03',
      title: 'JATAYU API',
      subtitle: 'Cloudflare Workers + Hono',
      status: 'M1 Live Foundation',
      badgeClass: 'badge-implemented',
      detail: '/api/health, /api/v1/status, placeholders for v1'
    },
    {
      step: '04',
      title: 'Applications',
      subtitle: 'React + Leaflet + OSM',
      status: 'M1 Live Foundation',
      badgeClass: 'badge-implemented',
      detail: 'Web maps, telemetry tools & future mobile apps'
    }
  ];

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <div>
          <h3 style={{ margin: 0 }}>End-to-End JATAYU System Architecture</h3>
          <p style={{ marginTop: '0.25rem' }}>
            NavIC receiver → Positioning software → JATAYU API → Applications
          </p>
        </div>
        <span className="badge badge-sim">M1: Software &amp; Simulation Ready</span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.9rem'
        }}
      >
        {stages.map((stage, idx) => (
          <div
            key={stage.step}
            style={{
              background: '#090F1D',
              border: '1px solid rgba(148, 163, 184, 0.18)',
              borderRadius: '12px',
              padding: '1rem',
              position: 'relative'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-cyan)' }}>
                STAGE {stage.step}
              </span>
              <span className={`badge ${stage.badgeClass}`}>{stage.status}</span>
            </div>
            <h4 style={{ margin: '0 0 0.25rem', fontSize: '1rem' }}>{stage.title}</h4>
            <div style={{ fontSize: '0.82rem', color: 'var(--accent-saffron)', marginBottom: '0.45rem' }}>
              {stage.subtitle}
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>{stage.detail}</p>
            {idx < stages.length - 1 && (
              <div
                aria-hidden="true"
                style={{
                  marginTop: '0.65rem',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                outputs to Stage 0{idx + 2} →
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
