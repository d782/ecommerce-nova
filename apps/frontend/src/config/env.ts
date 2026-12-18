const rawApiUrl = import.meta.env.VITE_API_URL?.trim();

if (!rawApiUrl) {
  throw new Error('Missing required environment variable: VITE_API_URL');
}

const appEnv =
  import.meta.env.VITE_APP_ENV === 'production' ? 'production' : 'development';

export const env = {
  appEnv,
  apiUrl: rawApiUrl.replace(/\/+$/, ''),
  isDev: appEnv === 'development',
  isProd: appEnv === 'production',
} as const;
