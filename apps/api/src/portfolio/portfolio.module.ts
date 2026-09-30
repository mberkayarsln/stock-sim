import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { PortfolioController } from './portfolio.controller';
import { PortfolioService } from './portfolio.service';
import { PositionService } from './position/position.service';
import { AccountCashService } from './account/account-cash.service';

@Module({
  imports: [MarketDataModule],
  controllers: [PortfolioController],
  providers: [PortfolioService, PositionService, AccountCashService],
  exports: [PositionService, AccountCashService, PortfolioService],
})
export class PortfolioModule {}
