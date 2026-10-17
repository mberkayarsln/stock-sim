import { Module } from '@nestjs/common';
import { InstrumentModule } from '../instrument/instrument.module';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { MarketCalendar } from './calendar/market-calendar';
import { FillExecutor } from './fill-executor';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { MarketStatusController } from './market-status.controller';
import { MatchingOrchestrator } from './matching.orchestrator';
import { PendingOrderBook } from './pending-order-book';
import { TradeCosts } from './trade-costs';
import { OptionPricer } from './option-pricer';
import { OptionOrderPoller } from './option-order-poller';
import { OptionExpiryService } from './option-expiry.service';
import { AccountResetService } from './account-reset.service';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [InstrumentModule, MarketDataModule, PortfolioModule, BillingModule],
  controllers: [OrderController, MarketStatusController],
  providers: [MarketCalendar, FillExecutor, OrderService, MatchingOrchestrator, PendingOrderBook, TradeCosts, OptionPricer, OptionOrderPoller, OptionExpiryService, AccountResetService],
  exports: [OrderService, FillExecutor, MarketCalendar],
})
export class MatchingModule {}
