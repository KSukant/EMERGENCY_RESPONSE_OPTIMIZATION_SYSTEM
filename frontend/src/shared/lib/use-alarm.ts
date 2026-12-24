import { useEffect, useState } from 'react';

const KEY = 'eros.muted';

/** Beeps and vibrates while a case is waiting for an answer. */
export function useAlarm(ringing: boolean) {
  const [muted, setMuted] = useState(
    () => window.name.startsWith('eros-') || localStorage.getItem(KEY) === '1',
  );

  useEffect(() => {
    if (!ringing || muted) return;
    let audio: AudioContext | null = null;
    try {
      audio = new AudioContext();
    } catch {
      audio = null;
    }
    const beep = () => {
      // Phones refuse vibration before the first touch; that is not an error worth showing.
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([250, 120, 250]);
      if (!audio) return;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = 880;
      volume.gain.value = 0.12;
      tone.connect(volume).connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime + 0.25);
    };
    beep();
    const id = setInterval(beep, 1500);
    return () => {
      clearInterval(id);
      void audio?.close();
    };
  }, [ringing, muted]);

  const toggle = () => {
    localStorage.setItem(KEY, muted ? '0' : '1');
    setMuted(!muted);
  };
  return { muted, toggle };
}
