import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/GameEngine';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCcw, Home } from 'lucide-react';

interface GameCanvasProps {
  volumeRef: React.MutableRefObject<number>;
  onMenu: () => void;
}

export function GameCanvas({ volumeRef, onMenu }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [isGameOver, setIsGameOver] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    
    // Initialize GameEngine
    const engine = new GameEngine(
      canvasRef.current,
      volumeRef,
      setScore,
      setLevel,
      () => setIsGameOver(true)
    );
    engineRef.current = engine;

    return () => {
      engine.stop();
    };
  }, []);

  const handleRestart = () => {
    setIsGameOver(false);
    if (engineRef.current) {
        engineRef.current.reset();
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      <canvas 
        ref={canvasRef} 
        className="block w-full h-full touch-none"
      />
      
      {/* HUD Background Gradient for text visibility */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />

      {/* HUD */}
      {!isGameOver && (
        <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none text-white">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold tracking-widest text-white/70 uppercase">分数</span>
            <motion.span 
              key={score}
              initial={{ scale: 1.5, color: '#fef08a' }}
              animate={{ scale: 1, color: '#ffffff' }}
              className="text-4xl font-light font-mono"
            >
              {score}
            </motion.span>
          </div>
          
          <div className="flex flex-col items-end gap-1">
            <span className="text-sm font-semibold tracking-widest text-white/70 uppercase">难度关卡</span>
            <motion.span 
               key={level}
               initial={{ y: -10, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               className="text-2xl font-light font-sans text-teal-300"
            >
              {level}
            </motion.span>
          </div>
        </div>
      )}

      {/* Mic indicator */}
      {!isGameOver && (
        <div className="absolute bottom-6 right-6 w-12 h-32 bg-black/40 backdrop-blur-md rounded-full border border-white/10 p-2 flex flex-col justify-end overflow-hidden pb-3">
            <div className="w-full bg-teal-400 rounded-full transition-all duration-100 ease-out origin-bottom" style={{
                height: `${Math.max(10, volumeRef.current * 100)}%`,
                opacity: 0.5 + (volumeRef.current * 0.5)
            }} />
        </div>
      )}

      {/* Game Over Modal */}
      <AnimatePresence>
        {isGameOver && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 z-50"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-slate-900/90 border border-white/10 p-8 rounded-3xl shadow-2xl flex flex-col items-center max-w-sm w-full"
            >
              <h2 className="text-3xl font-light text-white mb-2 tracking-wide font-sans">风停了</h2>
              <p className="text-slate-400 mb-8 text-center text-sm">
                精灵需要稍作休息，你的旅程很棒。
              </p>
              
              <div className="flex gap-12 mb-10 w-full justify-center">
                <div className="flex flex-col items-center">
                    <span className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-1">得分</span>
                    <span className="text-5xl font-light text-teal-300 font-mono">{score}</span>
                </div>
                <div className="flex flex-col items-center">
                    <span className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-1">关卡</span>
                    <span className="text-5xl font-light text-purple-300 font-mono">{level}</span>
                </div>
              </div>

              <div className="flex gap-4 w-full">
                <button 
                  onClick={onMenu}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                  <Home size={18} /> 主菜单
                </button>
                <button 
                  onClick={handleRestart}
                  className="flex-[2] flex items-center justify-center gap-2 py-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-medium transition-colors"
                >
                  <RefreshCcw size={18} /> 再玩一次
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
