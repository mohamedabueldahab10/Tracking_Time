import { defineConfig } from 'vitest/config';

// Only plain TypeScript is tested here: no file in these tests may import React Native.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'] } });
