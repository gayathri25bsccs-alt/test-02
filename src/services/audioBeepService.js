import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { beepIntervalForDistance, beepZoneForDistance } from '../utils/beepCadence';
export { beepIntervalForDistance, beepZoneForDistance };

const SAMPLE_RATE = 22050;

/** Generate a 16-bit PCM WAV file in the app cache for a pure sine tone or tone sequence. */
function createWavBytes(frequencies, durationSec, gain = 0.45) {
  const numSamples = Math.floor(SAMPLE_RATE * durationSec);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  const segmentLen = durationSec / frequencies.length;
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / SAMPLE_RATE;
    const segmentIndex = Math.min(frequencies.length - 1, Math.floor(t / segmentLen));
    const freq = frequencies[segmentIndex];
    const localT = t - segmentIndex * segmentLen;
    const localDuration = Math.max(0.01, segmentLen);
    // Soft attack/release envelope avoids clicks
    const attack = Math.min(1, localT / 0.008);
    const release = Math.min(1, (localDuration - localT) / 0.015);
    const envelope = Math.max(0, Math.min(attack, release));
    const sample = Math.sin(2 * Math.PI * freq * localT) * gain * envelope;
    view.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(sample * 32767))), true);
  }
  return new Uint8Array(buffer);
}

const TONES = {
  approach: { frequencies: [660], duration: 0.11, gain: 0.42 },
  near: { frequencies: [880], duration: 0.09, gain: 0.5 },
  arriving: { frequencies: [990], duration: 0.07, gain: 0.55 },
  turn: { frequencies: [784, 1046], duration: 0.28, gain: 0.5 },
  arrival: { frequencies: [523, 659, 784, 1046], duration: 0.8, gain: 0.52 },
  error: { frequencies: [220, 185], duration: 0.4, gain: 0.5 },
};

class AudioBeepService {
  constructor() {
    this.files = {};
    this.player = null;
    this.readyPromise = null;
    this.volume = 1.0;
    this.vibration = true;
    this.silentBeeps = false;
  }

  configure({ volume = 1.0, vibration = true, silentBeeps = false } = {}) {
    this.volume = volume;
    this.vibration = vibration;
    this.silentBeeps = !!silentBeeps;
  }

  async ensureReady() {
    if (!this.readyPromise) {
      this.readyPromise = (async () => {
        await setAudioModeAsync({
          shouldPlayInBackground: false,
          interruptionModeAndroid: 'duckOthers',
          playsInSilentMode: true,
        }).catch(() => {});
        for (const [name, config] of Object.entries(TONES)) {
          const file = new File(Paths.cache, `shopsense-tone-${name}.wav`);
          const bytes = createWavBytes(config.frequencies, config.duration, config.gain);
          try {
            await file.create({ intermediates: true, overwrite: true });
            await file.write(bytes);
            this.files[name] = file.uri;
          } catch (error) {
            console.warn(`[audioBeepService] failed to write tone ${name}`, error);
          }
        }
        this.player = createAudioPlayer(null);
      })().catch((error) => {
        this.readyPromise = null;
        console.warn('[audioBeepService] init error', error);
      });
    }
    await this.readyPromise;
  }

  async playTone(name, { vibratePattern } = {}) {
    const wantsHaptic = this.vibration && (vibratePattern || this.silentBeeps);
    if (this.volume <= 0) {
      // Volume 0 also mutes speech, so keep tactile cadence when vibration is enabled.
      if (wantsHaptic) Haptics.selectionAsync().catch(() => {});
      return;
    }
    if (!this.silentBeeps) {
      await this.ensureReady();
      const uri = this.files[name];
      if (!uri || !this.player) return;
      try {
        this.player.replace({ uri });
        this.player.volume = Math.max(0, Math.min(1, this.volume));
        this.player.play();
      } catch (error) {
        console.warn('[audioBeepService] playback error', error);
      }
    }
    if (wantsHaptic) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }

  playApproachBeep(distanceMeters) {
    const zone = beepZoneForDistance(distanceMeters);
    const tone = zone === 'arriving' ? 'arriving' : zone === 'near' ? 'near' : 'approach';
    return this.playTone(tone);
  }

  playTurnAlert() {
    return this.playTone('turn', { vibratePattern: true });
  }

  playArrivalAlert() {
    return this.playTone('arrival', { vibratePattern: true });
  }

  playErrorAlert() {
    return this.playTone('error', { vibratePattern: true });
  }

  async stop() {
    try {
      this.player?.pause();
    } catch {
      // ignore
    }
  }
}

export const audioBeepService = new AudioBeepService();
