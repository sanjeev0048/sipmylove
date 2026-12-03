import React from 'react';
import { Award } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const CelebrationModal = () => {
  const { showCelebration, setShowCelebration } = useApp();
  if (!showCelebration) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-rose-950/40 backdrop-blur-md animate-fade-in">
      <div className="bg-gradient-to-b from-white via-rose-50 to-pink-100 max-md:from-[#1f0c24] max-md:via-[#2a0f2e] max-md:to-[#16081a] max-w-md w-full max-h-[90vh] overflow-y-auto rounded-3xl max-md:rounded-[28px] p-5 sm:p-8 border-2 border-rose-200 max-md:border-pink-400/30 shadow-2xl max-md:shadow-[0_20px_50px_rgba(244,63,94,0.4)] text-center relative transform animate-scale-up">
        <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-tr from-rose-500 to-pink-400 rounded-full flex items-center justify-center shadow-lg shadow-rose-300 animate-bounce">
          <Award className="w-10 h-10 text-white" />
        </div>
        <h3 className="text-2xl font-black text-rose-900 max-md:text-rose-50 font-serif mb-2">Goal Accomplished! 🎉</h3>
        <p className="text-sm text-rose-700 max-md:text-pink-100/85 leading-relaxed mb-6">
          You reached your daily hydration goal! Your body is glowing, healthy, and your boyfriend is so proud of you! ❤️
        </p>
        <button
          onClick={() => setShowCelebration(false)}
          className="w-full py-3.5 bg-gradient-to-r from-rose-500 to-pink-500 max-md:to-fuchsia-500 text-white font-bold text-sm rounded-full md:rounded-2xl shadow-lg shadow-rose-300/80 max-md:shadow-[0_10px_28px_rgba(244,63,94,0.45)] hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          Thank You, My Love 💕
        </button>
      </div>
    </div>
  );
};

export default CelebrationModal;
