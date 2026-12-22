import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, createStorage, playOneGame } from './helpers.js';
import { LEVELS } from '../scripts/level-data.js';
import { LEARNING_MODES } from '../scripts/mode-data.js';

const KEYS = [
  'gameHistory',
  'mistakes',
  'earnedBadges',
  'achievementStats',
  'questionStats',
  'learningCalendar',
  'selectedLevels',
  'questionCount',
  'learningMode',
  'characterXP',
];

const BROKEN_VALUES = ['null', '{}', '[null]', '{', '"a"'];

for (const broken of BROKEN_VALUES) {
  test(`保存値が ${broken} でも、結果を保存できる`, async (t) => {
    const storage = createStorage(
      Object.fromEntries(KEYS.map((key) => [key, broken])),
    );
    const window = await openApp(storage);
    playOneGame(t, window);

    const history = JSON.parse(storage.getItem('gameHistory'));
    assert.equal(history.length, 1);
    assert.equal(history[0].totalQuestions, 1);
    const stats = JSON.parse(storage.getItem('achievementStats'));
    assert.equal(stats.gamesPlayed, 1);
    assert.ok(JSON.parse(storage.getItem('earnedBadges')).includes('firstWin'));
  });
}

test('解析できない保存値は、読み込んだ時点で削除する', async () => {
  const storage = createStorage(
    Object.fromEntries(KEYS.map((key) => [key, '{'])),
  );
  await openApp(storage);

  // ゲーム後は上書きされるため、始める前に確かめる
  for (const key of KEYS) {
    assert.equal(storage.getItem(key), null, key);
  }
});

test('定義にあるモードと段の設定は、開き直しても残る', async () => {
  for (const { id } of LEARNING_MODES) {
    const storage = createStorage({
      learningMode: id,
      selectedLevels: JSON.stringify(LEVELS.map((level) => level.id)),
    });
    const { document } = await openApp(storage);

    assert.equal(document.getElementById('learningMode').value, id);
    assert.equal(storage.getItem('learningMode'), id);
    assert.notEqual(storage.getItem('selectedLevels'), null);
    assert.notEqual(document.getElementById('modeDescription').textContent, '');
  }
});

test('連続正解数が範囲外のまちがいは、表示せずに取り除く', async (t) => {
  const storage = createStorage({
    mistakes: JSON.stringify([{ questionKey: '2x3', consecutiveCorrect: 9 }]),
  });
  const window = await openApp(storage);
  assert.equal(window.document.querySelectorAll('.mistake-card').length, 0);
  playOneGame(t, window);
});
