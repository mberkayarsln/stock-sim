export class SymbolId {
  private constructor(
    private readonly _exchange: string,
    private readonly _symbol: string,
  ) {}

  static of(exchange: string, symbol: string): SymbolId {
    const ex = exchange.trim().toUpperCase();
    const sym = symbol.trim().toUpperCase();
    if (!ex) {
      throw new Error('SymbolId requires a non-empty exchange');
    }
    if (!sym) {
      throw new Error('SymbolId requires a non-empty symbol');
    }
    return new SymbolId(ex, sym);
  }

  get exchange(): string {
    return this._exchange;
  }

  get symbol(): string {
    return this._symbol;
  }

  get key(): string {
    return `${this._exchange}:${this._symbol}`;
  }

  equals(other: SymbolId): boolean {
    return (
      this._exchange === other._exchange && this._symbol === other._symbol
    );
  }

  toString(): string {
    return this.key;
  }
}
