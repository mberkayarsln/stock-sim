import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { InstrumentCatalogService } from '../src/instrument/catalog/instrument-catalog.service';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  try {
    const catalog = app.get(InstrumentCatalogService);
    const result = await catalog.sync();
    console.log(JSON.stringify(result));
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
