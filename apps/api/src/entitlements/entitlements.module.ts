import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module';
import { MatchingModule } from '../matching/matching.module';
import { InsightModule } from '../insight/insight.module';
import { AlertsModule } from '../alerts/alerts.module';
import { EntitlementsController } from './entitlements.controller';

@Module({
  imports: [BillingModule, MatchingModule, InsightModule, AlertsModule],
  controllers: [EntitlementsController],
})
export class EntitlementsModule {}
