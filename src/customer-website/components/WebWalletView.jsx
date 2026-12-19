import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  PlusCircle,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  applyOnlineTopupForUser,
  calculateTopupWithBonus,
  claimScratchCardForUser,
  formatScratchExpiry,
  getWalletRewardConfig,
  resolveScratchCardStatus,
} from '../../shared/services/walletRewards';

function WebTrophySvg({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 88 88" aria-hidden="true">
      <circle cx="44" cy="46" r="29" fill="#007AFF" />
      <circle cx="44" cy="46" r="29" fill="none" stroke="#BAE6FD" strokeWidth="2" />
      <path d="M16 20 L22 14 L25 23 Z" fill="#F43F5E" />
      <path d="M72 20 L66 14 L63 23 Z" fill="#8B5CF6" />
      <circle cx="44" cy="10" r="2.2" fill="#EC4899" />
      <circle cx="36" cy="13" r="1.8" fill="#0EA5E9" />
      <circle cx="52" cy="12" r="2" fill="#F59E0B" />
      <circle cx="28" cy="17" r="1.6" fill="#10B981" />
      <circle cx="60" cy="16" r="1.6" fill="#6366F1" />
      <path d="M32 32 H56 V41 C56 48 51 53 44 53 C37 53 32 48 32 41 Z" fill="#FACC15" />
      <path d="M32 35 H26 C26 42 29 45 33 45" fill="none" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
      <path d="M56 35 H62 C62 42 59 45 55 45" fill="none" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
      <rect x="41.5" y="52" width="5" height="6" fill="#EAB308" />
      <rect x="36" y="58" width="16" height="4" rx="2" fill="#FDE047" />
      <text x="44" y="44" textAnchor="middle" fontSize="12" fontWeight="900" fill="#92400E">
        €
      </text>
    </svg>
  );
}

function WebScratchModal({ card, onClose, onClaimReward }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const revealedRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    setRevealed(false);
    setPct(0);
    revealedRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#007AFF');
    grad.addColorStop(1, '#0EA5E9');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = 22; x < canvas.width; x += 52) {
      for (let y = 22; y < canvas.height; y += 52) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCRATCH HERE TO WIN', canvas.width / 2, canvas.height / 2 + 4);
  }, [card?.id]);

  const finishScratch = () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    setPct(100);
    onClaimReward(card.id);
  };

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16;
    const totalSamples = Math.floor(data.length / (4 * step));
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] < 64) cleared += 1;
    }
    const nextPct = Math.min(100, Math.round((cleared / Math.max(1, totalSamples)) * 100));
    setPct(nextPct);
    if (nextPct >= 42) {
      finishScratch();
    }
  };

  if (!card) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="auth-card" style={{ maxWidth: 360, textAlign: 'center', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ textAlign: 'left' }}>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>Scratch &amp; Win Reward</h3>
            <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
              {card.orderId} • {card.shopName} ({card.percent}% Cashback)
            </div>
          </div>
          <button type="button" className="nav-btn" style={{ padding: 6 }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            position: 'relative',
            width: 252,
            height: 252,
            margin: '0 auto 14px',
            borderRadius: 22,
            overflow: 'hidden',
            border: '2px solid #bae6fd',
            background: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ transform: revealed ? 'scale(1.06)' : 'scale(0.95)', transition: 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)' }}>
            <WebTrophySvg size={92} />
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginTop: 6 }}>
            {revealed ? 'Congratulations! You won' : 'Keep scratching...'}
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#007AFF' }}>
            €{Number(card.rewardAmount || 0).toFixed(2)}
          </div>
          {revealed && (
            <span className="status-badge open" style={{ marginTop: 6 }}>
              ✓ Added to zu Wallet
            </span>
          )}

          {!revealed && (
            <canvas
              ref={canvasRef}
              width={252}
              height={252}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                cursor: 'grab',
                touchAction: 'none',
              }}
              onPointerDown={(e) => {
                drawingRef.current = true;
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (drawingRef.current) scratchAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
              }}
              onPointerLeave={() => {
                drawingRef.current = false;
              }}
            />
          )}
        </div>

        {!revealed ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
              Drag across the card ({pct}% scratched)
            </div>
            {pct >= 10 && (
              <button type="button" className="nav-btn" style={{ fontSize: 12, padding: '6px 12px' }} onClick={finishScratch}>
                Finish Scratching
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="btn-primary" style={{ width: '100%' }} onClick={onClose}>
            Awesome! Back to Wallet
          </button>
        )}
      </div>
    </div>
  );
}

