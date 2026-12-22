import { test } from 'node:test';
import { openApp, playOneGame } from './helpers.js';

test('localStorage の参照が例外になっても、1 ゲームを終えられる', async (t) => {
  const window = await openApp(null);
  playOneGame(t, window);
});
