import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths so dist/ works from any directory and from GitHub Pages.
  base: './',
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
