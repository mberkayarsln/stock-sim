import { Module } from '@nestjs/common';
import { EntitlementService } from './entitlement.service';
import { RevenueCatClient } from './revenuecat.client';
import { SubscriptionSyncService } from './subscription-sync.service';
import { BillingController } from './billing.controller';

@Module({
  controllers: [BillingController],
  providers: [EntitlementService, RevenueCatClient, SubscriptionSyncService],
  exports: [EntitlementService],
})
export class BillingModule {}
