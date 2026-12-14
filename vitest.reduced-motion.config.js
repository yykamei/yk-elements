import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import baseConfig from './vitest.config.js';

/**
 * Reruns the scroll-restore suite with the browser's reduced-motion
 * preference emulated, so an instant restoration can be checked in the
 * environment it must serve. The default run keeps the unpinned preference the
 * rest of the suite relies on.
 */
export default defineConfig({
  plugins: baseConfig.plugins,
  define: { __YK_REDUCED_MOTION__: 'true' },
  test: {
    ...baseConfig.test,
    include: ['test/yk-scroll-restore.test.js'],
    browser: {
      ...baseConfig.test.browser,
      provider: playwright({
        contextOptions: { colorScheme: 'light', reducedMotion: 'reduce' },
      }),
    },
  },
});
