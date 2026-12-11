import { useCallback, useEffect, useState } from 'react';
import type { Language } from '../types/domain';

/**
 * Offline-capable Web Speech API voice reader for seniors (60+) & low-vision users.
 * Zero network or API dependency — speaks clear English or Filipino/Tagalog.
 */
export function useVoiceReader() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  const speak = useCallback(
    (id: string, text: string, lang: Language) => {
      if (!supported) return;
      if (speakingId === id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'fil' ? 'fil-PH' : 'en-PH';
      utterance.rate = 0.92; // Calm, senior-friendly speaking pace
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred =
        lang === 'fil'
          ? voices.find((v) => /^(fil|tl)/i.test(v.lang)) ||
            voices.find((v) => /en/i.test(v.lang))
          : voices.find((v) => /en-(PH|US|GB)/i.test(v.lang)) ||
            voices.find((v) => /en/i.test(v.lang));
      if (preferred) {
        utterance.voice = preferred;
      }

      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [supported, speakingId, stop],
  );

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  return { supported, speakingId, speak, stop };
}
