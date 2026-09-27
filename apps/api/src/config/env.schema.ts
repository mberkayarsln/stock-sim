import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),

  SUPABASE_URL: z.string().url(),
  SUPABASE_JWKS_URI: z.string().url(),
  SUPABASE_JWT_ISSUER: z.string().min(1),
  SUPABASE_JWT_AUD: z.string().min(1),

  ALPACA_KEY_ID: z.string().min(1),
  ALPACA_SECRET_KEY: z.string().min(1),
  ALPACA_DATA_URL: z.string().url(),
  ALPACA_TRADING_URL: z.string().url(),
  ALPACA_FEED: z.string().min(1).default('sip'),
  ALPACA_POLL_MS: z.coerce.number().int().positive().default(60000),
  ALPACA_SIP_DELAY_MS: z.coerce.number().int().nonnegative().default(900000),

  COMMISSION_RATE: z.coerce.number().nonnegative().default(0.0004),
  STARTING_CASH: z.coerce.number().nonnegative().default(100000),
});

export type Env = z.infer<typeof envSchema>;
