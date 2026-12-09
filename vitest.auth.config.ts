import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'src/tests/auth.integration.test.ts',
      'src/tests/authorization.integration.test.ts',
      'src/tests/users.integration.test.ts',
      'src/tests/visits.auth.integration.test.ts',
    ],
    pool: 'forks',
    setupFiles: [],
  },
});
