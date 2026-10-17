import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { STRICT_LIMIT } from '../common/throttle/rate-limits';
import { SupabaseAuthGuard } from '../common/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../common/auth/authenticated-user';
import { OrderService } from './order.service';
import { AccountResetService } from './account-reset.service';
import { PlaceOrderDto } from './dto/place-order.dto';
import { OrderView } from './order-view';

@Controller('orders')
@UseGuards(SupabaseAuthGuard)
export class OrderController {
  constructor(
    private readonly orders: OrderService,
    private readonly resets: AccountResetService,
  ) {}

  @Post('reset')
  @HttpCode(204)
  @Throttle(STRICT_LIMIT)
  reset(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.resets.reset(user.id!);
  }

  @Post()
  @Throttle(STRICT_LIMIT)
  place(@CurrentUser() user: AuthenticatedUser, @Body() dto: PlaceOrderDto): Promise<OrderView> {
    return this.orders.place(user.id!, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<OrderView[]> {
    return this.orders.list(user.id!);
  }

  @Delete(':id')
  @Throttle(STRICT_LIMIT)
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<OrderView> {
    return this.orders.cancel(user.id!, id);
  }
}
