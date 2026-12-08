const listeners = new Set();
let activeSpeechId = null;

const notifyListeners = () => {
  for (const cb of listeners) {
    cb(activeSpeechId);
  }
};

export function subscribeSpeechState(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function getActiveSpeechId() {
  return activeSpeechId;
}

export function stopTeluguSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  activeSpeechId = null;
  notifyListeners();
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Speaks Telugu or English text using Web Speech API (picking a matching te-IN or en-IN voice when available).
 */
export function speakMessage(id, text, langHint = 'auto') {
  if (!isSpeechSupported() || !text) {
    return false;
  }

  if (activeSpeechId === id) {
    stopTeluguSpeech();
    return false;
  }

  window.speechSynthesis.cancel();

  const hasTeluguScript = /[\u0C00-\u0C7F]/.test(text);
  const resolvedLang =
    langHint === 'en'
      ? 'en-IN'
      : langHint === 'te'
      ? 'te-IN'
      : hasTeluguScript
      ? 'te-IN'
      : 'en-IN';

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = resolvedLang;
  utterance.rate = 0.92;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices?.() || [];
  const preferredVoice =
    voices.find((v) =>
      v.lang?.toLowerCase().startsWith(resolvedLang.slice(0, 2).toLowerCase())
    ) || null;
  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  activeSpeechId = id;
  notifyListeners();

  utterance.onend = () => {
    if (activeSpeechId === id) {
      activeSpeechId = null;
      notifyListeners();
    }
  };

  utterance.onerror = () => {
    if (activeSpeechId === id) {
      activeSpeechId = null;
      notifyListeners();
    }
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

/**
 * Speaks Telugu text using Web Speech API (picking a te-IN voice when available).
 */
export function speakTelugu(id, teluguText) {
  return speakMessage(id, teluguText, 'te');
}
