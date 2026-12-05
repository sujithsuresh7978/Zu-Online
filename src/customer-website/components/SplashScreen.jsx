import { useEffect } from 'react';
import { Zap } from 'lucide-react';

export default function SplashScreen({ onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="splash-screen">
      {/* Animated Speed Lines */}
      <div className="splash-speed-bg" aria-hidden="true">
        <div className="speed-streak" style={{ top: '22%', width: '42%', animationDelay: '0s' }} />
        <div className="speed-streak" style={{ top: '44%', width: '55%', animationDelay: '0.4s' }} />
        <div className="speed-streak" style={{ top: '68%', width: '36%', animationDelay: '0.8s' }} />
        <div className="speed-streak" style={{ top: '82%', width: '48%', animationDelay: '1.2s' }} />
      </div>

      <div className="splash-content">
        {/* Custom Superhero Delivery Mascot SVG */}
        <div className="hero-fly-wrapper">
          <svg
            width="92"
            height="92"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="zu online superhero delivery icon"
          >
            {/* Flying Superhero Cape */}
            <path
              d="M14 58 C24 38, 46 36, 62 48 L36 74 C24 72, 16 66, 14 58 Z"
              fill="#FEF08A"
            />
            {/* Express Delivery Box */}
            <rect
              x="44"
              y="38"
              width="34"
              height="28"
              rx="7"
              fill="#FFFFFF"
              stroke="#0369A1"
              strokeWidth="3"
            />
            {/* Hot Food Steam */}
            <path
              d="M54 31 C54 26, 58 26, 58 22"
              stroke="#FEF08A"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M65 31 C65 26, 69 26, 69 22"
              stroke="#FEF08A"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Superhero Lightning Emblem on Box */}
            <path
              d="M63 44 L55 54 H61 L59 61 L68 51 H62 L63 44 Z"
              fill="#0EA5E9"
            />
            {/* Speed Trail */}
            <path
              d="M12 46 H30 M8 56 H24"
              stroke="#BAE6FD"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1 className="splash-brand">
          zu <span>online</span>
        </h1>

        <p className="splash-thought">
          <Zap size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          “Superhero Speed for Your Cravings — Fresh, Hot & Right on Time!”
        </p>
        <p className="splash-sub">
          Everything you need in one Sky-Blue super app
        </p>

        <div className="splash-progress-track">
          <div className="splash-progress-bar" />
        </div>

        <button type="button" className="splash-skip-btn" onClick={onFinish}>
          Continue to Login →
        </button>
      </div>
    </div>
  );
}
