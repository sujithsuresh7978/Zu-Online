import { useEffect } from 'react';
import { Zap } from 'lucide-react';

export default function SplashScreen({ isLoggedIn = false, onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2600);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="splash-screen">
      {/* Dynamic Diagonal Speed Streaks */}
      <div className="splash-speed-bg" aria-hidden="true">
        <div className="speed-streak" style={{ top: '16%', width: '48%', animationDelay: '0s' }} />
        <div className="speed-streak" style={{ top: '34%', width: '62%', animationDelay: '0.3s' }} />
        <div className="speed-streak" style={{ top: '58%', width: '42%', animationDelay: '0.6s' }} />
        <div className="speed-streak" style={{ top: '76%', width: '54%', animationDelay: '0.9s' }} />
        <div className="speed-streak" style={{ top: '88%', width: '38%', animationDelay: '1.2s' }} />
      </div>

      <div className="splash-content">
        {/* Superman-Style Flying Delivery Hero */}
        <div className="superman-stage">
          <div className="superman-aura" />
          <div className="superman-flyer">
            <svg
              width="124"
              height="124"
              viewBox="0 0 120 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="zu online flying superhero delivery"
            >
              {/* Flowing Golden-Red/Yellow Superhero Cape */}
              <path
                d="M10 66 C26 44, 52 40, 74 52 L42 86 C26 84, 15 76, 10 66 Z"
                fill="#FACC15"
              />
              <path
                d="M14 64 C28 48, 48 45, 66 53 L40 78 C27 77, 18 71, 14 64 Z"
                fill="#FEF08A"
              />
              {/* Superhero Body & Forward Arm Pose */}
              <path
                d="M44 58 L72 46 L86 38 L92 44 L76 58 L54 68 Z"
                fill="#0284C7"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Hero Head & Helmet Visor */}
              <circle cx="80" cy="40" r="10" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.5" />
              <path d="M77 37 H88 L85 43 H77 Z" fill="#38BDF8" />
              {/* Flying Express Food Box with Lightning Emblem */}
              <rect
                x="48"
                y="56"
                width="36"
                height="28"
                rx="7"
                fill="#FFFFFF"
                stroke="#0369A1"
                strokeWidth="3"
              />
              <path
                d="M67 61 L59 71 H65 L63 79 L73 68 H67 L67 61 Z"
                fill="#0EA5E9"
              />
              {/* Sonic Wind Trails */}
              <path
                d="M8 44 H32 M4 56 H24 M12 88 H34"
                stroke="#BAE6FD"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <h1 className="splash-brand">
          zu <span>online</span>
        </h1>

        <p className="splash-thought">
          <Zap size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          “Faster Than Hunger — Delivered at Superhero Speed!”
        </p>
        <p className="splash-sub">
          Modern Sky-Blue Super App • Food, Delivery & Everyday Services
        </p>

        <div className="splash-progress-track">
          <div className="splash-progress-bar" />
        </div>

        <button type="button" className="splash-skip-btn" onClick={onFinish}>
          {isLoggedIn ? 'Enter zu online →' : 'Continue to Login →'}
        </button>
      </div>
    </div>
  );
}
