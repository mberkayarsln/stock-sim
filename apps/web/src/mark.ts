export const MARK_PATH = 'M348 740H548A114 114 0 0 0 548 512H476A114 114 0 0 1 476 284H590';
export const MARK_ARROW = 'M580 196L718 284L580 372Z';

export function appIconSvg(radius: number): string {
  const rx = (radius / 100) * 1024;
  return `<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg"><rect width="1024" height="1024" rx="${rx}" fill="#0D1017"/><g transform="translate(0 23)"><path d="${MARK_PATH}" fill="none" stroke="#00C4A7" stroke-width="112" stroke-linecap="round"/><path d="${MARK_ARROW}" fill="#00C4A7" stroke="#00C4A7" stroke-width="28" stroke-linejoin="round"/></g></svg>`;
}
