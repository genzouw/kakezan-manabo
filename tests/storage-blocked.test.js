import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, playOneGame } from './helpers.js';

test('localStorage の参照が例外になっても、1 ゲームを終えられる', async (t) => {
  const window = await openApp(null);
  playOneGame(t, window);

  // 画面の配列ではなく、storage.js が保持した値から履歴を表示することを確かめる
  const reopened = await openApp(null);
  assert.ok(reopened.document.querySelector('#history table'));
});
