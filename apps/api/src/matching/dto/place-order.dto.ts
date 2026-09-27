import { OrderSide, OrderType, TimeInForce } from '@prisma/client';
import { IsEnum, IsNumberString, IsOptional, IsUUID, ValidateIf } from 'class-validator';

export class PlaceOrderDto {
  @IsUUID()
  instrumentId!: string;

  @IsEnum(OrderSide)
  side!: OrderSide;

  @IsEnum(OrderType)
  type!: OrderType;

  @IsEnum(TimeInForce)
  timeInForce!: TimeInForce;

  @IsNumberString()
  quantity!: string;

  @ValidateIf((dto: PlaceOrderDto) => dto.type === OrderType.LIMIT)
  @IsNumberString()
  @IsOptional()
  limitPrice?: string;
}
