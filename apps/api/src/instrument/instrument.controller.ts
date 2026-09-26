import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SupabaseAuthGuard } from '../user/auth/supabase-auth.guard';
import {
  MARKET_DATA_PROVIDER,
  MarketDataProvider,
} from '../marketdata/provider/market-data-provider.interface';
import { MarketQuoteService } from '../marketdata/quote/market-quote.service';
import { InstrumentService } from './instrument.service';
import {
  InstrumentView,
  QuotedInstrumentView,
  quoteFields,
} from './instrument-view';
import { SearchInstrumentsDto } from './dto/search-instruments.dto';
import { CandlesQueryDto } from './dto/candles-query.dto';

interface CandleView {
  t: string;
  o: string;
  h: string;
  l: string;
  c: string;
  v: string;
}

const DEFAULT_LOOKBACK_MS = 30 * 24 * 60 * 60 * 1000;

@Controller('instruments')
@UseGuards(SupabaseAuthGuard)
export class InstrumentController {
  constructor(
    private readonly instruments: InstrumentService,
    private readonly marketQuote: MarketQuoteService,
    @Inject(MARKET_DATA_PROVIDER)
    private readonly provider: MarketDataProvider,
  ) {}

  @Get()
  search(@Query() query: SearchInstrumentsDto): Promise<InstrumentView[]> {
    return this.instruments.search(query.search, query.limit);
  }

  @Get(':id')
  async detail(@Param('id') id: string): Promise<QuotedInstrumentView> {
    const instrument = await this.instruments.findById(id);
    if (!instrument) {
      throw new NotFoundException('Instrument not found');
    }
    const qc = await this.marketQuote.getQuoteChange(instrument.symbolId);
    return {
      id: instrument.id,
      exchange: instrument.symbolId.exchange,
      symbol: instrument.symbolId.symbol,
      name: instrument.name,
      type: instrument.type,
      currency: instrument.currency,
      ...quoteFields(qc),
    };
  }

  @Get(':id/candles')
  async candles(
    @Param('id') id: string,
    @Query() query: CandlesQueryDto,
  ): Promise<CandleView[]> {
    const instrument = await this.instruments.findById(id);
    if (!instrument) {
      throw new NotFoundException('Instrument not found');
    }
    const to = query.to ?? new Date();
    const from = query.from ?? new Date(to.getTime() - DEFAULT_LOOKBACK_MS);

    const candles = await this.provider.getCandles(
      instrument.symbolId,
      from,
      to,
      query.timeframe,
    );
    return candles.map((candle) => ({
      t: candle.at.toISOString(),
      o: candle.open.toString(),
      h: candle.high.toString(),
      l: candle.low.toString(),
      c: candle.close.toString(),
      v: candle.volume.toString(),
    }));
  }
}
