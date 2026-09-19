import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { InstrumentModule } from '../instrument/instrument.module';
import { UserModule } from '../user/user.module';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { MatchingEngine } from './matching-engine';
import { FillExecutor } from './fill-executor';
import { OrderService } from './order.service';
import { SubscriptionManager } from './subscription-manager';
import { MatchingOrchestrator } from './matching.orchestrator';
import { DayOrderCanceller } from './day-order-canceller';
import { OrderController } from './order.controller';

@Module({
  imports: [MarketDataModule, InstrumentModule, UserModule, PortfolioModule],
  controllers: [OrderController],
  providers: [
    MatchingEngine,
    FillExecutor,
    OrderService,
    SubscriptionManager,
    MatchingOrchestrator,
    DayOrderCanceller,
  ],
  exports: [OrderService],
})
export class MatchingModule {}
