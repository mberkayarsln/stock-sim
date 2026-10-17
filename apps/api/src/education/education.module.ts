import { Module } from '@nestjs/common';
import { EducationService } from './education.service';
import { EducationController } from './education.controller';
import { TipsService } from './tips.service';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [BillingModule],
  controllers: [EducationController],
  providers: [EducationService, TipsService],
  exports: [EducationService],
})
export class EducationModule {}
