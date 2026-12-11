import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useVoiceReader } from '../../hooks/useVoiceReader';
import type { Language } from '../../types/domain';

interface ListenButtonProps {
  id: string;
  text: string;
  lang: Language;
  variant?: 'glass' | 'surface';
  className?: string;
}

/**
 * Refined 1-tap Offline Voice Reader pill for Seniors (60+) & non-techy users.
 */
export const ListenButton: React.FC<ListenButtonProps> = ({
  id,
  text,
  lang,
  variant = 'glass',
  className = '',
}) => {
  const { supported, speakingId, speak } = useVoiceReader();
  if (!supported) return null;

  const isSpeaking = speakingId === id;
  const label = isSpeaking
    ? lang === 'fil'
      ? 'Ihinto'
      : 'Stop'
    : lang === 'fil'
      ? 'Pakinggan'
      : 'Listen';

  const toneCls =
    variant === 'glass'
      ? isSpeaking
        ? 'bg-white text-[#0f2d4a] shadow-sm'
        : 'bg-white/22 text-white border border-white/35 hover:bg-white/32 backdrop-blur-md'
      : isSpeaking
        ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
        : 'bg-[var(--color-info-soft)] text-[#1d4ed8] dark:text-[#60a5fa] hover:brightness-95';

  return (
    <button
      type="button"
      onClick={() => speak(id, text, lang)}
      aria-pressed={isSpeaking}
      aria-label={
        lang === 'fil'
          ? isSpeaking
            ? 'Ihinto ang pagbabasa'
            : 'Pakinggan ang babala nang malakas'
          : isSpeaking
            ? 'Stop reading aloud'
            : 'Listen to instructions read aloud'
      }
      className={`btn-tactile inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[11.5px] font-semibold transition-all ${toneCls} ${className}`}
    >
      {isSpeaking ? (
        <>
          <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
            <span className="voice-bar w-[2.5px] rounded-full bg-current" />
            <span className="voice-bar voice-bar-2 w-[2.5px] rounded-full bg-current" />
            <span className="voice-bar voice-bar-3 w-[2.5px] rounded-full bg-current" />
          </span>
          <VolumeX className="h-3.5 w-3.5 shrink-0" />
        </>
      ) : (
        <Volume2 className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
};
