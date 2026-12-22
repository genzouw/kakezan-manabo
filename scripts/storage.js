/**
 * localStorage の読み書きは、このモジュールだけで行う。
 *
 * サイトデータの保存を拒否したブラウザでは、localStorage の参照自体が例外になる。
 * 容量超過では書き込みだけが失敗する。どちらの場合も、書けなかったキーは
 * ページを開いている間だけメモリに保持し、localStorage より優先して返す。
 */
import { LEVELS } from './level-data.js';
import { LEARNING_MODES } from './mode-data.js';

const memory = new Map(); // 値が null のキーは、削除に失敗したもの

function readRaw(key) {
  if (memory.has(key)) {
    return memory.get(key);
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key, value) {
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
}

function removeRaw(key) {
  try {
    localStorage.removeItem(key);
    memory.delete(key);
  } catch {
    memory.set(key, null);
  }
}

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * JSON で保存した値を読み込む。解析できない値や、型が合わない値は削除する
 * @param {string} key
 * @param {(value: unknown) => boolean} isValid
 * @param {*} fallback - 値が無いか、不正なときに返す値
 */
export function readJson(key, isValid, fallback) {
  const raw = readRaw(key);
  if (raw === null) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw);
    if (isValid(parsed)) {
      return parsed;
    }
  } catch {
    // 解析できない値は、型が合わない値と同じく削除する
  }
  removeRaw(key);
  return fallback;
}

export function writeJson(key, value) {
  writeRaw(key, JSON.stringify(value));
}

/** 文字列のまま保存した値を読み込む。条件に合わない値は削除する */
function readString(key, isValid, fallback) {
  const raw = readRaw(key);
  if (raw === null) {
    return fallback;
  }
  if (isValid(raw)) {
    return raw;
  }
  removeRaw(key);
  return fallback;
}

/** 配列を読み込み、条件に合わない要素を除く */
function readArray(key, isValidItem) {
  return readJson(key, Array.isArray, []).filter(isValidItem);
}

/** 段の一覧（LEVELS にある段の配列）か。空の配列は、すべて外した状態として扱う */
function isLevelList(value) {
  return (
    Array.isArray(value) &&
    value.every((level) => LEVELS.some((item) => item.id === level))
  );
}

/**
 * @typedef {Object} Settings
 * @property {number[]|null} selectedLevels - 選択中の段（null時はDOMに反映しない）
 * @property {number} questionCount - 出題数
 * @property {string} learningMode - 学習モード ("normal" | "weak" | "adaptive")
 */

/**
 * 設定をlocalStorageから読み込む（純粋なデータ取得関数）
 * @returns {Settings}
 */
export function loadSettings() {
  const selectedLevels = readJson('selectedLevels', isLevelList, null);
  const questionCount = readString(
    'questionCount',
    (value) => Number.parseInt(value, 10) > 0,
    '10',
  );
  const learningMode = readString(
    'learningMode',
    (value) => LEARNING_MODES.some((mode) => mode.id === value),
    'normal',
  );

  return {
    selectedLevels,
    questionCount: Number.parseInt(questionCount, 10),
    learningMode,
  };
}

/**
 * 設定をlocalStorageへ保存する（純粋なデータ保存関数）
 * @param {Settings} settings
 */
export function saveSettings(settings) {
  if (settings.selectedLevels) {
    writeJson('selectedLevels', settings.selectedLevels);
  } else if (settings.selectedLevels === null) {
    removeRaw('selectedLevels');
  }
  writeRaw('questionCount', String(settings.questionCount));
  writeRaw('learningMode', settings.learningMode);
}

export function loadHistory() {
  return readArray('gameHistory', isPlainObject);
}

export function saveHistory(gameHistory) {
  writeJson('gameHistory', gameHistory);
}

/**
 * 間違いノートを読み込み
 * @returns {Array<{questionKey: string, consecutiveCorrect: number}>}
 */
