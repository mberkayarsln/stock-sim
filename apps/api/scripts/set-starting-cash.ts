import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const prisma = app.get(PrismaService);
    const config = app.get(ConfigService);
    const amount = new Prisma.Decimal(
      String(config.getOrThrow<number>('STARTING_CASH')),
    );
    const res = await prisma.wallet.updateMany({
      where: { currency: 'USD', balance: 0 },
      data: { balance: amount },
    });
    console.log(`Topped up ${res.count} zero-balance USD wallet(s) to ${amount}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
