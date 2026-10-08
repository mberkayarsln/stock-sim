import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { STRICT_LIMIT } from '../common/throttle/rate-limits';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { PriceAlertView } from './price-alert.view';

@Controller('alerts')
@UseGuards(SupabaseAuthGuard)
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query('instrumentId') instrumentId?: string): Promise<PriceAlertView[]> {
    return this.alerts.list(user.id!, instrumentId);
  }

  @Post()
  @Throttle(STRICT_LIMIT)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAlertDto): Promise<PriceAlertView> {
    return this.alerts.create(user.id!, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    await this.alerts.remove(user.id!, id);
  }
}
