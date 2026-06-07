const PATHS: Record<string, string> = {
  dashboard: 'M4 13h7V4H4v9zm9 7h7V4h-7v16zM4 20h7v-5H4v5z',
  upload: 'M12 16V5m0 0L7 10m5-5l5 5M5 19h14',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  reports: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  camera: 'M4 8h3l1.5-2h7L17 8h3v11H4V8zm8 3a3 3 0 100 6 3 3 0 000-6z',
  image: 'M4 5h16v14H4V5zm0 11l4.5-4.5 3 3L16 10l4 4M9 9a1.2 1.2 0 11-2.4 0 1.2 1.2 0 012.4 0z',
  pdf: 'M7 3h7l5 5v13H7V3zm7 0v5h5M9.5 17v-4h1.2a1 1 0 010 2H9.5m4-2v4m0-4h1.5m-1.5 2h1.2m2.3-2v4',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 11m-7 0a7 7 0 1014 0 7 7 0 10-14 0M20 20l-4-4',
  chevdown: 'M6 9l6 6 6-6',
  chevright: 'M9 6l6 6-6 6',
  chevleft: 'M15 6l-6 6 6 6',
  arrowup: 'M12 19V5m0 0l-6 6m6-6l6 6',
  arrowdown: 'M12 5v14m0 0l6-6m-6 6l-6-6',
  check: 'M5 12l4.5 4.5L19 7',
  x: 'M6 6l12 12M18 6L6 18',
  filter: 'M3 5h18l-7 8v6l-4-2v-4L3 5z',
  calendar: 'M4 6h16v15H4V6zm0 5h16M8 3v4M16 3v4',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0',
  doc: 'M7 3h7l5 5v13H7V3zm7 0v5h5',
  bell: 'M6 9a6 6 0 0112 0c0 5 2 6 2 6H4s2-1 2-6M10 21h4',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z',
  bolt: 'M13 3L5 13h6l-1 8 8-10h-6l1-8z',
  download: 'M12 4v10m0 0l-4-4m4 4l4-4M5 20h14',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zm10 3a3 3 0 100-6 3 3 0 000 6z',
  trash: 'M5 7h14M9 7V4h6v3M6 7l1 14h10l1-14',
  scale: 'M12 4v16M7 8h10M7 8l-3 6h6l-3-6zm10 0l-3 6h6l-3-6zM6 20h12',
  wallet: 'M3 7h15a2 2 0 012 2v8a2 2 0 01-2 2H4a1 1 0 01-1-1V7zm0 0l13-3v3m1 6h.01',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zm3 5h6M9 12h6',
  trendup: 'M3 17l6-6 4 4 8-8m0 0h-5m5 0v5',
  info: 'M12 12v5m0-8h.01M12 21a9 9 0 100-18 9 9 0 000 18z',
};

interface IconProps {
  name: string;
  size?: number;
  stroke?: number;
  style?: React.CSSProperties;
  className?: string;
}

export function Icon({ name, size = 20, stroke = 1.6, style, className }: IconProps) {
  const d = PATHS[name] || PATHS.doc;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      className={className}
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

interface LogoProps {
  size?: number;
  stroke?: number;
  style?: React.CSSProperties;
  className?: string;
}

export function Logo({ size = 26, stroke = 4.4, style, className }: LogoProps) {
  return (
    <svg
      width={size * 1.33}
      height={size}
      viewBox="0 0 120 90"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      className={className}
      aria-hidden="true"
    >
      <path d="M12 78 L36 16 L60 78 Z" />
      <path d="M104 26 A30 30 0 1 0 104 62" />
    </svg>
  );
}
