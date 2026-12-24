import { useCallback, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

/**
 * Announces a screen's introduction once when it mounts, and exposes a
 * `repeat` callback for accessible "Repeat Instructions" buttons.
 */
export function useScreenAnnouncement(message, { delay = 250, enabled = true } = {}) {
  const { announce, prefs } = useApp();
  const spoken = useRef(false);
  const shouldSpeak = enabled && prefs.voiceAssistance !== false;

  useEffect(() => {
    if (!shouldSpeak || spoken.current || !message) return undefined;
    spoken.current = true;
    const timer = setTimeout(() => {
      announce(message, { interrupt: true });
    }, delay);
    return () => clearTimeout(timer);
  }, [announce, delay, message, shouldSpeak]);

  const repeat = useCallback(() => announce(message, { interrupt: true }), [announce, message]);
  return { repeat };
}

export default useScreenAnnouncement;
