import type { Env } from './env.schema';

export class AppConfig implements Env {
  NODE_ENV!: Env['NODE_ENV'];
  PORT!: number;

  DATABASE_URL!: string;
  DIRECT_URL!: string;

  SUPABASE_URL!: string;
  SUPABASE_JWKS_URI!: string;
  SUPABASE_JWT_ISSUER!: string;
  SUPABASE_JWT_AUD!: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;

  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_PRIVATE_KEY?: string;
  APPLE_CLIENT_ID!: string;

  ALPACA_KEY_ID!: string;
  ALPACA_SECRET_KEY!: string;
  ALPACA_DATA_URL!: string;
  ALPACA_TRADING_URL!: string;
  ALPACA_FEED!: string;
  ALPACA_OPTIONS_FEED!: 'indicative' | 'opra';
  ALPACA_STREAM_URL!: string;
  ALPACA_STREAM_MAX_SYMBOLS!: number;
  ALPACA_OPTIONS_STREAM_URL!: string;
  OPTIONS_STREAM_ENABLED!: boolean;

  COMMISSION_RATE!: number;
  OPTION_COMMISSION_PER_CONTRACT!: number;
  OPTION_QUOTE_MAX_AGE_MS!: number;
  PRO_LIMITS_ENABLED!: boolean;
  PRO_LIMITS_TEST_USERS!: string[];
  REVENUECAT_API_URL!: string;
  REVENUECAT_SECRET_KEY?: string;
  REVENUECAT_WEBHOOK_AUTH?: string;
  REVENUECAT_ENTITLEMENT!: string;
  STARTING_CASH!: number;

  GEMINI_API_KEY?: string;
  GEMINI_MODEL!: string;
}
