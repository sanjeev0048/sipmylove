import React, { useState, useRef } from 'react';
import { Sparkles, Heart } from 'lucide-react';

const ROSE_IMAGE_SRC = '/images/romantic-rose.jpg';

const RomanticRose3DKeepsake = ({
  title = 'Eternal Satin Rose',
  subtitle = 'I Love You ❤️',
  variant = 'modal',
  className = '',
}) => {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });
  const [imgError, setImgError] = useState(false);

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

    const rotateY = (x - 0.5) * 18;
    const rotateX = (0.5 - y) * 18;

    setTilt({
      rotateX,
      rotateY,
      glareX: x * 100,
      glareY: y * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });
  };

  const sizeClasses =
    variant === 'compact'
      ? 'h-40 sm:h-44'
      : variant === 'feature'
        ? 'h-56 sm:h-64'
        : 'h-52 sm:h-60';

  return (
    <div
      className={`relative flex items-center justify-center p-2 sm:p-3 select-none ${className}`}
      style={{ perspective: '1100px' }}
    >
      {/* Ambient Rose-Gold Aura */}
      <div
        aria-hidden="true"
        className="absolute inset-3 rounded-3xl bg-gradient-to-tr from-rose-500/30 via-amber-300/25 to-pink-500/30 blur-xl pointer-events-none transition-opacity duration-500"
        style={{ opacity: tilt.active ? 0.95 : 0.65 }}
      />

      {/* Interactive 3D Tilting Frame */}
      <div
        ref={cardRef}
        onMouseMove={handlePointerMove}
        onMouseLeave={handlePointerLeave}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerLeave}
        className={`relative w-full ${sizeClasses} rounded-2xl overflow-hidden border border-amber-200/70 shadow-2xl shadow-rose-900/25 bg-gradient-to-b from-rose-950 via-rose-900 to-black transition-transform ease-out cursor-grab active:cursor-grabbing`}
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale(${tilt.active ? 1.025 : 1})`,
          transitionDuration: tilt.active ? '80ms' : '450ms',
        }}
      >
        {!imgError ? (
          <img
            src={ROSE_IMAGE_SRC}
            alt={title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-500"
            style={{
              transform: `scale(1.06) translate3d(${tilt.rotateY * -0.4}px, ${tilt.rotateX * 0.4}px, 0)`,
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-rose-900 via-rose-950 to-black text-rose-100 p-4 text-center">
            <span className="text-5xl animate-float-slow">🌹</span>
            <p className="mt-2 text-xs font-serif italic text-amber-200">{subtitle}</p>
          </div>
        )}

        {/* Dynamic Specular Light Sheen */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 0.45 : 0.18,
            background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 240, 210, 0.55) 0%, rgba(255, 192, 203, 0.15) 35%, transparent 70%)`,
          }}
        />

        {/* Subtle Inner Rose-Gold Rim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-amber-200/40 pointer-events-none"
        />

        {/* Floating Sparkle Accents */}
        <Sparkles
          className="absolute top-3 right-3 w-4 h-4 text-amber-200 drop-shadow animate-sparkle-pulse pointer-events-none"
          style={{ transform: 'translateZ(24px)' }}
        />

        {/* Bottom 3D Floating Caption Pill */}
        <div
          className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-black/55 backdrop-blur-md border border-amber-200/35 text-white shadow-lg pointer-events-none"
          style={{ transform: 'translateZ(28px)' }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 shrink-0" />
            <span className="text-[11px] font-bold tracking-wide truncate text-amber-100">
              {title}
            </span>
          </div>
          <span className="text-[10px] font-serif italic text-pink-200 shrink-0">
            {subtitle}
          </span>
        </div>
      </div>
    </div>
  );
};

export default RomanticRose3DKeepsake;
