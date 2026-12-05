import { useEffect } from 'react';
import { MapPin, ArrowRight } from 'lucide-react';

export default function SplashScreen({ isLoggedIn = false, onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="splash-screen bolt-splash-shell" onClick={onFinish}>
      {/* Top-Right Floating Location / Super App Pill (Bolt Food Reference) */}
      <div className="bolt-top-pin" aria-hidden="true">
        <MapPin size={16} strokeWidth={2.5} />
      </div>

      {/* Subtle Sky-Blue Atmospheric Glow */}
      <div className="bolt-sky-glow" aria-hidden="true" />

      {/* Centered AI 3D Superman Illustration */}
      <div className="bolt-hero-artwork-wrap">
        <img
          src="/images/zu-superman-splash.jpg"
          alt="zu online Super App Hero"
          className="bolt-hero-artwork"
        />
      </div>

      {/* Upper-Center Bold Brand Title (Mirrors Bolt Food Layout) */}
      <div className="bolt-brand-header">
        <h1 className="bolt-brand-title">
          zu <span>online</span>
        </h1>
        <p className="bolt-brand-tagline">All Services • Super App</p>
      </div>

      {/* Bottom Progress & Quick Continue */}
      <div className="bolt-bottom-bar" onClick={(e) => e.stopPropagation()}>
        <div className="splash-progress-track">
          <div className="splash-progress-bar" />
        </div>
        <button type="button" className="splash-skip-btn" onClick={onFinish}>
          {isLoggedIn ? 'Enter Home' : 'Login / Register'} <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
