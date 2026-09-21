import { OrderSide, OrderType, TimeInForce } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsUUID,
  Matches,
  ValidateIf,
} from 'class-validator';

const DECIMAL = /^\d+(\.\d+)?$/;

export class PlaceOrderDto {
  @IsUUID()
  instrumentId!: string;

  @IsEnum(OrderSide)
  side!: OrderSide;

  @IsEnum(OrderType)
  type!: OrderType;

  @IsEnum(TimeInForce)
  timeInForce!: TimeInForce;

  @Matches(DECIMAL, { message: 'quantity must be a positive decimal string' })
  quantity!: string;

  @ValidateIf((dto: PlaceOrderDto) => dto.type === OrderType.LIMIT)
  @IsOptional()
  @Matches(DECIMAL, { message: 'limitPrice must be a positive decimal string' })
  limitPrice?: string;
}
