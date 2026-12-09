import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/tests/backend/**/*.test.ts'],
    pool: 'forks'
  }
});

