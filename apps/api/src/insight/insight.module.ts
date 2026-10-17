import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { EducationModule } from '../education/education.module';
import { InsightController } from './insight.controller';
import { InsightService } from './insight.service';
import { RuleBasedInsightGenerator } from './generator/rule-based.generator';
import { INSIGHT_GENERATOR, InsightGenerator } from './generator/insight-generator.interface';
import { GeminiInsightGenerator } from './generator/gemini.generator';
import { AppConfig } from '../config/app-config';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [MarketDataModule, PortfolioModule, EducationModule, BillingModule],
  controllers: [InsightController],
  exports: [InsightService],
  providers: [
    InsightService,
    RuleBasedInsightGenerator,
    {
      provide: INSIGHT_GENERATOR,
      inject: [AppConfig, RuleBasedInsightGenerator],
      useFactory: (config: AppConfig, rules: RuleBasedInsightGenerator): InsightGenerator =>
        config.GEMINI_API_KEY ? new GeminiInsightGenerator(config.GEMINI_API_KEY, config.GEMINI_MODEL) : rules,
    },
  ],
})
export class InsightModule {}
