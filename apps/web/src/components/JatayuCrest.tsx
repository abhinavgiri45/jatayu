interface JatayuCrestProps {
  size?: number;
}

/**
 * Original JATAYU geometric emblem: stylized eagle-wing delta intersecting an
 * orbital trajectory arc. Designed specifically for JATAYU (no third-party logos).
 */
export function JatayuCrest({ size = 34 }: JatayuCrestProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#0D1424" stroke="#22D3EE" strokeOpacity="0.35" strokeWidth="2" />
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="#22D3EE"
        strokeOpacity="0.4"
        strokeWidth="1.75"
        strokeDasharray="4 4"
      />
      <path
        d="M14 39L32 13L50 39L38.5 34.5L32 49L25.5 34.5L14 39Z"
        fill="#FF8A1D"
      />
      <path d="M32 13L38.5 34.5L32 49V13Z" fill="#FFA94D" fillOpacity="0.45" />
      <circle cx="32" cy="24" r="3" fill="#F4F7FB" />
    </svg>
  );
}
