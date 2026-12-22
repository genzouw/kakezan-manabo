/**
 * index.html と scripts/main.js を jsdom に読み込むテスト用の部品。
 *
 * storage.js はメモリに値を保持するため、localStorage が失敗するシナリオは
 * テストファイルを分け、別のプロセスで実行する。
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

let loadCount = 0;

/** 画面を開き直す。storage が null のときは、localStorage の参照で例外を投げる */
export async function openApp(storage) {
  const { window } = new JSDOM(html, { url: 'http://localhost/' });
  const define = (name, descriptor) =>
    Object.defineProperty(globalThis, name, {
      configurable: true,
      ...descriptor,
    });

  define('window', { value: window });
  define('document', { value: window.document });
  define('localStorage', {
    get() {
      if (!storage) {
        throw new window.DOMException('Access is denied', 'SecurityError');
      }
      return storage;
    },
  });
  define('alert', { value: () => {} });
  define('Chart', {
    value: class {
      destroy() {}
    },
  });
  define('Audio', {
    value: class {
      play() {}
      load() {}
    },
  });
  define('SpeechSynthesisUtterance', { value: class {} });
  define('speechSynthesis', {
    value: {
      getVoices: () => [{ lang: 'ja-JP' }],
      speak: () => {},
    },
  });
  window.HTMLCanvasElement.prototype.getContext = () => null;

  // main.js だけを読み込み直し、DOMContentLoaded の登録をやり直させる
  loadCount += 1;
  await import(`../scripts/main.js?load=${loadCount}`);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return window;
}

export function createStorage(initial = {}) {
  const { localStorage } = new JSDOM('', { url: 'http://localhost/' }).window;
  for (const [key, value] of Object.entries(initial)) {
    localStorage.setItem(key, value);
  }
  return localStorage;
}

/** 問題数を 1 にして、1 ゲームを最後まで進める */
export function playOneGame(t, window) {
  const { document } = window;
  const input = document.getElementById('questionCount');
  input.value = '1';
  input.dispatchEvent(new window.Event('change'));

  t.mock.timers.enable({ apis: ['setTimeout'] });
  document.getElementById('start-btn').click();
  assert.match(document.getElementById('question').textContent, /^\d × \d = $/);
  document.querySelector('.choice-btn').click();
  t.mock.timers.tick(2000);
  t.mock.timers.reset();

  assert.match(document.getElementById('question').textContent, /だったよ/);
  assert.ok(document.querySelector('#history table'));
}
