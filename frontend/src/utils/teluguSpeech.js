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
 * Speaks Telugu text using Web Speech API (picking a te-IN voice when available).
 */
export function speakTelugu(id, teluguText) {
  if (!isSpeechSupported() || !teluguText) {
    return false;
  }

  if (activeSpeechId === id) {
    stopTeluguSpeech();
    return false;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(teluguText);
  utterance.lang = 'te-IN';
  utterance.rate = 0.9;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices?.() || [];
  const teluguVoice = voices.find((v) =>
    v.lang?.toLowerCase().startsWith('te')
  );
  if (teluguVoice) {
    utterance.voice = teluguVoice;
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
