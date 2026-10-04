import { markGeometry } from '../mark';

export function Mark({ size }: { size: number }) {
  const m = markGeometry();
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d={m.d} fill="none" stroke="var(--brand)" strokeWidth={m.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={m.cx} cy={m.cy} r={m.r} fill="var(--text)" stroke="var(--brand)" strokeWidth={m.ring} />
    </svg>
  );
}
