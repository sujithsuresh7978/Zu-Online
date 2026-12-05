import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Gift, Sparkles, ArrowLeft } from 'lucide-react';

const REWARDS = [
  { label: '50% OFF Coupon: ZU50', code: 'ZU50', bonus: 0 },
  { label: 'Flat €2 OFF: SAVE2', code: 'SAVE2', bonus: 0 },
  { label: 'Free Delivery: FREEDEL', code: 'FREEDEL', bonus: 0 },
  { label: '+€1.50 Wallet Bonus!', code: '', bonus: 1.5 },
];

export default function GamesPage({ user, onUpdateUser }) {
  const [spinning, setSpinning] = useState(false);
  const [reward, setReward] = useState(null);

  const handleSpin = () => {
    if (spinning) return;
    setSpinning(true);
    setReward(null);

    setTimeout(() => {
      const picked = REWARDS[Math.floor(Math.random() * REWARDS.length)];
      setSpinning(false);
      setReward(picked);

      if (picked.bonus > 0 && user) {
        onUpdateUser({
          ...user,
          walletBalance: Number(user.walletBalance || 0) + picked.bonus,
          walletHistory: [
            {
              id: `w-game-${Date.now()}`,
              title: 'zu Games Spin & Win Reward',
              amount: picked.bonus,
              type: 'credit',
              date: new Date().toISOString(),
            },
            ...(user.walletHistory || []),
          ],
        });
      }
    }, 1400);
  };

  return (
    <main className="app-container" style={{ maxWidth: 640, paddingBottom: 95 }}>
      <div style={{ marginTop: 18 }}>
        <Link to="/" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} /> Back to Home
        </Link>
      </div>

      <section className="panel-card" style={{ marginTop: 18, textAlign: 'center', padding: 32 }}>
        <div
          className={`game-wheel ${spinning ? 'spinning' : ''}`}
          style={{
            width: 120,
            height: 120,
            margin: '0 auto 18px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #38bdf8, #0284c7)',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 12px 28px rgba(14, 165, 233, 0.35)',
          }}
        >
          <Gamepad2 size={46} />
        </div>

        <h1 className="section-title">zu Spin & Win</h1>
        <p className="section-subtitle" style={{ marginBottom: 22 }}>
          Play daily to win discount coupons & instant zu Wallet cash!
        </p>

        <button
          type="button"
          className="btn-primary"
          onClick={handleSpin}
          disabled={spinning}
          style={{ padding: '13px 28px', fontSize: 16 }}
        >
          <Sparkles size={18} />
          {spinning ? 'Spinning the Wheel...' : 'Spin & Win Reward'}
        </button>

        {reward && (
          <div className="savings-popup-box" style={{ marginTop: 22 }}>
            <Gift size={22} color="#047857" style={{ marginBottom: 4 }} />
            <div style={{ fontSize: 18, fontWeight: 800, color: '#047857' }}>
              {reward.label}
            </div>
            {reward.code && (
              <div style={{ fontSize: 13, color: '#065f46', marginTop: 4 }}>
                Apply code <b>{reward.code}</b> on your next Food order!
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
