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

  ALPACA_KEY_ID!: string;
  ALPACA_SECRET_KEY!: string;
  ALPACA_DATA_URL!: string;
  ALPACA_TRADING_URL!: string;
  ALPACA_FEED!: string;
  ALPACA_POLL_MS!: number;
  ALPACA_SIP_DELAY_MS!: number;

  COMMISSION_RATE!: number;
  STARTING_CASH!: number;
}
