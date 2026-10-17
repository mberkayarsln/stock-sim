import { PrismaClient } from '@prisma/client';

async function main(): Promise<void> {
  const [email, daysArg] = process.argv.slice(2);
  if (!email || daysArg === undefined) {
    console.error('Usage: npm run pro:set -- <email> <days>  (0 removes Pro)');
    process.exitCode = 1;
    return;
  }
  const days = Number(daysArg);
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) throw new Error(`No user with email ${email}`);
    if (days <= 0) {
      await prisma.subscription.deleteMany({ where: { userId: user.id } });
      console.log(JSON.stringify({ email, pro: false }));
      return;
    }
    const expiresAt = new Date(Date.now() + days * 86_400_000);
    await prisma.subscription.upsert({
      where: { userId: user.id },
      update: { expiresAt, isTrial: false, willRenew: true, productId: 'manual' },
      create: { userId: user.id, expiresAt, productId: 'manual' },
    });
    console.log(JSON.stringify({ email, pro: true, expiresAt: expiresAt.toISOString() }));
  } finally {
    await prisma.$disconnect();
  }
}

void main();
