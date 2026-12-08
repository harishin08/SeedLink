/**
 * Browser Web Speech API helper for Telugu (te-IN) and English (en-IN) voice input.
 * Gracefully degrades when SpeechRecognition is unsupported or microphone permission is denied.
 */
export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognitionConstructor());
}

export function mapSpeechErrorMessage(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్ సెట్టింగ్స్ లో మైక్ అనుమతి ఇవ్వండి. • Microphone permission denied. Please allow microphone access in your browser.';
    case 'no-speech':
      return 'మాట వినిపించలేదు. మైక్ నొక్కి మళ్ళీ స్పష్టంగా మాట్లాడండి. • No speech detected. Please tap Mic and speak clearly.';
    case 'audio-capture':
      return 'మైక్రోఫోన్ కనుగొనబడలేదు. • No microphone device found.';
    case 'network':
      return 'వాయిస్ గుర్తింపుకు నెట్‌వర్క్ సమస్య ఉంది. దయచేసి టైప్ చేసి అడగండి. • Network error during speech recognition. Please type your question.';
    case 'language-not-supported':
      return 'ఈ బ్రౌజర్ లో ఎంచుకున్న భాష వాయిస్ గుర్తింపు లేదు. దయచేసి టైప్ చేసి అడగండి. • Selected language voice input is not supported in this browser. You can type your question instead.';
    default:
      return 'వాయిస్ ఇన్‌పుట్ పనిచేయలేదు. దయచేసి టెక్స్ట్ బాక్స్ లో టైప్ చేయండి. • Voice input failed. Please type your question instead.';
  }
}

export function startVoiceRecognition({
  lang = 'te-IN',
  onResult,
  onError,
  onEnd,
}) {
  const SpeechRec = getSpeechRecognitionConstructor();
  if (!SpeechRec) {
    onError?.(
      'మీ బ్రౌజర్ లో వాయిస్ టైపింగ్ సదుపాయం లేదు. దయచేసి టైప్ చేసి అడగండి. • Speech recognition is not supported in this browser. Text chat works normally.'
    );
    return null;
  }

  const recognition = new SpeechRec();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
    if (transcript) {
      onResult?.(transcript);
    }
  };

  recognition.onerror = (event) => {
    onError?.(mapSpeechErrorMessage(event.error));
  };

  recognition.onend = () => {
    onEnd?.();
  };

  try {
    recognition.start();
    return recognition;
  } catch {
    onError?.(mapSpeechErrorMessage('unknown'));
    return null;
  }
}
