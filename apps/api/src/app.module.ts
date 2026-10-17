import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import { AppConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './common/auth/auth.module';
import { UserModule } from './user/user.module';
import { MarketDataModule } from './marketdata/marketdata.module';
import { InstrumentModule } from './instrument/instrument.module';
import { MatchingModule } from './matching/matching.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { WatchlistModule } from './watchlist/watchlist.module';
import { NotificationsModule } from './notifications/notifications.module';
import { EducationModule } from './education/education.module';
import { InsightModule } from './insight/insight.module';
import { AlertsModule } from './alerts/alerts.module';
import { BillingModule } from './billing/billing.module';
import { EntitlementsModule } from './entitlements/entitlements.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { OptionsModule } from './options/options.module';
import { DEFAULT_LIMIT } from './common/throttle/rate-limits';
import { UserThrottlerGuard } from './common/throttle/user-throttler.guard';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        transport: process.env.NODE_ENV === 'production' ? undefined : { target: 'pino-pretty' },
      },
    }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([DEFAULT_LIMIT]),
    AppConfigModule,
    PrismaModule,
    AuthModule,
    UserModule,
    InstrumentModule,
    MarketDataModule,
    PortfolioModule,
    MatchingModule,
    WatchlistModule,
    NotificationsModule,
    EducationModule,
    InsightModule,
    AlertsModule,
    BillingModule,
    EntitlementsModule,
    LeaderboardModule,
    OptionsModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: UserThrottlerGuard }],
})
export class AppModule {}
