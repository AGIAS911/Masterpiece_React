let activeAudio = null;
let playSessionId = 0;

function pickNaturalEnglishVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const preferredPatterns = [
    /aria.*natural/i,
    /ava.*natural/i,
    /jenny.*natural/i,
    /natural.*english/i,
    /google us english/i,
    /google uk english female/i,
    /samantha/i,
    /karen/i,
    /moira/i,
    /zira/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = voices.find((v) => pattern.test(v.name) && /^en/i.test(v.lang));
    if (match) return match;
  }

  return (
    voices.find((v) => /^en-US/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

export function stopLabibVoice() {
  playSessionId += 1;

  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserFallback(text, sessionId, { onStart, onEnd } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.96;
  utterance.pitch = 1.04;
  utterance.volume = 1;

  const voice = pickNaturalEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => {
    if (sessionId !== playSessionId) return;
    onStart?.('browser');
  };

  utterance.onend = () => {
    if (sessionId !== playSessionId) return;
    onEnd?.();
  };

  utterance.onerror = () => {
    if (sessionId !== playSessionId) return;
    onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}

export function playLabibVoice({
  audioUrl,
  text,
  muted = false,
  onStart,
  onEnd,
  onAutoplayBlocked,
}) {
  stopLabibVoice();
  if (muted) {
    onEnd?.();
    return;
  }

  const sessionId = playSessionId;

  if (!audioUrl) {
    speakWithBrowserFallback(text, sessionId, { onStart, onEnd });
    return;
  }

  const audio = new Audio(audioUrl);
  audio.preload = 'auto';
  activeAudio = audio;

  audio.onended = () => {
    if (sessionId !== playSessionId) return;
    activeAudio = null;
    onEnd?.();
  };

  audio.onerror = () => {
    if (sessionId !== playSessionId) return;
    activeAudio = null;
    speakWithBrowserFallback(text, sessionId, { onStart, onEnd });
  };

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        if (sessionId !== playSessionId) {
          audio.pause();
          return;
        }
        onStart?.('neural');
      })
      .catch((err) => {
        if (sessionId !== playSessionId) return;
        activeAudio = null;

        if (err && err.name === 'NotAllowedError') {
          onAutoplayBlocked?.();
          onEnd?.();
          return;
        }

        speakWithBrowserFallback(text, sessionId, { onStart, onEnd });
      });
  } else {
    onStart?.('neural');
  }
}