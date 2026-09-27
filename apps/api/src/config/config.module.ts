import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppConfig } from './app-config';
import { envSchema } from './env.schema';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (raw) => envSchema.parse(raw),
    }),
  ],
  providers: [
    {
      provide: AppConfig,
      useFactory: (): AppConfig => Object.assign(new AppConfig(), envSchema.parse(process.env)),
    },
  ],
  exports: [AppConfig],
})
export class AppConfigModule {}
