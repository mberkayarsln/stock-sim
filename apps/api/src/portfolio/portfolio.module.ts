import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { UserModule } from '../user/user.module';
import { POSITION_PORT } from './position/position.port';
import { PositionService } from './position/position.service';
import { PortfolioService } from './portfolio.service';
import { PortfolioController } from './portfolio.controller';

@Module({
  imports: [MarketDataModule, UserModule],
  controllers: [PortfolioController],
  providers: [
    { provide: POSITION_PORT, useClass: PositionService },
    PortfolioService,
  ],
  exports: [POSITION_PORT, PortfolioService],
})
export class PortfolioModule {}
