import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { SupabaseAuthGuard } from '../user/auth/supabase-auth.guard';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../user/auth/authenticated-user';
import { OrderService } from './order.service';
import { PlaceOrderDto } from './dto/place-order.dto';
import { OrderView, toOrderView } from './order-view';

@Controller('orders')
@UseGuards(SupabaseAuthGuard)
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Post()
  async place(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PlaceOrderDto,
  ): Promise<OrderView> {
    const order = await this.orders.place({
      userId: user.userId,
      instrumentId: dto.instrumentId,
      side: dto.side,
      type: dto.type,
      timeInForce: dto.timeInForce,
      quantity: dto.quantity,
      limitPrice: dto.limitPrice ?? null,
    });
    return toOrderView(order);
  }

  @Delete(':id')
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<OrderView> {
    const order = await this.orders.cancel(user.userId, id);
    return toOrderView(order);
  }

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: string,
  ): Promise<OrderView[]> {
    let filter: OrderStatus | undefined;
    if (status) {
      if (!(status in OrderStatus)) {
        throw new BadRequestException('Invalid status filter');
      }
      filter = status as OrderStatus;
    }
    const orders = await this.orders.listOrders(user.userId, filter);
    return orders.map((o) => toOrderView(o, o.instrument));
  }
}
