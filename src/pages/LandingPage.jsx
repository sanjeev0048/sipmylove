import React, { useState } from 'react';
import { Heart, Sparkles, Eye } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ThreeWaterGlassCanvas from '../components/three/ThreeWaterGlassCanvas';
import ThreeGiftBox from '../components/three/ThreeGiftBox';
import RomanticRose3DKeepsake from '../components/three/RomanticRose3DKeepsake';

const LandingPage = () => {
  const { setCurrentPage, user } = useApp();
  const [openedGiftLetter, setOpenedGiftLetter] = useState(false);

  const handleExplore = () => {
    setCurrentPage(user ? 'dashboard' : 'signup');
  };

  const handleBoyfriendView = () => {
    setCurrentPage(user ? 'dashboard' : 'login');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-between bg-gradient-to-b from-rose-50/50 via-pink-50/30 to-white max-md:from-[#140717] max-md:via-[#200b26] max-md:to-[#0f0612]">
      {/* 3D Cinematic Hero Section */}
      <section className="relative px-4 pt-8 pb-12 sm:pb-16 max-w-6xl mx-auto text-center overflow-hidden">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-rose-200/80 text-rose-600 max-md:bg-white/10 max-md:border-pink-300/25 max-md:text-pink-200 text-xs font-bold tracking-wide shadow-sm mb-4">
          <Sparkles className="w-4 h-4 text-rose-400" />
          <span>Interactive 3D Digital Love Gift</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-slate-800 max-md:text-rose-50 tracking-tight font-serif mb-4 leading-tight">
          Every Sip, <br />
          <span className="bg-gradient-to-r from-rose-600 via-pink-500 to-rose-400 max-md:from-rose-400 max-md:via-pink-300 max-md:to-fuchsia-300 bg-clip-text text-transparent">
            A Little More Love.
          </span>
        </h1>

        <p className="max-w-xl mx-auto text-base sm:text-lg text-rose-900/70 max-md:text-pink-100/75 leading-relaxed mb-6">
          A little reminder that someone wants you happy, healthy and smiling every single day.
        </p>

        {/* Realistic 3D Water Glass Canvas Showcase */}
        <div className="my-2 border border-rose-100 rounded-3xl max-md:rounded-[28px] bg-white/40 max-md:bg-white/[0.06] max-md:border-pink-300/20 max-md:shadow-[0_14px_40px_-10px_rgba(244,63,94,0.3)] backdrop-blur-md shadow-inner overflow-hidden max-w-2xl mx-auto">
          <ThreeWaterGlassCanvas fillPercent={75} heightClass="h-[280px] sm:h-[380px]" />
          <div className="py-2 bg-white/80 border-t border-rose-100 max-md:bg-white/5 max-md:border-pink-300/15 max-md:text-pink-200 text-[11px] font-bold text-rose-500 uppercase tracking-widest">
            ✦ Interactive 3D Crystal Water Glass — Drag to Orbit ✦
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mt-8">
          <button
            onClick={handleExplore}
            className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-rose-500 to-pink-500 max-md:from-rose-500 max-md:via-pink-500 max-md:to-fuchsia-500 text-white font-bold text-base rounded-full md:rounded-2xl shadow-xl shadow-rose-300/60 max-md:shadow-[0_10px_30px_rgba(244,63,94,0.4)] hover:shadow-2xl hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Heart className="w-5 h-5 fill-white" />
            <span>Explore Our Little World ❤️</span>
          </button>
          <button
            onClick={handleBoyfriendView}
            className="w-full sm:w-auto px-8 py-4 bg-white text-rose-700 font-bold text-base rounded-full md:rounded-2xl border border-rose-200 hover:bg-rose-50 max-md:bg-white/10 max-md:text-pink-100 max-md:border-pink-300/25 max-md:hover:bg-white/15 shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <Eye className="w-5 h-5 text-rose-400" />
            <span>Boyfriend Dashboard View</span>
          </button>
        </div>
      </section>

      {/* 3D Interactive Love Gift Feature Section */}
      <section className="py-12 sm:py-16 px-4 bg-gradient-to-r from-pink-50 via-rose-50 to-pink-100 border-t border-b border-rose-100 max-md:from-[#1b0920] max-md:via-[#240d2a] max-md:to-[#17081c] max-md:border-pink-300/15">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-left space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-rose-500 bg-white px-3 py-1 rounded-full border border-rose-200 max-md:bg-white/10 max-md:text-pink-200 max-md:border-pink-300/25">
              Interactive 3D Love Gift Box 🎁
            </span>
            <h2 className="text-3xl font-black text-rose-950 max-md:text-rose-50 font-serif">A Little Love Note</h2>
            <p className="text-sm text-rose-700 max-md:text-pink-100/75 leading-relaxed">
              Every day is a new chance to remind her how special she is. Click the 3D satin gift box on the right to unveil your custom message!
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-md rounded-3xl max-md:rounded-[28px] p-5 sm:p-6 border border-rose-200 max-md:bg-white/[0.07] max-md:border-pink-300/20 max-md:shadow-[0_12px_36px_-10px_rgba(217,70,239,0.3)] shadow-md">
            <ThreeGiftBox onOpenMessage={() => setOpenedGiftLetter(true)} />
            {openedGiftLetter && (
              <div className="mt-4 space-y-3 animate-fade-in">
                <RomanticRose3DKeepsake
                  title="A Rose Inside Your Gift"
                  subtitle="I Love You ❤️"
                  variant="compact"
                />
                <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 text-xs text-rose-900 max-md:bg-white/10 max-md:border-pink-300/20 max-md:text-pink-100 font-serif italic leading-relaxed">
                  "Hey love, this little website is just a reminder that someone wants you to stay healthy, happy and smiling every single day. Every sip matters. Take care of yourself, okay? ❤️"
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Romantic Footer */}
      <footer className="py-8 text-center text-xs text-rose-400 max-md:text-pink-200/60 border-t border-rose-100 max-md:border-pink-300/15">
        <p>Crafted with endless love & care ❤️ SipMyLove © 2026</p>
      </footer>
    </div>
  );
};

export default LandingPage;
