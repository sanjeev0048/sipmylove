import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import ThreeBloomingRoseCanvas from '../three/ThreeBloomingRoseCanvas';
import ThreeGiftBox from '../three/ThreeGiftBox';
import RomanticRose3DKeepsake from '../three/RomanticRose3DKeepsake';

const RewardUnlockModal = () => {
  const { activeRewardModal, setActiveRewardModal } = useApp();
  const [roseView, setRoseView] = useState('keepsake');
  const [giftOpened, setGiftOpened] = useState(false);

  useEffect(() => {
    setRoseView('keepsake');
    setGiftOpened(false);
  }, [activeRewardModal]);

  if (!activeRewardModal) return null;

  const renderReward3DContent = () => {
    switch (activeRewardModal.type) {
      case 'rose':
        return (
          <div className="space-y-2 p-2">
            <div className="inline-flex flex-wrap justify-center items-center gap-1 p-1 rounded-full bg-rose-100/80 border border-rose-200 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setRoseView('keepsake')}
                className={`px-2.5 sm:px-3 py-1 rounded-full transition-all ${
                  roseView === 'keepsake'
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                    : 'text-rose-700 hover:text-rose-900'
                }`}
              >
                🌹 3D Keepsake
              </button>
              <button
                type="button"
                onClick={() => setRoseView('canvas')}
                className={`px-2.5 sm:px-3 py-1 rounded-full transition-all ${
                  roseView === 'canvas'
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                    : 'text-rose-700 hover:text-rose-900'
                }`}
              >
                ✨ 3D Blooming Rose
              </button>
            </div>
            {roseView === 'keepsake' ? (
              <RomanticRose3DKeepsake
                title={activeRewardModal.name || 'Eternal Satin Rose'}
                subtitle="I Love You ❤️"
                variant="modal"
              />
            ) : (
              <ThreeBloomingRoseCanvas />
            )}
          </div>
        );
      case 'chest':
      case 'gift':
        return (
          <div className="space-y-3 p-2">
            <ThreeGiftBox onOpenMessage={() => setGiftOpened(true)} />
            {giftOpened && (
              <div className="animate-fade-in">
                <RomanticRose3DKeepsake
                  title={activeRewardModal.name || 'Gift Rose Keepsake'}
                  subtitle="With All My Love ❤️"
                  variant="compact"
                />
              </div>
            )}
          </div>
        );
      case 'kiss':
        return (
          <div className="flex flex-col items-center justify-center p-6 space-y-3">
            <div className="w-24 h-24 rounded-full bg-rose-500 text-white flex items-center justify-center text-5xl shadow-xl shadow-rose-300 animate-bounce">
              💋
            </div>
            <p className="text-xs text-rose-500 font-bold">Virtual Kiss Delivered with Warmth ❤️</p>
          </div>
        );
      case 'hug':
        return (
          <div className="flex flex-col items-center justify-center p-6 space-y-3">
            <div className="w-24 h-24 rounded-full bg-pink-400 text-white flex items-center justify-center text-5xl shadow-xl shadow-pink-200 animate-pulse">
              🤗
            </div>
            <p className="text-xs text-rose-500 font-bold">Warm Hug Wrapped Around You!</p>
          </div>
        );
      case 'letter':
        return (
          <div className="flex flex-col items-center justify-center p-6 space-y-3">
            <div className="w-24 h-24 rounded-full bg-rose-400 text-white flex items-center justify-center text-5xl shadow-xl shadow-rose-200">
              💌
            </div>
            <p className="text-xs text-rose-500 font-bold">Handwritten Love Note</p>
          </div>
        );
      case 'smile':
      default:
        return (
          <div className="flex flex-col items-center justify-center p-6 space-y-3">
            <div className="w-24 h-24 rounded-full bg-amber-400 text-white flex items-center justify-center text-5xl shadow-xl shadow-amber-200 animate-bounce">
              😊
            </div>
            <p className="text-xs text-amber-700 font-bold">A Sweet Smile Unlocked</p>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-rose-950/50 backdrop-blur-md animate-fade-in">
      <div className="bg-gradient-to-b from-white via-rose-50 to-pink-100 max-md:from-[#1f0c24] max-md:via-[#2a0f2e] max-md:to-[#16081a] max-w-md w-full max-h-[90vh] overflow-y-auto rounded-3xl max-md:rounded-[28px] p-5 sm:p-8 border-2 border-rose-300 max-md:border-pink-400/30 shadow-2xl max-md:shadow-[0_20px_50px_rgba(244,63,94,0.4)] text-center relative transform animate-scale-up space-y-3 sm:space-y-4">
        <span className="inline-block text-xs uppercase font-extrabold tracking-widest text-rose-600 bg-white/80 max-md:bg-white/10 max-md:text-pink-200 max-md:border-pink-300/25 px-3 py-1 rounded-full border border-rose-200">
          ✨ Romantic Reward Unlocked! ✨
        </span>

        <h3 className="text-2xl font-black text-rose-950 max-md:text-rose-50 font-serif">
          {activeRewardModal.name}
        </h3>

        {/* 3D Visual Rendering */}
        <div className="bg-white/70 max-md:bg-white/[0.06] rounded-2xl max-md:rounded-[22px] border border-rose-200 max-md:border-pink-300/20 overflow-hidden shadow-inner">
          {renderReward3DContent()}
        </div>

        <p className="text-sm text-rose-800 max-md:text-pink-100/90 font-serif italic leading-relaxed px-2">
          "{activeRewardModal.text}"
        </p>

        <button
          onClick={() => setActiveRewardModal(null)}
          className="w-full py-3.5 bg-gradient-to-r from-rose-500 to-pink-500 max-md:via-pink-500 max-md:to-fuchsia-500 text-white font-bold text-sm rounded-full md:rounded-2xl shadow-lg shadow-rose-300/80 max-md:shadow-[0_10px_28px_rgba(244,63,94,0.45)] hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          Collect & Keep in My Collection 💕
        </button>
      </div>
    </div>
  );
};

export default RewardUnlockModal;
