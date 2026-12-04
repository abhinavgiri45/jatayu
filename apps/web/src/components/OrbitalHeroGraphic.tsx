/**
 * Original SVG illustration showing India's orbital arc geometry and
 * JATAYU's sovereign positioning software pipeline.
 */
export function OrbitalHeroGraphic() {
  return (
    <div className="card" style={{ padding: '1.1rem', position: 'relative', overflow: 'hidden' }}>
      <svg
        viewBox="0 0 460 340"
        width="100%"
        role="img"
        aria-label="Original JATAYU orbital coverage and receiver data flow schematic"
      >
        <defs>
          <radialGradient id="jatayuOrbitGlow" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#070B14" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="460" height="340" rx="12" fill="#080D18" />
        <rect width="460" height="340" rx="12" fill="url(#jatayuOrbitGlow)" />

        {/* Coordinate grid lines */}
        <g stroke="#94A3B8" strokeOpacity="0.12" strokeWidth="1">
          <line x1="0" y1="85" x2="460" y2="85" />
          <line x1="0" y1="170" x2="460" y2="170" />
          <line x1="0" y1="255" x2="460" y2="255" />
          <line x1="115" y1="0" x2="115" y2="340" />
          <line x1="230" y1="0" x2="230" y2="340" />
          <line x1="345" y1="0" x2="345" y2="340" />
        </g>

        {/* Orbital ellipses */}
        <ellipse
          cx="230"
          cy="185"
          rx="178"
          ry="112"
          fill="none"
          stroke="#22D3EE"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="6 5"
        />
        <ellipse
          cx="230"
          cy="185"
          rx="125"
          ry="74"
          fill="none"
          stroke="#FF8A1D"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Stylized peninsular outline (abstract geometric) */}
        <path
          d="M210 132 L245 130 L264 152 L254 178 L244 218 L230 248 L216 216 L205 182 L196 154 Z"
          fill="#10B981"
          fillOpacity="0.18"
          stroke="#10B981"
          strokeWidth="2"
        />

        {/* Downlink vectors */}
        <g stroke="#FF8A1D" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="3 3">
          <line x1="108" y1="92" x2="230" y2="188" />
          <line x1="230" y1="68" x2="230" y2="188" />
          <line x1="354" y1="98" x2="230" y2="188" />
        </g>

        {/* Orbital nodes */}
        <g>
          <circle cx="108" cy="92" r="7" fill="#0D1424" stroke="#22D3EE" strokeWidth="2.5" />
          <circle cx="230" cy="68" r="7" fill="#0D1424" stroke="#FF8A1D" strokeWidth="2.5" />
          <circle cx="354" cy="98" r="7" fill="#0D1424" stroke="#22D3EE" strokeWidth="2.5" />
        </g>

        {/* Receiver target pulse */}
        <circle cx="230" cy="188" r="14" fill="#FF8A1D" fillOpacity="0.2" />
        <circle cx="230" cy="188" r="5" fill="#FF8A1D" />

        {/* Labels */}
        <g fontFamily="Consolas, monospace" fontSize="11" fill="#B7C3D7">
          <text x="64" y="76">L5 / S / L1 CIVIL</text>
          <text x="198" y="52" fill="#FFB266">NAVIC ARC</text>
          <text x="316" y="82">REGIONAL FOOTPRINT</text>
          <text x="16" y="320" fill="#8494AD">
            M1 STATUS: SOFTWARE ENGINE + SIMULATOR ACTIVE (HARDWARE BRIDGE IN M2)
          </text>
        </g>
      </svg>
    </div>
  );
}
