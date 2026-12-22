import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, createStorage, playOneGame } from './helpers.js';

test('書き込みだけが失敗しても、結果を画面に反映できる', async (t) => {
  const real = createStorage();
  const storage = {
    getItem: (key) => real.getItem(key),
    removeItem: (key) => real.removeItem(key),
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  const window = await openApp(storage);
  playOneGame(t, window);

  const reopened = await openApp(storage);
  assert.ok(reopened.document.querySelector('#history table'));
});
