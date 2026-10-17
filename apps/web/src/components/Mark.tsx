import { MARK_ARROW, MARK_PATH } from '../mark';

export function Mark({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 1024 1024" width={size} height={size} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="1024" height="1024" rx="230" fill="#0D1017" />
      <g transform="translate(0 23)">
        <path d={MARK_PATH} fill="none" stroke="#00C4A7" strokeWidth={112} strokeLinecap="round" />
        <path d={MARK_ARROW} fill="#00C4A7" stroke="#00C4A7" strokeWidth={28} strokeLinejoin="round" />
      </g>
    </svg>
  );
}
