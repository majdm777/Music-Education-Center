import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  esbuild: {
    jsx: 'automatic',
  },
  test: {
    include: ['test/**/*.test.{ts,tsx}'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: [
        'src/components/ui/**/*.tsx',
        'src/lib/**/*.ts',
        'src/components/landing/**/*.tsx',
        'src/content/**/*.ts',
      ],
      exclude: ['src/components/ui/index.ts', 'src/**/*.test.tsx'],
    },
  },
});
