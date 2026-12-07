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
        'src/components/admin/**/*.{ts,tsx}',
        'src/components/landing/**/*.tsx',
        'src/content/**/*.ts',
        'src/i18n/**/*.ts',
        'src/lib/**/*.ts',
      ],
      exclude: ['src/components/ui/index.ts', 'src/lib/use-drawer.ts', 'src/**/*.test.tsx'],
    },
  },
});
