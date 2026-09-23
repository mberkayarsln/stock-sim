export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? '',
  wsUrl: process.env.EXPO_PUBLIC_WS_URL ?? '',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
};
