export function NavicPage() {
  return (
    <div className="page-section card-stack">
      <div className="section-header">
        <span className="eyebrow">Indian Satellite Navigation</span>
        <h1>NavIC Integration Model</h1>
        <p>
          Navigation with Indian Constellation (NavIC / IRNSS) and GAGAN provide regional
          positioning and augmentation centered over India and a 1,500 km surrounding zone.
        </p>
      </div>

      <div className="notice-banner">
        <strong>Current Hardware Integration Status: Not Yet Implemented (Scheduled for M2)</strong>
        <span>
          JATAYU M1 defines the receiver input schemas and software simulator. No real NavIC receiver
          hardware is connected in Milestone 1, and JATAYU makes no claim to operate satellites or
          access restricted signals.
        </span>
      </div>

      <div className="grid-2">
        <article className="card">
          <h3>Supported Civil Signal Metadata</h3>
          <div className="table-wrap" style={{ marginTop: '0.75rem' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Band</th>
                  <th>Center Freq</th>
                  <th>Use in JATAYU</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>NavIC L5</td>
                  <td>1176.45 MHz</td>
                  <td>Primary civil positioning input (SPS)</td>
                </tr>
                <tr>
                  <td>NavIC S-Band</td>
                  <td>2492.028 MHz</td>
                  <td>Dual-frequency ionospheric correction</td>
                </tr>
                <tr>
                  <td>NavIC L1</td>
                  <td>1575.42 MHz</td>
                  <td>Modern smartphone &amp; wearable receiver compatibility</td>
                </tr>
                <tr>
                  <td>GAGAN SBAS</td>
                  <td>1575.42 MHz</td>
                  <td>Regional integrity &amp; augmentation metadata</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>

        <article className="card">
          <h3>M2 Receiver Integration Requirements</h3>
          <ul className="clean-list">
            <li>Compatible NavIC L5/S or L1/L5 GNSS module (USB-UART / Serial / TCP).</li>
            <li>Standard NMEA-0183 sentence stream (<code>$GIGGA</code>, <code>$GIRMC</code>, <code>$GIGSA</code>, <code>$GIGSV</code>, <code>$GNGGA</code>).</li>
            <li>Strict provenance tracking marking hardware vs. simulated observations.</li>
            <li>Civil Standard Positioning Service (SPS) only — zero restricted signal decoders.</li>
          </ul>
        </article>
      </div>
    </div>
  );
}
