const POINTS = [[14, 52], [36, 74], [52, 56], [63, 64], [84, 32]] as const;

export interface MarkGeometry {
  d: string;
  cx: number;
  cy: number;
  r: number;
  strokeWidth: number;
  ring: number;
}

export function markGeometry(scale = 1, ox = 0, oy = 0, strokeWidth = 11, ring = 5): MarkGeometry {
  const d = POINTS.map(([x, y], i) => `${i ? 'L' : 'M'}${(ox + x * scale).toFixed(2)} ${(oy + y * scale).toFixed(2)}`).join(' ');
  return {
    d,
    cx: ox + 84 * scale,
    cy: oy + 32 * scale,
    r: (ring ? 9 : 10) * scale,
    strokeWidth: strokeWidth * scale,
    ring: ring * scale,
  };
}

export function appIconSvg(radius: number, small = false): string {
  const m = small ? markGeometry(0.72, 13, 10, 18, 0) : markGeometry(0.62, 19, 18);
  const dot = m.ring
    ? `<circle cx="${m.cx}" cy="${m.cy}" r="${m.r}" fill="#FFFFFF" stroke="#00C4A7" stroke-width="${m.ring}"/>`
    : `<circle cx="${m.cx}" cy="${m.cy}" r="${m.r}" fill="#FFFFFF"/>`;
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" rx="${radius}" fill="#0D1421"/><path d="${m.d}" fill="none" stroke="#00C4A7" stroke-width="${m.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>${dot}</svg>`;
}
