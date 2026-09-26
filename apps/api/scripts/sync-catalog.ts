import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { InstrumentCatalogSyncService } from '../src/instrument/catalog/instrument-catalog-sync.service';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });
  try {
    const sync = app.get(InstrumentCatalogSyncService);
    const written = await sync.sync();
    console.log(`\nCatalog sync done. New instruments written: ${written}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
