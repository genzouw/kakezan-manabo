let voices = [];

function loadVoices() {
  return new Promise((resolve) => {
    voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve();
    } else {
      speechSynthesis.addEventListener(
        'voiceschanged',
        () => {
          voices = speechSynthesis.getVoices();
          resolve();
        },
        { once: true },
      );
    }
  });
}

function getJapaneseVoice() {
  // 優先順位: "Google 日本語" > lang が "ja-JP" の音声 > デフォルト
  return (
    voices.find((v) => v.name === 'Google 日本語') ||
    voices.find((v) => v.lang === 'ja-JP') ||
    null
  );
}

function createUtterance(text) {
  const utterance = new SpeechSynthesisUtterance();
  utterance.text = text;
  utterance.lang = 'ja-JP';
  const voice = getJapaneseVoice();
  if (voice) {
    utterance.voice = voice;
  }
  return utterance;
}

export async function speakQuestion(questionReading) {
  if (voices.length === 0) {
    await loadVoices();
  }
  return new Promise((resolve) => {
    const utterance = createUtterance(questionReading);
    utterance.onend = resolve;
    speechSynthesis.speak(utterance);
  });
}

export async function speakAnswer(answerReading) {
  if (voices.length === 0) {
    await loadVoices();
  }
  const utterance = createUtterance(answerReading);
  speechSynthesis.speak(utterance);
}

// 再生のたびに Audio を作ると、WebKit では mp3 を取り直して、通信が切れた状態で鳴らなくなる。
// 1 回だけ作って使い回す。
const correctSound = new Audio('correct.mp3');
const incorrectSound = new Audio('incorrect.mp3');

function playSound(sound) {
  // 読み込みに失敗した Audio は play() だけでは取り直さないため、エラー状態のときだけ読み直す。
  if (sound.error) {
    sound.load();
  }
  sound.currentTime = 0;
  sound.play();
}

export function playCorrectSound() {
  playSound(correctSound);
}

export function playIncorrectSound() {
  playSound(incorrectSound);
}

/**
 * 問題と答えをセットで読み上げる
 * @param {string} questionReading - 問題の読み方
 * @param {string} answerReading - 答えの読み方
 */
export async function speakQuestionAndAnswer(questionReading, answerReading) {
  if (voices.length === 0) {
    await loadVoices();
  }
  return new Promise((resolve) => {
    const combinedText = `${questionReading}${answerReading}`;
    const utterance = createUtterance(combinedText);
    utterance.onend = resolve;
    speechSynthesis.speak(utterance);
  });
}
