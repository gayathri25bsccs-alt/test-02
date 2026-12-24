import { requireNativeModule } from 'expo';
import {
  ERROR_MESSAGES,
  chooseRecognitionOptions,
  describeRecognitionError,
} from '../utils/recognitionOptions';

export { describeRecognitionError };

const NATIVE_MODULE_NAME = 'ExpoSpeechRecognition';
let nativeModule; // undefined until first safe lookup; null when unavailable (Expo Go)

/**
 * Expo Go does not bundle expo-speech-recognition. Loading the package with a
 * static import would throw at startup ("Cannot find native module"), so look up
 * the native module lazily inside try/catch and degrade gracefully.
 */
function getNativeModule() {
  if (nativeModule !== undefined) return nativeModule;
  try {
    nativeModule = requireNativeModule(NATIVE_MODULE_NAME) || null;
  } catch (error) {
    nativeModule = null;
    console.warn('[recognitionService] native module unavailable', error?.message || error);
  }
  return nativeModule;
}

export function isRecognitionModuleAvailable() {
  return !!getNativeModule();
}

class RecognitionService {
  constructor() {
    this.listeners = new Set();
    this.subscriptions = [];
    this.active = false;
    this.lastTranscript = '';
    this.ensureSubscriptions();
  }

  ensureSubscriptions() {
    if (this.subscriptions.length > 0) return;
    const module = getNativeModule();
    if (!module || typeof module.addListener !== 'function') return;

    this.subscriptions.push(
      module.addListener('result', (event) => {
        const result = event.results && event.results[0];
        const transcript = result ? result.transcript : '';
        if (event.isFinal && transcript) {
          this.lastTranscript = transcript.trim();
          this.active = false;
          this.emit({ type: 'result', transcript: this.lastTranscript, confidence: result.confidence });
        } else if (transcript) {
          this.emit({ type: 'partial', transcript: transcript.trim() });
        }
      }),
      module.addListener('error', (event) => {
        this.active = false;
        this.emit({ type: 'error', code: event.error, message: describeRecognitionError(event.error) });
      }),
      module.addListener('end', () => {
        if (this.active) {
          this.active = false;
          this.emit({ type: 'end' });
        }
      })
    );
  }

  emit(event) {
    this.listeners.forEach((fn) => fn(event));
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  isListening() {
    return this.active;
  }

  async checkAvailability() {
    const module = getNativeModule();
    if (!module) {
      return {
        ok: false,
        code: 'development-build-required',
        message: describeRecognitionError('development-build-required'),
      };
    }
    try {
      const available = typeof module.isRecognitionAvailable === 'function'
        ? module.isRecognitionAvailable()
        : true;
      if (!available) {
        return { ok: false, code: 'service-not-allowed', message: describeRecognitionError('service-not-allowed') };
      }
      if (typeof module.getPermissionsAsync === 'function') {
        const perm = await module.getPermissionsAsync();
        if (!perm?.granted) {
          const requested = await module.requestPermissionsAsync();
          if (!requested?.granted) {
            return { ok: false, code: 'not-allowed', message: describeRecognitionError('not-allowed') };
          }
        }
      }
      return { ok: true, module };
    } catch (error) {
      console.warn('[recognitionService] availability error', error);
      return { ok: false, code: 'unknown', message: describeRecognitionError('unknown') };
    }
  }

  async start({ context = [], offline = false } = {}) {
    const check = await this.checkAvailability();
    if (!check.ok) {
      this.emit({ type: 'error', code: check.code, message: check.message });
      return false;
    }
    const module = check.module;
    try {
      if (this.active && typeof module.abort === 'function') {
        module.abort();
        this.active = false;
      }

      let recognitionOptions = chooseRecognitionOptions({ offline: false });
      if (offline) {
        let supportsOnDevice = false;
        let installedLocales = [];
        try {
          if (typeof module.supportsOnDeviceRecognition === 'function') {
            supportsOnDevice = !!module.supportsOnDeviceRecognition();
          }
          if (typeof module.getSupportedLocales === 'function') {
            const locales = await module.getSupportedLocales();
            installedLocales = locales?.installedLocales || [];
          }
        } catch (error) {
          console.warn('[recognitionService] offline model check failed', error);
        }
        recognitionOptions = chooseRecognitionOptions({ offline: true, supportsOnDevice, installedLocales });
        if (recognitionOptions.unavailable) {
          this.emit({ type: 'error', code: recognitionOptions.code, message: recognitionOptions.message });
          return false;
        }
      }

      await module.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
        requiresOnDeviceRecognition: !!recognitionOptions.requiresOnDeviceRecognition,
        contextualStrings: [
          'ShopSense', 'start shopping', 'add milk to my list', 'remove rice from my list',
          'where is rice', 'find the nearest aisle', 'repeat instructions', 'repeat item name',
          'next item', 'previous item', 'stop navigation', 'pause navigation', 'resume navigation',
          'start navigation', 'where am I', 'confirm pickup', 'mark item as picked up',
          'go back', 'read my list', 'select store', 'open store layout',
          'open accessibility settings', 'open shopping history', 'sort my list by aisle',
          'what is the closest item', 'read shopping summary', 'prioritize milk',
          'start demo mode', ...context,
        ],
      });
      this.active = true;
      this.emit({ type: 'start' });
      return true;
    } catch (error) {
      this.active = false;
      const raw = error?.message || 'unknown';
      const code = Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, raw) ? raw : 'unknown';
      const message = describeRecognitionError(code);
      this.emit({ type: 'error', code, message });
      return false;
    }
  }

  stop() {
    try {
      const module = getNativeModule();
      if (this.active && typeof module?.stop === 'function') module.stop();
    } catch {
      // ignore
    }
  }

  abort() {
    try {
      const module = getNativeModule();
      if (typeof module?.abort === 'function') module.abort();
    } catch {
      // ignore
    }
    this.active = false;
    this.emit({ type: 'aborted' });
  }
}

export const recognitionService = new RecognitionService();
