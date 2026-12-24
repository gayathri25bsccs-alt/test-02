/**
 * Pure helpers for speech-recognition availability and error wording.
 * Kept free of native imports so they are safe to load in Expo Go and unit tests.
 */

export const ERROR_MESSAGES = {
  'development-build-required':
    'Voice recognition is not available in Expo Go. Build and install ShopSense as an Expo development build to use spoken commands. All on-screen buttons work without it.',
  offline:
    'You are offline and no offline English speech model is installed, so voice recognition is unavailable. Shopping lists, saved store layouts and directions still work. Use the on-screen buttons or connect to the internet.',
  'not-allowed': 'Microphone permission is denied. Enable microphone access in your phone settings to use voice commands.',
  'service-not-allowed': 'Speech recognition is unavailable on this device. You can still use the on-screen buttons.',
  'audio-capture': 'I could not hear you through the microphone. Please check your microphone and try again.',
  'no-speech': 'I did not hear any speech. Please try again.',
  'speech-timeout': 'I did not hear anything. Please try again.',
  network:
    'Speech recognition needs a network connection right now, unless an offline English speech model is installed. Check your connection or use the on-screen buttons.',
  'language-not-supported': 'English speech recognition is not installed on this device. Please use the on-screen controls.',
  busy: 'The voice recognizer is busy. Please try again in a moment.',
  'too-many-requests': 'Too many voice requests. Please wait a moment and try again.',
  aborted: null, // user cancelled intentionally
  interrupted: 'Voice listening was interrupted. Please try again.',
  'bad-grammar': 'Voice recognition had a problem. Please try again.',
  client: 'Voice recognition had a problem. Please try again.',
  unknown: 'Voice recognition failed. Please try again or use the on-screen buttons.',
};

export function describeRecognitionError(code) {
  return ERROR_MESSAGES[code] || ERROR_MESSAGES.unknown;
}

/**
 * Decide whether recognition can run with the device's installed speech model
 * when offline. Without an installed English on-device model, Android's default
 * speech recognizer requires a network connection, so we announce that clearly
 * instead of failing silently.
 */
export function chooseRecognitionOptions({
  offline = false,
  supportsOnDevice = false,
  installedLocales = [],
  lang = 'en-US',
} = {}) {
  if (!offline) return { requiresOnDeviceRecognition: false };
  const wanted = String(lang).toLowerCase();
  const hasModel = Array.isArray(installedLocales) && installedLocales.some((locale) => {
    const value = String(locale).toLowerCase();
    return value === wanted || value.startsWith(`${wanted}-`);
  });
  if (supportsOnDevice && hasModel) return { requiresOnDeviceRecognition: true };
  return {
    unavailable: true,
    code: 'offline',
    message: describeRecognitionError('offline'),
  };
}
