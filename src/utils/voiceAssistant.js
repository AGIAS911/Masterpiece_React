const MUTE_STORAGE_KEY = 'tawazun_voice_muted';

export const VOICE_LINES = {
  welcome_hero: 'Welcome to your Hero House! Tap the mirror to create your AI hero, the arcade for a mini game, or the gym door for camera action.',
  doctor_gift_waiting: 'Awesome news! A glowing doctor gift chest is waiting in your room. Tap it to open!',
  gift_opened: 'Woohoo! You opened your doctor gift and earned bonus experience points!',
  avatar_studio: 'Welcome to the AI Hero Studio! Pick your style, outfit, and sidekick to create your custom hero.',
  avatar_created: 'Amazing! Your brand new AI hero is ready. Tap save to bring them to your house!',
  avatar_saved: 'Your new hero is saved and ready for action!',
  minigame_start: 'Move your hero left and right to catch healthy foods and dodge the sweets!',
  minigame_win: 'Fantastic score hero! Your experience points have been added!',
  ready_to_play: 'Your blood sugar looks great! Step back in front of the camera and catch the healthy foods.',
  ready_check_sugar_reminder: 'Ready to move! Remember to log a blood sugar check today to stay a safe hero.',
  stop_low_sugar: 'Hold on hero! Your blood sugar is a bit low right now. Take a rest and tell mom or dad before playing.',
  stop_high_sugar: 'Pause for a moment hero! Your blood sugar is high right now. Drink water, rest, and tell mom or dad.',
  workout_start: 'Game on! Catch the healthy fruits and dodge the sweets!',
  halfway_there: 'Halfway there! Keep moving, you are doing amazing!',
  workout_complete: 'Champion! You finished your workout and earned hero experience points!',
  workout_early_stop: 'Nice try! Finish the full timer next time to unlock your experience reward.',
};

let currentAudio = null;

export function isVoiceMuted() {
  return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
}

export function setVoiceMuted(muted) {
  localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  if (muted) {
    stopVoice();
  }
}

export function stopVoice() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowser(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (!text) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.96;
  utterance.pitch = 1.12;
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}

export function speakLine(voiceKey, fallbackText = '') {
  const text = fallbackText || VOICE_LINES[voiceKey] || '';
  if (isVoiceMuted()) return text;

  stopVoice();

  if (voiceKey) {
    const audio = new Audio(`/audio/${voiceKey}.mp3`);
    currentAudio = audio;
    audio.play().catch(() => {
      if (currentAudio === audio) {
        currentAudio = null;
      }
      speakWithBrowser(text);
    });
    return text;
  }

  speakWithBrowser(text);
  return text;
}