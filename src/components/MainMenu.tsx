import { motion } from "motion/react";
import { Mic, Play, Wind, Info } from "lucide-react";
import { useMicrophone } from "../hooks/useMicrophone";

export function MainMenu({ onPlay, requestMic, isMicReady, micError }: { 
    onPlay: () => void, 
    requestMic: () => Promise<void>,
    isMicReady: boolean,
    micError: string | null
}) {
  return (
    <div className="relative w-full h-full bg-slate-950 flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Animated pure CSS background magic */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-[128px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[128px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 flex flex-col items-center max-w-sm w-full"
      >
        <motion.div 
            animate={{ 
                y: [0, -10, 0],
            }}
            transition={{ 
                repeat: Infinity, 
                duration: 4,
                ease: "easeInOut"
            }}
            className="w-24 h-24 rounded-full bg-gradient-to-tr from-teal-400 to-indigo-400 p-1 mb-8 shadow-[0_0_60px_-15px_rgba(45,212,191,0.6)]"
        >
            <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center">
                <Wind size={40} className="text-teal-300" strokeWidth={1.5} />
            </div>
        </motion.div>

        <h1 className="text-5xl font-light text-white mb-3 tracking-wide font-sans text-center text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
            风之灵
        </h1>
        <p className="text-slate-400 text-center mb-12 flex flex-col gap-1 items-center leading-relaxed">
            <span>用你的呼吸控制精灵的飞行。</span>
            <span>轻轻吹气让它上升，放松让它下落。</span>
        </p>

        {micError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 text-sm text-center">
                {micError}
                <br/> 请允许访问麦克风以进行游戏。
            </div>
        )}

        {!isMicReady ? (
            <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={requestMic}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 py-4 px-8 rounded-2xl font-semibold text-lg transition-colors shadow-xl"
            >
                <Mic size={20} /> 允许使用麦克风
            </motion.button>
        ) : (
            <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.95 }}
                onClick={onPlay}
                className="w-full flex items-center justify-center gap-3 bg-teal-500 hover:bg-teal-400 text-slate-950 py-4 px-8 rounded-2xl font-semibold text-lg transition-colors shadow-[0_0_40px_-10px_rgba(20,184,166,0.6)]"
            >
                <Play size={20} className="fill-slate-950" /> 开始游戏
            </motion.button>
        )}

        <div className="mt-12 flex items-center gap-2 text-slate-500 text-sm">
            <Info size={16} />
            <span>建议在安静的环境下游玩体验最佳。</span>
        </div>
      </motion.div>
    </div>
  );
}
