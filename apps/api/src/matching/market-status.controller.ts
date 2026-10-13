import { Controller, Get, UseGuards } from '@nestjs/common';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { MarketCalendar } from './calendar/market-calendar';

interface MarketStatusView {
  open: boolean;
  nextOpen: string;
}

@Controller('market')
@UseGuards(SupabaseAuthGuard)
export class MarketStatusController {
  constructor(private readonly calendar: MarketCalendar) {}

  @Get('status')
  status(): MarketStatusView {
    const now = new Date();
    return { open: this.calendar.isOpen(now), nextOpen: this.calendar.nextOpen(now).toISOString() };
  }
}
