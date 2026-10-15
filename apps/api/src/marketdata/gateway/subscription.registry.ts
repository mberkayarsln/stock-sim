import { Injectable } from '@nestjs/common';

@Injectable()
export class SubscriptionRegistry {
  private readonly counts = new Map<string, number>();

  acquire(symbol: string): boolean {
    const key = symbol.toUpperCase();
    const next = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, next);
    return next === 1;
  }

  release(symbol: string): boolean {
    const key = symbol.toUpperCase();
    const current = this.counts.get(key);
    if (!current) {
      return false;
    }
    if (current <= 1) {
      this.counts.delete(key);
      return true;
    }
    this.counts.set(key, current - 1);
    return false;
  }

  symbols(): string[] {
    return [...this.counts.keys()];
  }
}
