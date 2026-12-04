import { OFFICIAL_NAVIC_CIVIL_SIGNALS } from '@jatayu/shared';

export function NavicPage() {
  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">ISRO Satellite Navigation Reference</span>
        <h1>NavIC Integration Policy &amp; Signal Model</h1>
        <p>
          Grounded in ISRO&apos;s official Signal-in-Space Interface Control Documents (SIS ICDs) at{' '}
          <a
            href="https://www.isro.gov.in/ISRO_EN/SatelliteNavigationServices.html"
            target="_blank"
            rel="noreferrer"
          >
            isro.gov.in Satellite Navigation Services
          </a>
          . NavIC broadcasts one-way RF signals—not a conventional HTTP REST API—and JATAYU
          prioritizes NavIC without relying on US GPS.
        </p>
      </div>

      <div className="notice-banner">
        <strong>Real NavIC Hardware Reception: Not Yet Verified</strong>
        <span>
          JATAYU currently provides a modular <code>NavicReceiverAdapter</code> abstraction layer
          and a clearly labelled <code>SimulatedNavicReceiver</code> for software testing. Real
          NavIC reception will not be claimed until verified with a compatible physical receiver.
        </span>
      </div>

      <div className="grid-2">
        <article className="card">
          <h3>Official ISRO Civil Signal Specifications (SPS)</h3>
          <div className="table-wrap" style={{ marginTop: '0.75rem' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Band</th>
                  <th>Center Freq</th>
                  <th>Modulation</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {OFFICIAL_NAVIC_CIVIL_SIGNALS.map((sig) => (
                  <tr key={sig.band}>
                    <td>{sig.band}</td>
                    <td>{sig.centerFrequencyMHz} MHz</td>
                    <td>
                      <code>{sig.modulation}</code>
                    </td>
                    <td>{sig.icdReference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="card">
          <h3>Receiver Protocols &amp; Modularity</h3>
          <ul className="clean-list">
            <li>
              <strong>NMEA 0183:</strong> Checksum-verified parser for Indian talker ID{' '}
              <code>GI</code> (<code>$GIGGA</code>, <code>$GIRMC</code>, <code>$GIGSA</code>,{' '}
              <code>$GIGSV</code>) and multi-constellation <code>GN</code>.
            </li>
            <li>
              <strong>RINEX 3.04 &amp; 4.00:</strong> Constellation identifier <code>I</code> (SV
              IDs <code>I01</code>–<code>Ixx</code>) for broadcast ephemeris and observation logs.
            </li>
            <li>
              <strong>Decoupled Architecture:</strong> Positioning adapters live strictly in{' '}
              <code>@jatayu/shared</code>, independent from Leaflet mapping, routing, and web UI.
            </li>
            <li>
              <strong>Separate Hardware Spec:</strong> Physical L5+S / L1+L5 receiver and antenna
              requirements are documented in <code>docs/HARDWARE_REQUIREMENTS.md</code> (zero
              hardware purchased during initial development).
            </li>
          </ul>
        </article>
      </div>
    </div>
  );
}
