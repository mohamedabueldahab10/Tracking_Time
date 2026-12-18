import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      // Placeholders: these tests never reach Supabase.
      SUPABASE_URL: 'http://127.0.0.1:1',
      SUPABASE_ANON_KEY: 'test',
      SUPABASE_SERVICE_ROLE_KEY: 'test',
    },
  },
});