export default function WebWalletView({ user, appFeatures = {}, onUpdateUser, onToast }) {
  const [topupOpen, setTopupOpen] = useState(false);
  const [txOpen, setTxOpen] = useState(false);
  const [scratchTarget, setScratchTarget] = useState(null);
  const [topupAmount, setTopupAmount] = useState('100');
  const [payMethod, setPayMethod] = useState('Google Pay (UPI)');

  const cfg = useMemo(() => getWalletRewardConfig(appFeatures), [appFeatures]);
  const balance = Number(user?.walletBalance || 0);
  const history = Array.isArray(user?.walletHistory) ? user.walletHistory : [];
  const nowMs = Date.now();

  const { activeCards, pastCards } = useMemo(() => {
    const raw = Array.isArray(user?.scratchCards) ? user.scratchCards : [];
    const active = [];
    const past = [];
    raw.forEach((c) => {
      const resolved = resolveScratchCardStatus(c, nowMs);
      if (resolved === 'unscratched') active.push({ ...c, resolvedStatus: resolved });
      else past.push({ ...c, resolvedStatus: resolved });
    });
    return { activeCards: active, pastCards: past };
  }, [user?.scratchCards, nowMs]);

  const topupCalc = useMemo(
    () => calculateTopupWithBonus(topupAmount, appFeatures),
    [topupAmount, appFeatures]
  );

  const handleClaimScratch = (cardId) => {
    const res = claimScratchCardForUser(user, cardId, Date.now());
    if (res.nextUser && res.nextUser !== user) {
      onUpdateUser(res.nextUser);
    }
    if (res.ok) {
      onToast?.(`€${Number(res.claimedCard.rewardAmount).toFixed(2)} credited to zu Wallet!`);
    }
  };

  const handleOnlineTopupSubmit = (e) => {
    e.preventDefault();
    const res = applyOnlineTopupForUser(user, topupAmount, payMethod, appFeatures);
    if (!res.ok) {
      onToast?.(res.reason);
      return;
    }
    onUpdateUser(res.nextUser);
    setTopupOpen(false);
    onToast?.(
      res.bonusAmount > 0
        ? `Paid €${res.baseAmount.toFixed(2)} Online + €${res.bonusAmount.toFixed(2)} (${res.bonusPercent}% Bonus) = €${res.totalCredited.toFixed(2)} added!`
        : `€${res.totalCredited.toFixed(2)} credited via ${payMethod}!`
    );
  };

  return (
    <section className="panel-card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
      {/* Sky-Blue Gradient Header */}
      <div
        style={{
          background: 'linear-gradient(180deg, #007AFF 0%, #38BDF8 56%, rgba(242,247,255,0.98) 100%)',
          padding: '20px 20px 18px',
        }}
      >
        <div style={{ textAlign: 'center', color: '#fff', fontWeight: 800, fontSize: 18, marginBottom: 14 }}>
          Wallet
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', opacity: 0.78 }}>Wallet Balance</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: '#0f172a' }}>€{balance.toFixed(2)}</div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{
              background: '#fff',
              color: '#0f172a',
              borderRadius: 999,
              padding: '10px 18px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 800,
              border: '1px solid rgba(255,255,255,0.8)',
              boxShadow: '0 6px 16px rgba(0,0,0,0.1)',
            }}
            onClick={() => setTopupOpen(true)}
          >
            <PlusCircle size={17} /> Add Money
          </button>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid rgba(15,23,42,0.12)', margin: '14px 0' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 66,
              height: 62,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
              transform: 'rotate(-8deg)',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 8px 18px rgba(217, 119, 6, 0.25)',
              flexShrink: 0,
            }}
          >
            <Sparkles size={28} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 19, fontWeight: 900, color: '#0f172a', letterSpacing: 0.4, lineHeight: 1.2 }}>
              SCRATCH &amp; WIN REWARDS!
            </div>
            {cfg.walletCashbackEnabled && cfg.walletCashbackPercent > 0 && (
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0369a1', marginTop: 4 }}>
                {cfg.walletCashbackPercent}% cashback scratch card on delivered orders ≥ €{cfg.walletCashbackMinOrder}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding: '16px 20px 26px' }}>
        {activeCards.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 1, color: '#64748b', marginBottom: 10 }}>
              ACTIVE SCRATCH CARDS ({activeCards.length})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: 12 }}>
              {activeCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setScratchTarget(card)}
                  style={{
                    aspectRatio: '1 / 1',
                    borderRadius: 18,
                    border: '2px solid #7dd3fc',
                    background: 'linear-gradient(135deg, #007AFF, #0EA5E9)',
                    color: '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: 'pointer',
                    padding: 12,
                  }}
                >
                  <Sparkles size={24} color="#fef08a" />
                  <span style={{ background: 'rgba(15,23,42,0.72)', padding: '5px 12px', borderRadius: 999, fontSize: 11, fontWeight: 900 }}>
                    CLICK TO SCRATCH
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#e0f2fe' }}>
                    {formatScratchExpiry(card.expiresAt, nowMs)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 1, color: '#64748b', marginBottom: 10 }}>
          {activeCards.length > 0 ? 'VOUCHERS & REWARDS' : 'EXPIRED & CLAIMED VOUCHERS'}
        </div>

        {pastCards.length === 0 && activeCards.length === 0 ? (
          <div className="detail-subcard" style={{ textAlign: 'center', padding: 24 }}>
            <WebTrophySvg size={64} />
            <div style={{ fontWeight: 800, fontSize: 15, marginTop: 8 }}>No Scratch Cards Yet</div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>
              {cfg.walletCashbackEnabled
                ? `Complete a delivered order ≥ €${cfg.walletCashbackMinOrder} to earn an ${cfg.walletCashbackPercent}% cashback scratch card (expires in ${cfg.walletScratchExpiryDays} days if unscratched).`
                : 'Cashback scratch cards appear here when delivered orders qualify.'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: 12 }}>
            {pastCards.map((card) =>
              card.resolvedStatus === 'expired' ? (
                <div
                  key={card.id}
                  style={{
                    aspectRatio: '1 / 1',
                    borderRadius: 18,
                    background: '#cbd5e1',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <span style={{ background: 'rgba(15,23,42,0.58)', color: '#fff', padding: '6px 16px', borderRadius: 10, fontSize: 12, fontWeight: 900, letterSpacing: 1 }}>
                    EXPIRED
                  </span>
                </div>
              ) : (
                <div
                  key={card.id}
                  style={{
                    aspectRatio: '1 / 1',
                    borderRadius: 18,
                    border: '1px solid var(--slate-200)',
                    background: 'var(--surface, #fff)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 12,
                  }}
                >
                  <WebTrophySvg size={76} />
                  <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600, marginTop: 4 }}>You won</div>
                  <div style={{ fontSize: 20, fontWeight: 900 }}>€{Number(card.rewardAmount || 0).toFixed(2)}</div>
                </div>
              )
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
          <button
            type="button"
            className="nav-btn"
            style={{
              borderRadius: 999,
              padding: '10px 20px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 6px 16px rgba(0,0,0,0.08)',
              fontWeight: 700,
            }}
            onClick={() => setTxOpen(true)}
          >
            <ReceiptText size={16} /> View Transactions <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Scratch Canvas Modal */}
      {scratchTarget && (
        <WebScratchModal
          card={scratchTarget}
          onClose={() => setScratchTarget(null)}
          onClaimReward={handleClaimScratch}
        />
      )}

      {/* Online-Only Add Money Modal */}
      {topupOpen && (
        <div className="modal-backdrop" onClick={() => setTopupOpen(false)}>
          <div className="auth-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>Add Money to zu Wallet</h3>
                <span className="perm-badge" style={{ marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={12} /> Online Payment Only (No COD)
                </span>
              </div>
              <button type="button" className="nav-btn" style={{ padding: 6 }} onClick={() => setTopupOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleOnlineTopupSubmit} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="form-label">Amount (€)</label>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  className="form-input"
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {[25, 50, 100, 200].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`nav-btn ${Number(topupAmount) === amt ? 'active' : ''}`}
                      style={{ fontSize: 12, padding: '5px 12px' }}
                      onClick={() => setTopupAmount(String(amt))}
                    >
                      +€{amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="otp-demo-box" style={{ marginBottom: 0, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Top-Up Amount:</span>
                  <b>€{topupCalc.baseAmount.toFixed(2)}</b>
                </div>
                {topupCalc.bonusEnabled && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a', marginTop: 4 }}>
                    <span>Admin Bonus (+{topupCalc.bonusPercent}%):</span>
                    <b>+€{topupCalc.bonusAmount.toFixed(2)}</b>
                  </div>
                )}
                <hr style={{ border: 'none', borderTop: '1px solid #bae6fd', margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
                  <b>Total Credited:</b>
                  <b style={{ color: '#007AFF' }}>€{topupCalc.totalCredited.toFixed(2)}</b>
                </div>
              </div>

              <div>
                <label className="form-label">Online Payment Method</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['Google Pay (UPI)', 'PhonePe (UPI)', 'Card / NetBanking'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`nav-btn ${payMethod === m ? 'active' : ''}`}
                      style={{ fontSize: 12, padding: '6px 10px' }}
                      onClick={() => setPayMethod(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                Pay €{topupCalc.baseAmount.toFixed(2)} Online • Add €{topupCalc.totalCredited.toFixed(2)}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Transactions Modal */}
      {txOpen && (
        <div className="modal-backdrop" onClick={() => setTxOpen(false)}>
          <div className="auth-card" style={{ maxWidth: 480, maxHeight: '80vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>Wallet Transactions ({history.length})</h3>
              <button type="button" className="nav-btn" style={{ padding: 6 }} onClick={() => setTxOpen(false)}>
                <X size={16} />
              </button>
            </div>
            {history.length === 0 ? (
              <p className="section-subtitle">No transactions recorded yet.</p>
            ) : (
              history.map((tx) => {
                const isDebit = tx.type === 'debit';
                return (
                  <div key={tx.id} className="banner-list-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: isDebit ? '#fee2e2' : '#dcfce7',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {isDebit ? <ArrowUpRight size={16} color="#ef4444" /> : <ArrowDownLeft size={16} color="#16a34a" />}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{tx.title}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--slate-500)' }}>
                          {tx.date ? new Date(tx.date).toLocaleString() : 'Recent'}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 900, color: isDebit ? '#ef4444' : '#16a34a' }}>
                      {isDebit ? '-' : '+'}€{Number(tx.amount || 0).toFixed(2)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
}
