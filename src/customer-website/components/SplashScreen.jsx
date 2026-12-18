import { useEffect } from 'react';
import { MapPin, Sparkles } from 'lucide-react';

export default function SplashScreen({ isLoggedIn = false, onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2700);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="splash-screen bolt-splash-shell" onClick={onFinish}>
      {/* Top-Right Translucent Glass Location Pin */}
      <div className="bolt-top-pin" aria-hidden="true">
        <MapPin size={15} strokeWidth={2.2} />
      </div>

      {/* Subtle Sky-Blue Atmospheric Glow */}
      <div className="bolt-sky-glow" aria-hidden="true" />

      {/* Centered AI 3D Superman Illustration with subtle Ken Burns animation */}
      <div className="bolt-hero-artwork-wrap">
        <img
          src="/images/zu-superman-splash.jpg"
          alt="zu online Super App Hero"
          className="bolt-hero-artwork brand-ken-burns"
        />
      </div>

      {/* Upper-Center Flagship Brand Lockup */}
      <div className="bolt-brand-header">
        <div className="brand-super-pill">
          <Sparkles size={11} />
          <span>SUPER APP</span>
        </div>
        <h1 className="bolt-brand-title">
          zu <span>online</span>
        </h1>
        <p className="bolt-brand-tagline">FOOD • FRESH • EVERYTHING FAST</p>
      </div>

      {/* Bottom Modern iPhone Liquid-Glass CTA Pill (No Arrow, Moving Sheen) */}
      <div className="bolt-bottom-bar" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="splash-iphone-glass" onClick={onFinish}>
          <span className="glass-sheen-bar" aria-hidden="true" />
          <span className="glass-live-beacon" aria-hidden="true" />
          <span>{isLoggedIn ? 'Enter zu online' : 'Get Started'}</span>
        </button>
        <div className="splash-powered-sub">Instant Delivery Across Town</div>
      </div>
    </div>
  );
}
