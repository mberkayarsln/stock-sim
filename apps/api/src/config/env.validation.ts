import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_JWKS_URI: z.string().url(),
  SUPABASE_JWT_ISSUER: z.string().url(),
  SUPABASE_JWT_AUD: z.string().default('authenticated'),
  ALPACA_KEY_ID: z.string().optional(),
  ALPACA_SECRET_KEY: z.string().optional(),
  ALPACA_DATA_URL: z.string().url().default('https://data.alpaca.markets'),
  ALPACA_TRADING_URL: z.string().url().default('https://api.alpaca.markets'),
  ALPACA_FEED: z.enum(['sip', 'iex']).default('sip'),
  ALPACA_SIP_DELAY_MS: z.coerce.number().int().nonnegative().default(960000),
  ALPACA_POLL_MS: z.coerce.number().int().positive().default(300000),
  COMMISSION_RATE: z.coerce.number().positive().default(0.0004),
  STARTING_CASH: z.coerce.number().nonnegative().default(100000),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  return parsed.data;
}
