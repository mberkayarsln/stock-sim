import { micForExchange } from '../catalog/exchange-mic.map';

export class SymbolId {
  readonly exchange: string;
  readonly symbol: string;
  readonly mic: string;

  private constructor(exchange: string, symbol: string, mic: string) {
    this.exchange = exchange;
    this.symbol = symbol;
    this.mic = mic;
  }

  static of(exchange: string, symbol: string, mic?: string): SymbolId {
    const normalizedExchange = exchange.trim().toUpperCase();
    const normalizedSymbol = symbol.trim().toUpperCase();
    if (!normalizedExchange || !normalizedSymbol) {
      throw new Error('SymbolId requires non-empty exchange and symbol');
    }
    return new SymbolId(
      normalizedExchange,
      normalizedSymbol,
      (mic ?? micForExchange(normalizedExchange)).toUpperCase(),
    );
  }

  key(): string {
    return `${this.mic}:${this.symbol}`;
  }

  equals(other: SymbolId): boolean {
    return this.mic === other.mic && this.symbol === other.symbol;
  }

  toString(): string {
    return this.key();
  }
}
