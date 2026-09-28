export interface ZoneRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Measure = (cb: (rect: ZoneRect | null) => void) => void;

const zones = new Map<string, Measure>();

export function registerZone(id: string, measure: Measure): void {
  zones.set(id, measure);
}

export function unregisterZone(id: string): void {
  zones.delete(id);
}

export function hasZones(): boolean {
  return zones.size > 0;
}

export function measureZones(): Promise<ZoneRect[]> {
  const measures = [...zones.values()];
  return Promise.all(measures.map((m) => new Promise<ZoneRect | null>((resolve) => m(resolve)))).then(
    (rects) => rects.filter((r): r is ZoneRect => r !== null),
  );
}

export function isInside(rects: ZoneRect[], x: number, y: number): boolean {
  return rects.some((r) => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height);
}
