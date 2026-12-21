export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="HELO logo"
      className="logo-mark"
    >
      <rect width="64" height="64" rx="14" fill="#0d1017" />
      <path
        d="M20 16v32M44 16v32M20 32h24"
        stroke="#f5b544"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}
