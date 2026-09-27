import { Controller, Get, NotFoundException, Param, Query, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { MarketQuoteService } from './market-quote.service';
import { MarketCandlesService } from './market-candles.service';
import { CandlesQueryDto } from './dto/candles-query.dto';

interface QuoteView {
  symbol: string;
  price: string;
  at: string;
}

interface CandleView {
  t: string;
  o: string;
  h: string;
  l: string;
  c: string;
  v: string;
}

@Controller('market')
@UseGuards(SupabaseAuthGuard)
export class MarketController {
  constructor(
    private readonly quotes: MarketQuoteService,
    private readonly candles: MarketCandlesService,
  ) {}

  @Get('quotes')
  async getQuotes(@Query('symbols') symbols?: string): Promise<QuoteView[]> {
    const list = (symbols ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) {
      return [];
    }
    const quotes = await this.quotes.getQuotes(list);
    return quotes.map((q) => ({ symbol: q.symbol, price: q.price.toString(), at: q.at.toISOString() }));
  }

  @Get('quotes/:symbol')
  async getQuote(@Param('symbol') symbol: string): Promise<QuoteView> {
    const quote = await this.quotes.getQuote(symbol);
    if (!quote) {
      throw new NotFoundException(`No quote for ${symbol}`);
    }
    return { symbol: quote.symbol, price: quote.price.toString(), at: quote.at.toISOString() };
  }

  @Get('candles/:symbol')
  async getCandles(
    @Param('symbol') symbol: string,
    @Query() query: CandlesQueryDto,
  ): Promise<CandleView[]> {
    const candles = await this.candles.getCandles(symbol, query.timeframe);
    return candles.map((candle) => ({
      t: candle.t.toISOString(),
      o: candle.o.toString(),
      h: candle.h.toString(),
      l: candle.l.toString(),
      c: candle.c.toString(),
      v: candle.v.toString(),
    }));
  }
}
