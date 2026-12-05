import { useEffect } from 'react';
import { Zap, Sparkles } from 'lucide-react';

export default function SplashScreen({ isLoggedIn = false, onFinish }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="splash-screen">
      {/* Anime Manga Diagonal Speed Lines */}
      <div className="splash-speed-bg" aria-hidden="true">
        <div className="speed-streak" style={{ top: '10%', width: '58%', animationDelay: '0s' }} />
        <div className="speed-streak" style={{ top: '22%', width: '44%', animationDelay: '0.25s' }} />
        <div className="speed-streak" style={{ top: '38%', width: '70%', animationDelay: '0.45s' }} />
        <div className="speed-streak" style={{ top: '54%', width: '48%', animationDelay: '0.7s' }} />
        <div className="speed-streak" style={{ top: '70%', width: '64%', animationDelay: '0.95s' }} />
        <div className="speed-streak" style={{ top: '86%', width: '52%', animationDelay: '1.15s' }} />
      </div>

      {/* Floating Sky Clouds */}
      <div className="anime-cloud c1" aria-hidden="true" />
      <div className="anime-cloud c2" aria-hidden="true" />

      <div className="splash-content">
        <div className="anime-badge-pill">
          <Sparkles size={13} /> SKY-SPEED SUPER APP • v1.2.0
        </div>

        {/* Anime / Superman Flying Hero Stage */}
        <div className="superman-stage anime-stage">
          <div className="superman-aura" />
          <div className="anime-shockwave" />
          <div className="anime-shockwave delay" />
          <div className="superman-flyer">
            <svg
              width="164"
              height="148"
              viewBox="0 0 180 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="zu online anime superhero delivery"
            >
              <defs>
                <linearGradient id="capeGrad" x1="12" y1="62" x2="105" y2="115" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FACC15" />
                  <stop offset="55%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#EF4444" />
                </linearGradient>
                <linearGradient id="suitGrad" x1="60" y1="54" x2="145" y2="105" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
              </defs>

              {/* Sonic Boom Speed Ring Behind Hero */}
              <ellipse
                cx="52"
                cy="92"
                rx="22"
                ry="42"
                transform="rotate(-18 52 92)"
                stroke="#BAE6FD"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                opacity="0.7"
              />

              {/* Dramatic Flowing Anime Cape */}
              <path
                d="M12 86 C32 54, 68 48, 108 66 C86 84, 72 96, 52 114 C32 108, 20 98, 12 86 Z"
                fill="url(#capeGrad)"
              />
              <path
                d="M24 85 C42 63, 68 58, 96 68 C78 82, 66 90, 50 103 C38 99, 30 92, 24 85 Z"
                fill="#FEF08A"
                opacity="0.45"
              />

              {/* Anime Hero Torso + Forward Punch/Flight Pose */}
              <path
                d="M66 82 L106 58 L148 44 L156 54 L120 76 L92 98 Z"
                fill="url(#suitGrad)"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Trailing Legs in Dynamic Flight */}
              <path
                d="M66 82 L36 102 L44 110 L76 92 Z"
                fill="#0369A1"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Yellow Hero Belt / Trim */}
              <path d="M80 74 L94 90" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />

              {/* Anime Head & Spiky Wind-Swept Hair + Glowing Visor */}
              <path
                d="M114 34 L126 24 L124 35 L136 29 L131 41 L115 44 Z"
                fill="#0F172A"
              />
              <circle cx="122" cy="46" r="13" fill="#FFFFFF" stroke="#0369A1" strokeWidth="3" />
              <path d="M118 42 H134 L129 50 H118 Z" fill="#38BDF8" />
              <circle cx="127" cy="46" r="2" fill="#FFFFFF" />

              {/* Glowing Z-Crest Express Delivery Box */}
              <rect
                x="78"
                y="78"
                width="46"
                height="36"
                rx="9"
                fill="#FFFFFF"
                stroke="#0369A1"
                strokeWidth="3"
              />
              <path
                d="M104 84 L93 97 H101 L98 109 L111 94 H103 L104 84 Z"
                fill="#0EA5E9"
              />

              {/* Supersonic Wind Trails */}
              <path
                d="M8 54 H42 M4 72 H30 M16 122 H56"
                stroke="#E0F2FE"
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
          {isLoggedIn ? 'Enter Home →' : 'Continue to Login →'}
        </button>
      </div>
    </div>
  );
}
