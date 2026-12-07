import { useEffect, useId, useState } from 'react';
import {
  getActiveSpeechId,
  isSpeechSupported,
  speakTelugu,
  subscribeSpeechState,
} from '../utils/teluguSpeech';
import { FARMER_VISUALS } from '../utils/farmerVisuals';

function SoundBars({ active }) {
  return (
    <span aria-hidden="true" className="inline-flex h-4 items-end gap-0.5 shrink-0">
      <span
        className={`w-1 rounded-full transition-all ${
          active ? 'h-4 animate-pulse bg-slate-950' : 'h-2.5 bg-current'
        }`}
      />
      <span
        className={`w-1 rounded-full transition-all ${
          active ? 'h-2.5 animate-pulse bg-slate-950' : 'h-4 bg-current'
        }`}
      />
      <span
        className={`w-1 rounded-full transition-all ${
          active ? 'h-3.5 animate-pulse bg-slate-950' : 'h-3 bg-current'
        }`}
      />
    </span>
  );
}

/**
 * Large, accessible voice button that reads Telugu guidance aloud without generic icons.
 */
export function TeluguVoiceButton({
  speechId,
  text,
  label = 'వినండి • Listen',
  stopLabel = 'ఆపండి • Stop',
  compact = false,
  className = '',
}) {
  const autoId = useId();
  const id = speechId || autoId;
  const [activeId, setActiveId] = useState(() => getActiveSpeechId());
  const supported = isSpeechSupported();

  useEffect(() => {
    return subscribeSpeechState(setActiveId);
  }, []);

  const isPlaying = activeId === id;

  if (!supported) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        speakTelugu(id, text);
      }}
      aria-label={isPlaying ? 'Stop Telugu voice guide' : 'Play Telugu voice guide'}
      title={isPlaying ? 'ఆపండి (Stop)' : 'తెలుగులో వినండి (Listen in Telugu)'}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition cursor-pointer ${
        compact ? 'min-h-[40px] px-3 py-2 text-xs' : 'min-h-[48px] px-4 py-2.5 text-sm'
      } ${
        isPlaying
          ? 'bg-amber-500 text-slate-950 shadow-sm hover:bg-amber-400'
          : 'border-2 border-green-700 bg-green-50 text-green-900 hover:bg-green-100'
      } ${className}`}
    >
      <SoundBars active={isPlaying} />
      <span>{isPlaying ? stopLabel : label}</span>
    </button>
  );
}

/**
 * Friendly top-of-page voice explanation bar for farmers with photographic visual cue.
 */
export function PageVoiceBanner({
  speechId,
  titleTe,
  titleEn,
  voiceText,
}) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-green-200 bg-green-50/80 p-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <img
          src={FARMER_VISUALS.helpSupport.src}
          alt={FARMER_VISUALS.helpSupport.alt}
          className="h-12 w-16 shrink-0 rounded-xl border border-green-200 object-cover shadow-xs"
        />
        <div>
          <p className="text-sm font-extrabold text-green-950">{titleTe}</p>
          <p className="text-xs font-semibold text-green-800">{titleEn}</p>
        </div>
      </div>

      <TeluguVoiceButton
        speechId={speechId}
        text={voiceText}
        label="తెలుగులో వినండి • Listen"
        stopLabel="ఆపండి • Stop"
      />
    </div>
  );
}

export default TeluguVoiceButton;
