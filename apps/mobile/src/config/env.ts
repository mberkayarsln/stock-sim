import Constants from 'expo-constants';

const DEFAULT_API_PORT = '3000';

const LOCAL_HOST = /^https?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

function devServerUrl(configured: string | undefined): string | null {
  if (!__DEV__) return null;
  if (configured && !LOCAL_HOST.test(configured)) return null;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (!host) return null;
  const port = configured?.match(/:(\d+)\/?$/)?.[1] ?? DEFAULT_API_PORT;
  return `http://${host}:${port}`;
}

const configuredApi = process.env.EXPO_PUBLIC_API_URL;
const configuredWs = process.env.EXPO_PUBLIC_WS_URL;

export const env = {
  apiUrl: devServerUrl(configuredApi) ?? configuredApi ?? '',
  wsUrl: devServerUrl(configuredWs) ?? configuredWs ?? '',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  revenueCatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
};
