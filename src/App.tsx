import { useState } from 'react';
import { MainMenu } from './components/MainMenu';
import { GameCanvas } from './components/GameCanvas';
import { useMicrophone } from './hooks/useMicrophone';

export default function App() {
  const [gameState, setGameState] = useState<'menu' | 'playing'>('menu');
  const { isReady, error, requestAccess, stop, volumeRef } = useMicrophone();

  const handlePlayStatus = () => {
    setGameState('playing');
  };

  const handleMenuReset = () => {
    setGameState('menu');
    // We could stop the mic here but it's okay to keep it warm for quick replays
  };

  return (
    <div className="w-full h-screen bg-slate-950 font-sans overflow-hidden select-none">
      {gameState === 'menu' && (
        <MainMenu 
          onPlay={handlePlayStatus} 
          requestMic={requestAccess}
          isMicReady={isReady}
          micError={error}
        />
      )}
      {gameState === 'playing' && (
        <GameCanvas 
          volumeRef={volumeRef}
          onMenu={handleMenuReset}
        />
      )}
    </div>
  );
}
