import { useRef, useCallback } from 'react';

// Simple audio implementation since use-sound might have issues in this environment
export const useAudio = () => {
  const audioContext = useRef<AudioContext | null>(null);

  const initializeAudioContext = useCallback(() => {
    if (!audioContext.current) {
      audioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContext.current;
  }, []);

  const playBeep = useCallback((frequency: number = 440, duration: number = 200, type: OscillatorType = 'sine') => {
    try {
      const ctx = initializeAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = type;

      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration / 1000);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration / 1000);
    } catch (error) {
      console.warn('Audio playback failed:', error);
    }
  }, [initializeAudioContext]);

  const playClick = useCallback(() => {
    playBeep(800, 100, 'square');
  }, [playBeep]);

  const playSuccess = useCallback(() => {
    // Play a pleasant chord progression
    playBeep(523, 150, 'sine'); // C
    setTimeout(() => playBeep(659, 150, 'sine'), 50); // E
    setTimeout(() => playBeep(784, 200, 'sine'), 100); // G
  }, [playBeep]);

  const playError = useCallback(() => {
    playBeep(200, 300, 'sawtooth');
  }, [playBeep]);

  const playRoundStart = useCallback(() => {
    playBeep(440, 200, 'sine');
    setTimeout(() => playBeep(554, 200, 'sine'), 200);
    setTimeout(() => playBeep(659, 300, 'sine'), 400);
  }, [playBeep]);

  const playRoundEnd = useCallback(() => {
    // Simple descending melody
    playBeep(659, 150, 'sine');
    setTimeout(() => playBeep(554, 150, 'sine'), 150);
    setTimeout(() => playBeep(440, 200, 'sine'), 300);
  }, [playBeep]);

  const playGameEnd = useCallback(() => {
    // Victory fanfare
    playBeep(523, 200, 'sine'); // C
    setTimeout(() => playBeep(659, 200, 'sine'), 100); // E
    setTimeout(() => playBeep(784, 200, 'sine'), 200); // G
    setTimeout(() => playBeep(1047, 400, 'sine'), 300); // C (higher)
  }, [playBeep]);

  return {
    playClick,
    playSuccess,
    playError,
    playRoundStart,
    playRoundEnd,
    playGameEnd,
  };
};

export default useAudio;
