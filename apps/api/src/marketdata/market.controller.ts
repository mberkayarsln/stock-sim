import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { MarketQuoteService } from './market-quote.service';

interface QuoteView {
  symbol: string;
  price: string;
  at: string;
}

@Controller('market')
@UseGuards(SupabaseAuthGuard)
export class MarketController {
  constructor(private readonly quotes: MarketQuoteService) {}

  @Get('quotes/:symbol')
  async getQuote(@Param('symbol') symbol: string): Promise<QuoteView> {
    const quote = await this.quotes.getQuote(symbol);
    if (!quote) {
      throw new NotFoundException(`No quote for ${symbol}`);
    }
    return { symbol: quote.symbol, price: quote.price.toString(), at: quote.at.toISOString() };
  }
}
