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
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  APPLE_TEAM_ID: z.string().optional(),
  APPLE_KEY_ID: z.string().optional(),
  APPLE_PRIVATE_KEY: z.string().optional(),
  APPLE_CLIENT_ID: z.string().default('com.stocksim.app'),

  ALPACA_KEY_ID: z.string().min(1),
  ALPACA_SECRET_KEY: z.string().min(1),
  ALPACA_DATA_URL: z.string().url(),
  ALPACA_TRADING_URL: z.string().url(),
  ALPACA_FEED: z.string().min(1).default('iex'),
  ALPACA_OPTIONS_FEED: z.enum(['indicative', 'opra']).default('indicative'),
  ALPACA_STREAM_URL: z.string().url().default('wss://stream.data.alpaca.markets/v2/iex'),
  ALPACA_STREAM_MAX_SYMBOLS: z.coerce.number().int().positive().default(30),
  ALPACA_OPTIONS_STREAM_URL: z.string().url().default('wss://stream.data.alpaca.markets/v1beta1'),
  OPTIONS_STREAM_ENABLED: z.enum(['true', 'false']).default('true').transform((value) => value === 'true'),

  COMMISSION_RATE: z.coerce.number().nonnegative().default(0.0004),
  OPTION_COMMISSION_PER_CONTRACT: z.coerce.number().nonnegative().default(0.65),
  OPTION_QUOTE_MAX_AGE_MS: z.coerce.number().int().positive().default(30 * 60_000),
  PRO_LIMITS_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  PRO_LIMITS_TEST_USERS: z
    .string()
    .default('')
    .transform((value) => value.split(',').map((email) => email.trim().toLowerCase()).filter(Boolean)),
  REVENUECAT_API_URL: z.string().url().default('https://api.revenuecat.com/v1'),
  REVENUECAT_SECRET_KEY: z.string().optional(),
  REVENUECAT_WEBHOOK_AUTH: z.string().optional(),
  REVENUECAT_ENTITLEMENT: z.string().min(1).default('pro'),
  STARTING_CASH: z.coerce.number().nonnegative().default(100000),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
});

export type Env = z.infer<typeof envSchema>;
