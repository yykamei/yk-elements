// @ts-check
import { afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';

// The browser pointer position survives between tests, and a leftover hover
// can activate :hover styles in a later test. Park the pointer outside the
// viewport after each test so every test starts without a hovered element.
afterEach(async () => {
  await userEvent.pointer({ coords: { x: -1, y: -1 } });
});