export function loadMistakes() {
  // consecutiveCorrect が範囲外だと、星の表示（String#repeat）が例外になる
  return readArray(
    'mistakes',
    (item) =>
      typeof item?.questionKey === 'string' &&
      Number.isInteger(item.consecutiveCorrect) &&
      item.consecutiveCorrect >= 0 &&
      item.consecutiveCorrect <= 3,
  );
}

/**
 * 間違いノートを保存
 * @param {Array<{questionKey: string, consecutiveCorrect: number}>} mistakes
 */
export function saveMistakes(mistakes) {
  writeJson('mistakes', mistakes);
}

/**
 * 間違った問題を記録
 * @param {string} questionKey - 問題のキー (例: "7x6")
 */
export function recordMistake(questionKey) {
  const mistakes = loadMistakes();
  const existing = mistakes.find((m) => m.questionKey === questionKey);

  if (!existing) {
    mistakes.push({
      questionKey,
      consecutiveCorrect: 0,
    });
    saveMistakes(mistakes);
  } else {
    // 既に記録されている場合は連続正解カウントをリセット
    existing.consecutiveCorrect = 0;
    saveMistakes(mistakes);
  }
}

/**
 * 正解時に連続正解カウントを更新
 * @param {string} questionKey
 */
export function updateCorrectStreak(questionKey) {
  const mistakes = loadMistakes();
  const existing = mistakes.find((m) => m.questionKey === questionKey);

  if (existing) {
    existing.consecutiveCorrect += 1;

    // 3回連続正解したら削除（卒業）
    if (existing.consecutiveCorrect >= 3) {
      const filtered = mistakes.filter((m) => m.questionKey !== questionKey);
      saveMistakes(filtered);
    } else {
      saveMistakes(mistakes);
    }
  }
}

/**
 * キャラクターのXPを読み込み
 * @returns {number} 現在のXP
 */
export function loadCharacterXP() {
  const xp = readString(
    'characterXP',
    (value) => Number.isFinite(Number.parseInt(value, 10)),
    '0',
  );
  return Number.parseInt(xp, 10);
}

/**
 * キャラクターのXPを保存
 * @param {number} xp - 新しいXP
 */
export function saveCharacterXP(xp) {
  writeRaw('characterXP', xp.toString());
}

/**
 * XPを加算
 * @param {number} amount - 加算するXP
 * @returns {number} 新しい合計XP
 */
export function addCharacterXP(amount) {
  const currentXP = loadCharacterXP();
  const newXP = currentXP + amount;
  saveCharacterXP(newXP);
  return newXP;
}

/**
 * 学習カレンダーを読み込み
 * @returns {Object} 日付をキー、学習回数を値とするオブジェクト
 */
export function loadCalendar() {
  return readJson('learningCalendar', isPlainObject, {});
}

/**
 * 学習カレンダーを保存
 * @param {Object} calendar - 日付をキー、学習回数を値とするオブジェクト
 */
export function saveCalendar(calendar) {
  writeJson('learningCalendar', calendar);
}

/**
 * 日付をキー文字列にフォーマット
 * @param {Date} date - 日付オブジェクト
 * @returns {string} YYYY-MM-DD形式の日付キー
 */
export function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 今日の学習を記録
 */
export function recordTodayStudy() {
  const today = new Date();
  const dateKey = formatDateKey(today);

  const calendar = loadCalendar();
  if (!calendar[dateKey]) {
    calendar[dateKey] = 0;
  }
  calendar[dateKey] += 1;
  saveCalendar(calendar);
}

/**
 * 連続学習日数を計算
 * @returns {number} 連続学習日数
 */
export function getCurrentStreak() {
  const calendar = loadCalendar();
  const today = new Date();
  let streak = 0;

  // 今日から過去に向かって連続チェック
  for (let i = 0; i < 365; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(today.getDate() - i);
    const dateKey = formatDateKey(checkDate);

    if (calendar[dateKey] && calendar[dateKey] > 0) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}
