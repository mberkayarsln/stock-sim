import { BadRequestException, Controller, Get, NotFoundException, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { OptionType } from '@prisma/client';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { SEARCH_LIMIT } from '../common/throttle/rate-limits';
import { AppConfig } from '../config/app-config';
import { etDate } from '../common/time/et-date';
import { OptionMarketService } from '../marketdata/options/option-market.service';
import { parseOcc } from '../marketdata/options/occ-symbol';
import { InstrumentService } from '../instrument/instrument.service';
import { InstrumentView } from '../instrument/instrument.view';
import { OptionChainQueryDto } from './dto/option-chain-query.dto';
import { OptionChainView, OptionDetailView, toChainView, toDetailView } from './option.views';

const UNDERLYING_PATTERN = /^[A-Z][A-Z0-9.]{0,9}$/;

function underlyingOf(raw: string): string {
  const symbol = raw.trim().toUpperCase();
  if (!UNDERLYING_PATTERN.test(symbol)) throw new BadRequestException('Invalid underlying symbol');
  return symbol;
}

@Controller('options')
@UseGuards(SupabaseAuthGuard)
export class OptionsController {
  constructor(
    private readonly market: OptionMarketService,
    private readonly instruments: InstrumentService,
    private readonly config: AppConfig,
  ) {}

  @Get(':underlying/expirations')
  @Throttle(SEARCH_LIMIT)
  expirations(@Param('underlying') underlying: string): Promise<string[]> {
    return this.market.expirations(underlyingOf(underlying), etDate(new Date()));
  }

  @Get(':underlying/chain')
  @Throttle(SEARCH_LIMIT)
  async chain(@Param('underlying') underlying: string, @Query() query: OptionChainQueryDto): Promise<OptionChainView> {
    const chain = await this.market.chain(underlyingOf(underlying), query.expiration, query.type === 'call' ? OptionType.CALL : OptionType.PUT);
    return toChainView(chain, this.config.ALPACA_OPTIONS_FEED);
  }

  @Get('contracts/:symbol')
  @Throttle(SEARCH_LIMIT)
  async detail(@Param('symbol') symbol: string): Promise<OptionDetailView> {
    if (!parseOcc(symbol)) throw new BadRequestException('Invalid option symbol');
    const detail = await this.market.detail(symbol);
    if (!detail) throw new NotFoundException('Option contract not found');
    return toDetailView(detail, this.config.ALPACA_OPTIONS_FEED);
  }

  @Post('contracts/:symbol')
  async resolve(@Param('symbol') symbol: string): Promise<InstrumentView> {
    const parts = parseOcc(symbol);
    if (!parts) throw new BadRequestException('Invalid option symbol');
    if (parts.expiration < etDate(new Date())) throw new BadRequestException('Option has expired');
    const contract = await this.market.contract(symbol);
    if (!contract) throw new NotFoundException('Option contract not found');
    return this.instruments.ensureOption(contract);
  }
}
