import { useState, useRef, useCallback } from 'react';

export function useMicrophone() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Using a ref for the volume so the animation loop can read it without triggering re-renders
  const volumeRef = useRef(0);
  const reqRef = useRef<number>(0);

  const requestAccess = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;
      
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5;
      analyserRef.current = analyser;
      
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      
      setIsReady(true);
      setError(null);
      startPolling();
    } catch (err: any) {
      console.error("Microphone access error:", err);
      setError(err.message || 'Microphone access denied');
      setIsReady(false);
    }
  }, []);

  const startPolling = () => {
    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    
    const update = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      // Focus on lower frequencies (0 to ~1kHz) where blowing/wind noise is most prominent
      const scanLength = Math.floor(dataArray.length / 3); 
      for (let i = 0; i < scanLength; i++) {
        sum += dataArray[i];
      }
      const avg = sum / scanLength;
      
      // Normalize to a 0-1 range. Tweak these thresholds based on testing.
      // Usually ambient noise gives low values. Blowing creates values > 100
      let normalized = (avg - 15) / 100;
      
      if (normalized < 0) normalized = 0;
      if (normalized > 1) normalized = 1;
      
      volumeRef.current = normalized;
      
      reqRef.current = requestAnimationFrame(update);
    };
    update();
  };

  const stop = useCallback(() => {
    cancelAnimationFrame(reqRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
    }
    setIsReady(false);
    volumeRef.current = 0;
  }, []);

  return { isReady, error, requestAccess, stop, volumeRef };
}
