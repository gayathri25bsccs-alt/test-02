import { AccessibilityInfo } from 'react-native';
import * as Speech from 'expo-speech';

let settings = {
  voiceAssistance: true,
  speechRate: 0.95,
  volume: 1.0,
};
let speaking = false;
let screenReaderEnabled = false;
const listeners = new Set();
const screenReaderListeners = new Set();

const notify = () => listeners.forEach((l) => l(speaking));

const notifyScreenReader = (enabled) => {
  screenReaderEnabled = !!enabled;
  // If TalkBack is switched on while the app is speaking, stop app speech so the
  // two TTS engines do not talk over each other.
  if (screenReaderEnabled && speaking) {
    Speech.stop().catch(() => {});
    speaking = false;
    notify();
  }
  screenReaderListeners.forEach((fn) => fn(screenReaderEnabled));
};

try {
  AccessibilityInfo.isScreenReaderEnabled().then(notifyScreenReader).catch(() => {});
  AccessibilityInfo.addEventListener('screenReaderChanged', notifyScreenReader);
} catch {
  // Unsupported on some platforms (for example web); TalkBack coordination is Android-only.
}

export function isScreenReaderActive() {
  return screenReaderEnabled;
}

export function subscribeScreenReader(listener) {
  screenReaderListeners.add(listener);
  return () => screenReaderListeners.delete(listener);
}

export function configureSpeech(prefs) {
  settings = {
    ...settings,
    voiceAssistance: prefs.voiceAssistance !== false,
    speechRate: typeof prefs.speechRate === 'number' ? prefs.speechRate : 0.95,
    volume: typeof prefs.volume === 'number' ? prefs.volume : 1.0,
  };
}

export function subscribeSpeechState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Speak a message. When `interrupt` is true, current speech is replaced
 * (important for safety-critical navigation instructions).
 */
export async function speak(text, { interrupt = false, rate, volume } = {}) {
  if (!text || !settings.voiceAssistance) return false;
  try {
    if (interrupt) {
      await Speech.stop();
    }
    speaking = true;
    notify();
    Speech.speak(String(text), {
      language: 'en-US',
      rate: rate ?? settings.speechRate,
      pitch: 1.0,
      volume: volume ?? settings.volume,
      onDone: () => {
        speaking = false;
        notify();
      },
      onStopped: () => {
        speaking = false;
        notify();
      },
      onError: () => {
        speaking = false;
        notify();
      },
    });
    return true;
  } catch (error) {
    speaking = false;
    notify();
    console.warn('[speechService] TTS error', error);
    return false;
  }
}

/** Speak several short phrases sequentially (useful for long shopping lists). */
export async function speakSequence(phrases) {
  if (!settings.voiceAssistance) return;
  await stopSpeech();
  const clean = phrases.filter(Boolean);
  for (let i = 0; i < clean.length; i += 1) {
    const ok = await speak(clean[i], { interrupt: false });
    if (!ok) return;
    // Bounded wait for utterance completion so sequence never hangs.
    await waitForSpeechEnd(12000);
  }
}

function waitForSpeechEnd(timeoutMs) {
  return new Promise((resolve) => {
    const start = Date.now();
    const check = async () => {
      const active = await Speech.isSpeakingAsync().catch(() => false);
      if (!active || Date.now() - start > timeoutMs) {
        resolve();
      } else {
        setTimeout(check, 120);
      }
    };
    setTimeout(check, 120);
  });
}

export async function stopSpeech() {
  try {
    await Speech.stop();
  } catch (error) {
    console.warn('[speechService] stop error', error);
  }
  speaking = false;
  notify();
}

export async function isSpeaking() {
  return Speech.isSpeakingAsync().catch(() => false);
}
