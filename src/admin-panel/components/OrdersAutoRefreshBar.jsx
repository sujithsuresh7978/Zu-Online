import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, BellRing } from 'lucide-react';

const PREF_ENABLED_KEY = 'zu_orders_auto_refresh';
const PREF_INTERVAL_KEY = 'zu_orders_auto_refresh_sec';
const INTERVAL_OPTIONS = [5, 10, 15, 30, 60];

export default function OrdersAutoRefreshBar({
  orders = [],
  onRefreshOrders,
  scopeLabel = 'Orders Pages Only',
}) {
  const [enabled, setEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(PREF_ENABLED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [intervalSec, setIntervalSec] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(PREF_INTERVAL_KEY));
      return INTERVAL_OPTIONS.includes(saved) ? saved : 10;
    } catch {
      return 10;
    }
  });

  const [secondsLeft, setSecondsLeft] = useState(intervalSec);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [newOrdersBadge, setNewOrdersBadge] = useState(0);

  const prevCountRef = useRef(orders.length);

  useEffect(() => {
    if (orders.length > prevCountRef.current) {
      setNewOrdersBadge((prev) => prev + (orders.length - prevCountRef.current));
    }
    prevCountRef.current = orders.length;
  }, [orders.length]);

  const runRefresh = useCallback(async () => {
    if (!onRefreshOrders) return;
    setIsRefreshing(true);
    try {
      await onRefreshOrders();
      setLastSyncedAt(new Date());
    } finally {
      setTimeout(() => setIsRefreshing(false), 350);
    }
  }, [onRefreshOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_ENABLED_KEY, String(enabled));
    } catch {
      // ignore
    }
  }, [enabled]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_INTERVAL_KEY, String(intervalSec));
    } catch {
      // ignore
    }
    setSecondsLeft(intervalSec);
  }, [intervalSec]);

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || secondsLeft > 0) return;
    setSecondsLeft(intervalSec);
    runRefresh();
  }, [enabled, secondsLeft, intervalSec, runRefresh]);

  const formattedTime = lastSyncedAt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
        background: '#f8fafc',
        border: '1px solid #bae6fd',
        borderRadius: 12,
        padding: '8px 12px',
        marginBottom: 14,
      }}
    >
      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          fontSize: 12,
          fontWeight: 800,
          color: enabled ? '#0369a1' : '#64748b',
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => {
            setEnabled(e.target.checked);
            setSecondsLeft(intervalSec);
          }}
        />
        Auto-Refresh ({scopeLabel}): {enabled ? 'ON' : 'OFF'}
      </label>

      <select
        aria-label="Orders auto-refresh interval"
        className="form-input"
        style={{ width: 'auto', padding: '4px 8px', fontSize: 12, fontWeight: 700 }}
        value={intervalSec}
        disabled={!enabled}
        onChange={(e) => setIntervalSec(Number(e.target.value))}
      >
        {INTERVAL_OPTIONS.map((sec) => (
          <option key={sec} value={sec}>
            Every {sec}s
          </option>
        ))}
      </select>

      <button
        type="button"
        className="nav-btn"
        style={{ padding: '5px 10px', fontSize: 12 }}
        onClick={() => {
          setSecondsLeft(intervalSec);
          setNewOrdersBadge(0);
          runRefresh();
        }}
      >
        <RefreshCw
          size={13}
          style={{
            transition: 'transform 0.35s ease',
            transform: isRefreshing ? 'rotate(180deg)' : 'none',
          }}
        />{' '}
        {isRefreshing ? 'Refreshing Orders...' : 'Refresh Orders Now'}
      </button>

      <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
        {enabled ? `Next in ${secondsLeft}s • ` : 'Paused • '}
        Synced: {formattedTime}
      </span>

      {newOrdersBadge > 0 && (
        <button
          type="button"
          onClick={() => setNewOrdersBadge(0)}
          style={{
            border: 'none',
            background: '#dcfce7',
            color: '#15803d',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 11,
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            cursor: 'pointer',
          }}
          title="Click to dismiss"
        >
          <BellRing size={12} /> +{newOrdersBadge} New Order{newOrdersBadge > 1 ? 's' : ''}
        </button>
      )}
    </div>
  );
}
