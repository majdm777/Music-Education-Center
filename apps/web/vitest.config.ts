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
    // jsdom interaction tests and the font/layout checks can exceed the 5s
    // default when coverage instrumentation runs them in parallel.
    testTimeout: 15_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: [
        'src/components/ui/**/*.tsx',
        'src/components/admin/**/*.{ts,tsx}',
        'src/components/auth/**/*.tsx',
        'src/components/landing/**/*.tsx',
        'src/content/**/*.ts',
        'src/i18n/**/*.ts',
        'src/lib/**/*.ts',
      ],
      exclude: [
        'src/components/ui/index.ts',
        'src/components/admin/session-renewal.tsx',
        'src/lib/admin.ts',
        // Server-only session helpers: they read Next's request cookie store
        // and call the API, so they are covered by integration not unit tests.
        'src/lib/auth.ts',
        'src/lib/server-api.ts',
        'src/lib/use-drawer.ts',
        'src/**/*.test.tsx',
      ],
    },
  },
});
