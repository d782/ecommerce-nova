import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    env: {
      VITE_APP_ENV: 'development',
      VITE_API_URL: 'http://localhost:3000',
    },
    coverage: {
      provider: 'v8',
      exclude: ['**/*.css', 'src/test/**', 'src/main.tsx', 'src/vite-env.d.ts'],
    },
  },
});
