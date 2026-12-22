import { test } from 'node:test';
import { openApp, createStorage, playOneGame } from './helpers.js';

test('書き込みだけが失敗しても、結果を画面に反映できる', async (t) => {
  const real = createStorage();
  const window = await openApp({
    getItem: (key) => real.getItem(key),
    removeItem: (key) => real.removeItem(key),
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  });
  playOneGame(t, window);
});
