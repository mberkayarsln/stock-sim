import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller('config')
export class AppConfigController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  get(): { commissionRate: string; startingCash: string } {
    return {
      commissionRate: String(
        this.config.getOrThrow<number>('COMMISSION_RATE'),
      ),
      startingCash: String(this.config.getOrThrow<number>('STARTING_CASH')),
    };
  }
}
