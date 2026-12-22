/**
 * UIヘルパー関数 - 学習モードの説明文など
 */

import { LEARNING_MODES } from './mode-data.js';

/**
 * 学習モードの選択肢を生成する
 */
export function renderModeOptions() {
  const modeSelect = document.getElementById('learningMode');
  modeSelect?.replaceChildren(
    ...LEARNING_MODES.map((mode) => {
      const option = document.createElement('option');
      option.value = mode.id;
      option.textContent = mode.label;
      return option;
    }),
  );
}

/**
 * 学習モードの説明文を更新
 */
export function updateModeDescription() {
  const modeSelect = document.getElementById('learningMode');
  const descriptionSpan = document.getElementById('modeDescription');

  if (modeSelect && descriptionSpan) {
    const selectedMode = LEARNING_MODES.find(
      (mode) => mode.id === modeSelect.value,
    );
    descriptionSpan.textContent = selectedMode?.description ?? '';
  }
}

/**
 * 設定オブジェクトをDOMへ反映する
 * @param {import('./storage.js').Settings} settings
 */
export function applySettingsToDOM(settings) {
  if (settings.selectedLevels) {
    document
      .querySelectorAll('#settings input[type="checkbox"]')
      .forEach((checkbox) => {
        checkbox.checked = settings.selectedLevels.includes(
          parseInt(checkbox.value),
        );
      });
  }

  const questionCountInput = document.getElementById('questionCount');
  if (questionCountInput) {
    questionCountInput.value = String(settings.questionCount);
  }

  const modeSelect = document.getElementById('learningMode');
  if (modeSelect) {
    modeSelect.value = settings.learningMode;
  }
}

/**
 * DOMから設定オブジェクトを読み取る
 * @returns {import('./storage.js').Settings}
 */
export function readSettingsFromDOM() {
  const selectedLevels = Array.from(
    document.querySelectorAll('#settings input[type="checkbox"]:checked'),
  ).map((checkbox) => parseInt(checkbox.value));

  const questionCountInput = document.getElementById('questionCount');
  const parsedQuestionCount = Number.parseInt(
    questionCountInput?.value ?? '',
    10,
  );
  const questionCount =
    Number.isFinite(parsedQuestionCount) && parsedQuestionCount > 0
      ? parsedQuestionCount
      : 10;

  const modeSelect = document.getElementById('learningMode');
  const learningMode = modeSelect ? modeSelect.value : 'normal';

  return { selectedLevels, questionCount, learningMode };
}
