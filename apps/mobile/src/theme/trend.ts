import { Direction } from '@/format/money';

export function trendColor(dir: Direction, colors: { up: string; down: string; muted: string }): string {
  return dir === 'up' ? colors.up : dir === 'down' ? colors.down : colors.muted;
}
