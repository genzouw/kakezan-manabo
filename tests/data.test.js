import assert from 'node:assert/strict';
import { test } from 'node:test';
import { multiplicationData } from '../scripts/data.js';

// 答えの読みの規則。一の位の 4 は「し」、7 は「しち」。十の位の 4 と 7 も同じ読みにする。
const TENS = [
  '',
  'じゅう',
  'にじゅう',
  'さんじゅう',
  'しじゅう',
  'ごじゅう',
  'ろくじゅう',
  'しちじゅう',
  'はちじゅう',
];
const ONES = [
  '',
  'いち',
  'に',
  'さん',
  'し',
  'ご',
  'ろく',
  'しち',
  'はち',
  'く',
];
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const QUESTIONS = DIGITS.flatMap((a) => DIGITS.map((b) => [a, b]));

test('1×1 から 9×9 までの 81 件が揃っている', () => {
  assert.deepEqual(
    Object.keys(multiplicationData),
    QUESTIONS.map(([a, b]) => `${a}x${b}`),
  );
});

test('答えの数値と読みが規則に沿っている', () => {
  for (const [a, b] of QUESTIONS) {
    const key = `${a}x${b}`;
    const { answer, answerReading } = multiplicationData[key];
    assert.equal(answer, a * b, key);
    assert.equal(
      answerReading,
      TENS[Math.floor(answer / 10)] + ONES[answer % 10],
      key,
    );
  }
});

test('5×9 と 8×9 の問題は促音で読む', () => {
  assert.equal(multiplicationData['5x9'].reading, 'ごっく');
  assert.equal(multiplicationData['8x9'].reading, 'はっく');
});
