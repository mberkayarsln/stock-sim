import { SymbolId } from '../../instrument/domain/symbol-id';
import { Quote, QuoteListener, Unsubscribe } from './market-data-provider.interface';

interface PollEntry {
  symbolId: SymbolId;
  listeners: Set<QuoteListener>;
  timer: NodeJS.Timeout;
}

export type QuoteFetcher = (symbolId: SymbolId) => Promise<Quote>;
export type PollErrorHandler = (symbolId: SymbolId, error: unknown) => void;

export class QuotePoller {
  private readonly entries = new Map<string, PollEntry>();

  constructor(
    private readonly fetcher: QuoteFetcher,
    private readonly intervalMs: number,
    private readonly onError?: PollErrorHandler,
  ) {}

  subscribe(symbolId: SymbolId, listener: QuoteListener): Unsubscribe {
    const key = symbolId.key;
    let entry = this.entries.get(key);

    if (!entry) {
      entry = {
        symbolId,
        listeners: new Set(),
        timer: setInterval(() => void this.poll(key), this.intervalMs),
      };
      this.entries.set(key, entry);
    }

    entry.listeners.add(listener);
    void this.poll(key);

    return () => this.unsubscribe(key, listener);
  }

  stop(): void {
    for (const entry of this.entries.values()) {
      clearInterval(entry.timer);
    }
    this.entries.clear();
  }

  private unsubscribe(key: string, listener: QuoteListener): void {
    const entry = this.entries.get(key);
    if (!entry) {
      return;
    }
    entry.listeners.delete(listener);
    if (entry.listeners.size === 0) {
      clearInterval(entry.timer);
      this.entries.delete(key);
    }
  }

  private async poll(key: string): Promise<void> {
    const entry = this.entries.get(key);
    if (!entry) {
      return;
    }
    try {
      const quote = await this.fetcher(entry.symbolId);
      for (const listener of entry.listeners) {
        listener(quote);
      }
    } catch (error) {
      this.onError?.(entry.symbolId, error);
    }
  }
}
