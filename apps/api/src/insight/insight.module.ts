import { Module } from '@nestjs/common';
import { MarketDataModule } from '../marketdata/marketdata.module';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { EducationModule } from '../education/education.module';
import { InsightController } from './insight.controller';
import { InsightService } from './insight.service';
import { RuleBasedInsightGenerator } from './generator/rule-based.generator';
import { INSIGHT_GENERATOR } from './generator/insight-generator.interface';

@Module({
  imports: [MarketDataModule, PortfolioModule, EducationModule],
  controllers: [InsightController],
  providers: [
    InsightService,
    RuleBasedInsightGenerator,
    { provide: INSIGHT_GENERATOR, useExisting: RuleBasedInsightGenerator },
  ],
})
export class InsightModule {}
