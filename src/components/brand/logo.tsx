import { TRIZAZU_LOGO_PATH } from './logo-path';

export function Logo({
  height = 28,
  className,
}: {
  height?: number;
  className?: string;
}) {
  const width = Number(((height * 538) / 271).toFixed(1));

  return (
    <svg
      viewBox="0 0 538 271"
      width={width}
      height={height}
      fill="currentColor"
      fillRule="evenodd"
      role="img"
      aria-label="Trizazu"
      className={className}
      style={{ display: 'block', flex: 'none' }}
    >
      <path d={TRIZAZU_LOGO_PATH} />
    </svg>
  );
}
