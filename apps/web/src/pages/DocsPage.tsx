export function DocsPage() {
  const docs = [
    {
      file: 'docs/ARCHITECTURE.md',
      title: 'System Architecture',
      summary:
        'Explains the workspace layout (apps/web, services/api, packages/shared), strict CORS boundaries, and decoupling between map rendering and positioning providers.'
    },
    {
      file: 'docs/POSITIONING.md',
      title: 'Positioning & NavIC Integration Specification',
      summary:
        'Documents Coordinate, AccuracyEstimate, GnssReceiverInput, NavicReceiverInput, and civil L5/S/L1 signal requirements.'
    },
    {
      file: 'docs/NAVIC_INTEGRATION_POLICY.md',
      title: 'Official NavIC Integration Policy',
      summary:
        'Details ISRO L5/S/L1 SIS ICDs (BPSK(1), SBOC(6,1,1/11)), NMEA 0183 GI/GN, RINEX 3.04/4.00 (I), and modular NavicReceiverAdapter design.'
    },
    {
      file: 'docs/HARDWARE_REQUIREMENTS.md',
      title: 'Receiver Hardware Requirements',
      summary:
        'Separate specification of compatible L5+S / L1+L5 receivers, antennas, and serial/RINEX verification rules without purchasing hardware in M1.'
    },
    {
      file: 'docs/ROADMAP.md',
      title: 'Milestone Roadmap (M1–M4)',
      summary:
        'Tracks deliverables across M1 Foundation, M2 NavIC Receiver Bridge, M3 Routing & D1 Telemetry, and M4 Indigenous Receiver R&D.'
    },
    {
      file: 'CONTRIBUTING.md',
      title: 'Contributor Guide',
      summary:
        'Local setup, TypeScript & test checks, branch workflow, and strict verification rules for submitting pull requests.'
    },
    {
      file: 'docs/SECURITY.md',
      title: 'Security Policy',
      summary:
        'Vulnerability reporting process, secret-hygiene rules, CORS hardening, and strict prohibition of restricted-signal tampering.'
    },
    {
      file: 'NOTICE',
      title: 'Third-Party & ODbL Attribution Notice',
      summary:
        'Lists React, Vite, Leaflet, Hono, Wrangler, TypeScript, and OpenStreetMap ODbL 1.0 attribution requirements.'
    }
  ];

  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Technical Reference</span>
        <h1>Documentation Index</h1>
        <p>
          All architectural specifications, licensing notices, and Milestone 1 verification evidence
          are maintained directly inside the repository under <code>docs/</code>.
        </p>
      </div>

      <div className="grid-2">
        {docs.map((doc) => (
          <article key={doc.file} className="card">
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-cyan)' }}>
              {doc.file}
            </span>
            <h3 style={{ marginTop: '0.35rem' }}>{doc.title}</h3>
            <p>{doc.summary}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
