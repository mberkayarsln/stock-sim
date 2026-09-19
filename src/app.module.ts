import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { LoggerModule } from 'nestjs-pino';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { InstrumentModule } from './instrument/instrument.module';
import { MarketDataModule } from './marketdata/marketdata.module';
import { UserModule } from './user/user.module';
import { MatchingModule } from './matching/matching.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { EducationModule } from './education/education.module';
import { WatchlistModule } from './watchlist/watchlist.module';

@Module({
  imports: [
    ConfigModule,
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot(),
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV === 'development'
            ? { target: 'pino-pretty' }
            : undefined,
      },
    }),
    PrismaModule,
    HealthModule,
    InstrumentModule,
    MarketDataModule,
    UserModule,
    MatchingModule,
    PortfolioModule,
    EducationModule,
    WatchlistModule,
  ],
})
export class AppModule {}
