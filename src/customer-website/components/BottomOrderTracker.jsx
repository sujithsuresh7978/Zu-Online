import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, ChevronUp, XCircle, X, AlertTriangle } from 'lucide-react';

const WEB_ACK_DELIVERED_KEY = 'zu_web_ack_delivered_orders';
const DELIVERED_SHOW_WINDOW_MS = 120000;
const DELIVERED_AUTO_HIDE_MS = 6000;

function readAckDeliveredIds() {
  try {
    const raw = localStorage.getItem(WEB_ACK_DELIVERED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const TRACK_STEPS = [
  { id: 'preparing', label: 'Preparing', pct: 8 },
  { id: 'ready', label: 'Ready', pct: 29 },
  { id: 'pickup', label: 'Pickup', pct: 50 },
  { id: 'flying', label: 'Flying', pct: 71 },
  { id: 'delivered', label: 'Delivered', pct: 92 },
];

export function getTrackerStepIndex(status) {
  switch (status) {
    case 'Pending':
    case 'Preparing':
    case 'Shop Accept':
      return 0;
    case 'Ready':
    case 'Boy Accept':
      return 1;
    case 'Pickup':
      return 2;
    case 'Flying':
      return 3;
    case 'Delivered':
      return 4;
    default:
      return 0;
  }
}

function getHeadlineByStep(stepIdx, shopName) {
  switch (stepIdx) {
    case 0:
      return `🍳 ${shopName || 'Kitchen'} is Preparing your food`;
    case 1:
      return `📦 Food is Packed & Ready for Pickup`;
    case 2:
      return `🛍️ Rider Picked Up your order`;
    case 3:
      return `🦸‍♂️ Superman is Flying with your food!`;
    case 4:
      return `✅ Order Delivered! Entered in Accounts`;
    default:
      return 'Order Live Tracking';
  }
}

function FlyingSupermanSvg({ isDelivered }) {
  return (
    <svg
      width="56"
      height="36"
      viewBox="0 0 64 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={isDelivered ? '' : 'superman-fly-svg'}
    >
      {/* Wind speed streaks */}
      {!isDelivered && (
        <>
          <line x1="2" y1="14" x2="14" y2="14" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="0" y1="21" x2="11" y2="21" stroke="#0ea5e9" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="4" y1="27" x2="15" y2="27" stroke="#7dd3fc" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {/* Flowing Red Cape */}
      <path d="M12 16 C20 12, 30 13, 35 16 L24 26 C18 24, 12 22, 8 19 Z" fill="#ef4444" />
      {/* Superman Body (Flying Horizontal) */}
      <ellipse cx="33" cy="20" rx="11" ry="5.5" fill="#0284c7" />
      {/* Chest Gold Emblem */}
      <polygon points="34,17 38,19.5 34,23 30,19.5" fill="#facc15" stroke="#ef4444" strokeWidth="0.9" />
      {/* Legs & Red Boots */}
      <path d="M22 19 L14 21 L14 24 L23 22 Z" fill="#1d4ed8" />
      <rect x="11" y="20.5" width="4" height="3.5" rx="1" fill="#dc2626" />
      {/* Head */}
      <circle cx="45.5" cy="17.5" r="4.5" fill="#fed7aa" />
      <path d="M42 15.5 C44 12, 49 12.5, 50 16 C47.5 15, 44.5 15, 42 15.5 Z" fill="#0f172a" />
      {/* Extended Forward Arm Carrying Food Box */}
      <path d="M41 21 L52 21" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" />
      {/* Hot Delivery Food Bag / Burger Box */}
      <rect x="50" y="16" width="11" height="10" rx="2.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.2" />
      <path d="M53 16 C53 13.5, 58 13.5, 58 16" stroke="#ffffff" strokeWidth="1.4" fill="none" />
      <circle cx="55.5" cy="21" r="2.2" fill="#dc2626" />
    </svg>
  );
}

export default function BottomOrderTracker({
  user,
  orders = [],
  pushNotifications = [],
  hasBottomCart = false,
  onDeleteOrder,
}) {
  const [minimized, setMinimized] = useState(false);
  const [dismissedKey, setDismissedKey] = useState('');
  const [ackDeliveredIds, setAckDeliveredIds] = useState(() => readAckDeliveredIds());
  const [liveToast, setLiveToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lastSeenSigRef = useRef('');
  const lastSeenOrderIdRef = useRef('');
  const prevNonDeliveredIdsRef = useRef(new Set());

  const acknowledgeDelivered = useCallback((orderId) => {
    if (!orderId) return;
    setAckDeliveredIds((prev) => {
      if (prev.includes(orderId)) return prev;
      const next = [orderId, ...prev].slice(0, 40);
      try {
        localStorage.setItem(WEB_ACK_DELIVERED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const trackedOrder = useMemo(() => {
    if (!orders || orders.length === 0) return null;
    const customerMatches = (o) => {
      if (!user) return true;
      if (user.id && o.customerId && o.customerId === user.id) return true;
      if (user.phone && o.customerPhone && o.customerPhone === user.phone) return true;
      if (
        user.email &&
        o.customerEmail &&
        String(o.customerEmail).toLowerCase() === String(user.email).toLowerCase()
      ) {
        return true;
      }
      if (user.contact && o.customer && o.customer === user.contact) return true;
      const uname = String(user.name || '').trim().toLowerCase();
      const cname = String(o.customerName || '').trim().toLowerCase();
      const isGeneric = !uname || uname === 'customer' || uname === 'zu customer' || uname === 'guest';
      return !isGeneric && !user.phone && !user.email && !user.contact && uname === cname;
    };

    const pool = orders.filter(
      (o) => !o.customerHidden && o.status !== 'Cancelled' && o.status !== 'Rejected' && customerMatches(o)
    );
    if (pool.length === 0) return null;

    // Prioritize an active (in-progress) order
    const active = pool.find((o) => o.status !== 'Delivered');
    if (active) {
      prevNonDeliveredIdsRef.current.add(active.id);
      return active;
    }

    // Show Delivered order only briefly when freshly delivered and unacknowledged
    const now = Date.now();
    const recentDelivered = pool.find((o) => {
      if (o.status !== 'Delivered') return false;
      if (ackDeliveredIds.includes(o.id)) return false;
      const ts = new Date(o.deliveredAt || o.settledAt || o.statusUpdatedAt || o.createdAt || 0).getTime();
      const isFresh = Number.isFinite(ts) && ts > 0 && now - ts < DELIVERED_SHOW_WINDOW_MS;
      return isFresh || prevNonDeliveredIdsRef.current.has(o.id);
    });
    return recentDelivered || null;
  }, [ackDeliveredIds, orders, user]);

  // Auto-hide Delivered tracker popup after 6s so it moves cleanly into Order History
  useEffect(() => {
    if (!trackedOrder || trackedOrder.status !== 'Delivered') return;
    const orderId = trackedOrder.id;
    const orderSig = `${orderId}:Delivered`;
    const timer = setTimeout(() => {
      setDismissedKey(orderSig);
      acknowledgeDelivered(orderId);
      setLiveToast(null);
    }, DELIVERED_AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [trackedOrder, acknowledgeDelivered]);

  // Trigger a crisp customer toast notification whenever the same trackedOrder status updates
  useEffect(() => {
    if (!trackedOrder) {
      lastSeenOrderIdRef.current = '';
      lastSeenSigRef.current = '';
      return;
    }
    const sig = `${trackedOrder.id}:${trackedOrder.status}:${trackedOrder.statusUpdatedAt || ''}`;
    if (!lastSeenOrderIdRef.current || lastSeenOrderIdRef.current !== trackedOrder.id) {
      lastSeenOrderIdRef.current = trackedOrder.id;
      lastSeenSigRef.current = sig;
      return;
    }
    if (lastSeenSigRef.current !== sig) {
      lastSeenSigRef.current = sig;
      const stepIdx = getTrackerStepIndex(trackedOrder.status);
      setLiveToast({
        id: sig,
        title: `Order ${trackedOrder.id} • ${TRACK_STEPS[stepIdx].label}`,
        message: getHeadlineByStep(stepIdx, trackedOrder.shopName),
      });
      const timer = setTimeout(() => setLiveToast(null), 5500);
      return () => clearTimeout(timer);
    }
  }, [trackedOrder]);

  if (!trackedOrder) return null;

  const orderSig = `${trackedOrder.id}:${trackedOrder.status}`;
  if (dismissedKey === orderSig) {
    return liveToast ? (
      <div className="customer-live-toast" role="status">
        <Bell size={16} />
        <div>
          <div style={{ fontWeight: 800, fontSize: 12 }}>{liveToast.title}</div>
          <div style={{ fontSize: 12 }}>{liveToast.message}</div>
        </div>
      </div>
    ) : null;
  }

  const activeIdx = getTrackerStepIndex(trackedOrder.status);
  const activeStep = TRACK_STEPS[activeIdx];
  const latestOrderNotif =
    pushNotifications.find((n) => n.orderId === trackedOrder.id)?.message ||
    trackedOrder.adminMessages?.[0]?.text ||
    '';

  return (
    <>
      {liveToast && (
        <div className="customer-live-toast" role="status">
          <Bell size={17} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 12 }}>{liveToast.title}</div>
            <div style={{ fontSize: 12, opacity: 0.95 }}>{liveToast.message}</div>
          </div>
          <button
            type="button"
            onClick={() => setLiveToast(null)}
            style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
            aria-label="Close notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div
        className={`bottom-order-tracker-dock ${hasBottomCart ? 'with-cart' : ''}`}
        aria-label="Live Superman Food Order Tracker"
      >
        <div className="bottom-order-tracker-card">
          {/* Header Row */}
          <div className="bot-tracker-head">
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="bot-tracker-title">
                <span>{getHeadlineByStep(activeIdx, trackedOrder.shopName)}</span>
              </div>
              <div className="bot-tracker-sub">
                <b>{trackedOrder.id}</b> • {trackedOrder.shopName} • €{Number(trackedOrder.total || 0).toFixed(2)}
                {latestOrderNotif ? ` — ${latestOrderNotif}` : ''}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <Link
                to="/profile"
                className="bot-tracker-view-btn"
                style={{ textDecoration: 'none' }}
              >
                Details
              </Link>
              {onDeleteOrder &&
                trackedOrder.status !== 'Delivered' &&
                trackedOrder.status !== 'Cancelled' &&
                trackedOrder.status !== 'Rejected' && (
                <button
                  type="button"
                  className="bot-tracker-icon-btn"
                  style={{ borderColor: '#fecaca', background: '#fef2f2', color: '#dc2626' }}
                  onClick={() => setConfirmDelete(true)}
                  title="Cancel Order"
                  aria-label="Cancel booked order"
                >
                  <XCircle size={14} />
                </button>
              )}
              <button
                type="button"
                className="bot-tracker-icon-btn"
                onClick={() => setMinimized((m) => !m)}
                aria-label={minimized ? 'Expand order tracker' : 'Minimize order tracker'}
              >
                {minimized ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              <button
                type="button"
                className="bot-tracker-icon-btn"
                onClick={() => {
                  setDismissedKey(orderSig);
                  if (trackedOrder.status === 'Delivered') {
                    acknowledgeDelivered(trackedOrder.id);
                  }
                }}
                title="Hide tracker"
                aria-label="Dismiss order tracker"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* 5-Milestone Horizontal Line + Flying Superman with Food */}
          {!minimized && (
            <div className="bot-track-stage">
              {/* Flying Superman Character gliding smoothly to the current status point */}
              <div
                className="bot-superman-runner"
                style={{ left: `${activeStep.pct}%` }}
              >
                <FlyingSupermanSvg isDelivered={activeIdx === 4} />
              </div>

              {/* Base Track Line & Filled Gradient Track */}
              <div className="bot-track-rail">
                <div
                  className="bot-track-fill"
                  style={{ width: `${activeStep.pct}%` }}
                />
              </div>

              {/* 5 Milestone Dots & Labels */}
              <div className="bot-track-nodes">
                {TRACK_STEPS.map((step, idx) => {
                  const isDone = idx < activeIdx;
                  const isCurrent = idx === activeIdx;
                  return (
                    <div
                      key={step.id}
                      className={`bot-node ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                    >
                      <span className="bot-node-dot" />
                      <span className="bot-node-label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(false)} style={{ zIndex: 110 }}>
          <div className="auth-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={22} color="#dc2626" />
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Cancel Order?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Are you sure you want to cancel order <b>{trackedOrder.id}</b> ({trackedOrder.shopName})?
              Any wallet amount used will be refunded automatically.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setConfirmDelete(false)}>
                Keep Order
              </button>
              <button
                type="button"
                className="danger-btn"
                style={{ padding: '10px 14px', fontSize: 13, fontWeight: 800 }}
                onClick={() => {
                  onDeleteOrder(trackedOrder.id);
                  setConfirmDelete(false);
                }}
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
