import { useCallback } from 'react';
import { useApp } from '../context/AppContext';

/** Shared microphone toggle with accessible labels and optional speech context. */
export function useVoiceToggle(contextStrings) {
  const { listening, startListening, stopListening } = useApp();
  const toggle = useCallback(() => {
    if (listening) stopListening();
    else startListening(contextStrings);
  }, [listening, startListening, stopListening, contextStrings]);

  return {
    listening,
    toggle,
    label: listening ? 'Listening... Tap to Stop' : 'Speak a Voice Command',
    hint: 'Speak a command or use the buttons on this screen',
  };
}

export default useVoiceToggle;
