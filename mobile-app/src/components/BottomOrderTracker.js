import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';
import { Bell, ChevronDown, ChevronUp, X, XCircle } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { haptic } from '../utils/haptics';

const ACK_DELIVERED_KEY = 'zu_mobile_ack_delivered_orders';
const DELIVERED_SHOW_WINDOW_MS = 120000;
const DELIVERED_AUTO_HIDE_MS = 6000;
const CANCELLED_CONFIRM_WINDOW_MS = 3800;

function matchesCustomer(order, user) {
  if (!order) return false;
  if (!user) return true;
  if (user.id && order.customerId && order.customerId === user.id) return true;
  if (user.phone && order.customerPhone && order.customerPhone === user.phone) return true;
  if (
    user.email &&
    order.customerEmail &&
    String(order.customerEmail).toLowerCase() === String(user.email).toLowerCase()
  ) {
    return true;
  }
  if (user.contact && order.customer && order.customer === user.contact) return true;
  const uname = String(user.name || '').trim().toLowerCase();
  const cname = String(order.customerName || '').trim().toLowerCase();
  const isGeneric = !uname || uname === 'customer' || uname === 'zu customer' || uname === 'guest';
  if (!isGeneric && !user.phone && !user.email && !user.contact && uname === cname) return true;
  return false;
}

export const TRACK_STEPS = [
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

export function getHeadlineByStep(stepIdx, shopName) {
  switch (stepIdx) {
    case 0:
      return `🍳 ${shopName || 'Kitchen'} is Preparing your food`;
    case 1:
      return '📦 Food is Packed & Ready for Pickup';
    case 2:
      return '🛍️ Rider Picked Up your order';
    case 3:
      return '🦸‍♂️ Superman is Flying with your food!';
    case 4:
      return '✅ Order Delivered! Enjoy your meal';
    default:
      return 'Order Live Tracking';
  }
}

export function FlyingSupermanSvg({ isDelivered }) {
  return (
    <Svg width={52} height={34} viewBox="0 0 64 40" fill="none">
      {!isDelivered && (
        <>
          <Line x1="2" y1="14" x2="14" y2="14" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="0" y1="21" x2="11" y2="21" stroke="#0ea5e9" strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="4" y1="27" x2="15" y2="27" stroke="#7dd3fc" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      <Path d="M12 16 C20 12, 30 13, 35 16 L24 26 C18 24, 12 22, 8 19 Z" fill="#ef4444" />
      <Ellipse cx="33" cy="20" rx="11" ry="5.5" fill="#0284c7" />
      <Polygon points="34,17 38,19.5 34,23 30,19.5" fill="#facc15" stroke="#ef4444" strokeWidth="0.9" />
      <Path d="M22 19 L14 21 L14 24 L23 22 Z" fill="#1d4ed8" />
      <Rect x="11" y="20.5" width="4" height="3.5" rx="1" fill="#dc2626" />
      <Circle cx="45.5" cy="17.5" r="4.5" fill="#fed7aa" />
      <Path d="M42 15.5 C44 12, 49 12.5, 50 16 C47.5 15, 44.5 15, 42 15.5 Z" fill="#0f172a" />
      <Path d="M41 21 L52 21" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" />
      <Rect x="50" y="16" width="11" height="10" rx="2.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.2" />
      <Path d="M53 16 C53 13.5, 58 13.5, 58 16" stroke="#ffffff" strokeWidth="1.4" fill="none" />
      <Circle cx="55.5" cy="21" r="2.2" fill="#dc2626" />
    </Svg>
  );
}

export default function BottomOrderTracker({ bottomOffset = 8 }) {
  const router = useRouter();
  const { user, orders, cart, cancelCustomerOrder, showDialog, isDark } = useApp();
  const [minimized, setMinimized] = useState(false);
  const [dismissedSig, setDismissedSig] = useState('');
  const [ackDeliveredIds, setAckDeliveredIds] = useState([]);
  const [ackHydrated, setAckHydrated] = useState(false);
  const [liveToast, setLiveToast] = useState(null);
  const [cancelledNotice, setCancelledNotice] = useState(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const lastSeenSigRef = useRef('');
  const lastSeenOrderIdRef = useRef('');
  const prevNonDeliveredIdsRef = useRef(new Set());
  const cancelTimerRef = useRef(null);
  const floatAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    AsyncStorage.getItem(ACK_DELIVERED_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setAckDeliveredIds(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setAckHydrated(true));
  }, []);

  const acknowledgeDelivered = useCallback((orderId) => {
    if (!orderId) return;
    setAckDeliveredIds((prev) => {
      if (prev.includes(orderId)) return prev;
      const next = [orderId, ...prev].slice(0, 40);
      AsyncStorage.setItem(ACK_DELIVERED_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const trackedOrder = useMemo(() => {
    if (!ackHydrated || !orders || orders.length === 0) return null;
    const list = orders.filter(
      (o) =>
        !o.customerHidden &&
        o.status !== 'Cancelled' &&
        o.status !== 'Rejected' &&
        matchesCustomer(o, user)
    );
    if (list.length === 0) return null;

    // Sort newest first so active order is deterministic
    const sorted = [...list].sort((a, b) => {
      const ta = new Date(a.createdAt || a.statusUpdatedAt || 0).getTime() || 0;
      const tb = new Date(b.createdAt || b.statusUpdatedAt || 0).getTime() || 0;
      return tb - ta;
    });

    // Track any currently active order first
    const active = sorted.find((o) => o.status !== 'Delivered');
    if (active) {
      prevNonDeliveredIdsRef.current.add(active.id);
      return active;
    }

    // For Delivered orders: only display briefly if just delivered and not yet acknowledged
    const now = Date.now();
    const recentDelivered = sorted.find((o) => {
      if (o.status !== 'Delivered') return false;
      if (ackDeliveredIds.includes(o.id)) return false;
      const ts = new Date(o.deliveredAt || o.settledAt || o.statusUpdatedAt || o.createdAt || 0).getTime();
      const isFresh = Number.isFinite(ts) && ts > 0 && now - ts < DELIVERED_SHOW_WINDOW_MS;
      return isFresh || prevNonDeliveredIdsRef.current.has(o.id);
    });
    return recentDelivered || null;
  }, [ackHydrated, ackDeliveredIds, orders, user]);

  // Auto-hide Delivered popup cleanly after brief confirmation so Order History holds it
  useEffect(() => {
    if (!trackedOrder || trackedOrder.status !== 'Delivered') return;
    const orderId = trackedOrder.id;
    const orderSig = `${orderId}:Delivered`;
    const timer = setTimeout(() => {
      setDismissedSig(orderSig);
      acknowledgeDelivered(orderId);
      setLiveToast(null);
    }, DELIVERED_AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [trackedOrder, acknowledgeDelivered]);

  const stepIdx = trackedOrder ? getTrackerStepIndex(trackedOrder.status) : 0;
  const activeStep = TRACK_STEPS[stepIdx];

  // Smooth bobbing + Superman horizontal flight progression
  useEffect(() => {
    const bob = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -3,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 2,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    bob.start();
    return () => bob.stop();
  }, [floatAnim]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: activeStep.pct,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [activeStep.pct, progressAnim]);

  useEffect(() => {
    return () => {
      if (cancelTimerRef.current) clearTimeout(cancelTimerRef.current);
    };
  }, []);

  // Live toast ONLY when the SAME order updates its status (never when switching orders)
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
      const idx = getTrackerStepIndex(trackedOrder.status);
      setLiveToast({
        title: `Order ${trackedOrder.id} • ${TRACK_STEPS[idx].label}`,
        message: getHeadlineByStep(idx, trackedOrder.shopName),
      });
      const timer = setTimeout(() => setLiveToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [trackedOrder]);

  const effectiveBottom = cart?.length > 0 ? bottomOffset + 74 : bottomOffset;

  if (!trackedOrder && !cancelledNotice) return null;
  if (!trackedOrder && cancelledNotice) {
    return (
      <View
        style={[
          styles.card,
          {
            bottom: effectiveBottom,
            backgroundColor: isDark ? '#1F1316' : '#FEF2F2',
            borderColor: isDark ? '#7F1D1D' : '#FECACA',
          },
        ]}
      >
        <View style={styles.headRow}>
          <XCircle size={20} color="#DC2626" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.headline, { color: isDark ? '#FCA5A5' : '#991B1B' }]}>
              Order {cancelledNotice.id} Cancelled
            </Text>
            <Text style={[styles.sub, { color: isDark ? '#FECACA' : '#B91C1C' }]}>
              {cancelledNotice.refunded > 0
                ? `€${cancelledNotice.refunded.toFixed(2)} refunded to zu Wallet.`
                : `${cancelledNotice.shopName || 'Order'} cancelled successfully.`}
            </Text>
          </View>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setCancelledNotice(null)}>
            <X size={14} color="#64748b" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const sig = `${trackedOrder.id}:${trackedOrder.status}`;
  if (dismissedSig === sig && !liveToast) return null;

  const canCancel =
    trackedOrder.status !== 'Delivered' &&
    trackedOrder.status !== 'Cancelled' &&
    trackedOrder.status !== 'Rejected';

  const confirmCancelOrder = () => {
    const cancellingId = trackedOrder.id;
    const cancellingShop = trackedOrder.shopName;
    const cancellingWallet = Number(trackedOrder.walletUsed || 0);
    showDialog({
      title: 'Cancel Order?',
      message: `Are you sure you want to cancel order ${cancellingId} (${cancellingShop})?`,
      highlightNote:
        cancellingWallet > 0
          ? `€${cancellingWallet.toFixed(2)} used from zu Wallet will be refunded automatically.`
          : 'Any zu Wallet balance used will be refunded automatically.',
      tone: 'danger',
      cancelText: 'Keep Order',
      confirmText: 'Yes, Cancel',
      onConfirm: async () => {
        setLiveToast(null);
        await cancelCustomerOrder(cancellingId);
        setCancelledNotice({
          id: cancellingId,
          shopName: cancellingShop,
          refunded: cancellingWallet,
        });
        if (cancelTimerRef.current) clearTimeout(cancelTimerRef.current);
        cancelTimerRef.current = setTimeout(() => {
          setCancelledNotice(null);
        }, CANCELLED_CONFIRM_WINDOW_MS);
      },
    });
  };

  return (
    <>
      {liveToast && (
        <View style={[styles.toastBanner, { bottom: effectiveBottom + (minimized ? 68 : 132) }]}>
          <Bell size={16} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.toastTitle}>{liveToast.title}</Text>
            <Text style={styles.toastMsg} numberOfLines={1}>
              {liveToast.message}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setLiveToast(null)} hitSlop={8}>
            <X size={15} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {dismissedSig !== sig && (
        <View style={[styles.card, { bottom: effectiveBottom }]}>
          <View style={styles.headRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headline} numberOfLines={1}>
                {getHeadlineByStep(stepIdx, trackedOrder.shopName)}
              </Text>
              <Text style={styles.sub} numberOfLines={1}>
                <Text style={{ fontWeight: '900', color: '#0f172a' }}>{trackedOrder.id}</Text> •{' '}
                {trackedOrder.shopName} • €{Number(trackedOrder.total || 0).toFixed(2)}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.detailsPill}
                onPress={() => {
                  haptic.light();
                  router.push(`/order/${trackedOrder.id}`);
                }}
              >
                <Text style={styles.detailsText}>Details</Text>
              </TouchableOpacity>

              {canCancel && (
                <TouchableOpacity
                  style={styles.cancelIconBtn}
                  onPress={confirmCancelOrder}
                  accessibilityLabel="Cancel Order"
                >
                  <XCircle size={15} color="#dc2626" />
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  haptic.selection();
                  setMinimized((m) => !m);
                }}
              >
                {minimized ? (
                  <ChevronUp size={15} color="#475569" />
                ) : (
                  <ChevronDown size={15} color="#475569" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => {
                  haptic.light();
                  setDismissedSig(sig);
                  if (trackedOrder.status === 'Delivered') {
                    acknowledgeDelivered(trackedOrder.id);
                  }
                }}
              >
                <X size={14} color="#64748b" />
              </TouchableOpacity>
            </View>
          </View>

          {!minimized && (
            <View
              style={styles.stage}
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            >
              {/* Flying Superman gliding along the active step (separate native/JS Animated layers) */}
              {trackWidth > 0 && (
                <Animated.View
                  style={[
                    styles.supermanWrap,
                    {
                      left: progressAnim.interpolate({
                        inputRange: [0, 100],
                        outputRange: [-26, Math.max(trackWidth - 26, 0)],
                      }),
                    },
                  ]}
                >
                  <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
                    <FlyingSupermanSvg isDelivered={stepIdx === 4} />
                  </Animated.View>
                </Animated.View>
              )}

              {/* Base Rail & Animated Fill */}
              <View style={styles.rail}>
                <Animated.View
                  style={[
                    styles.railFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 100],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>

              {/* 5 Milestone Nodes */}
              <View style={styles.nodesRow}>
                {TRACK_STEPS.map((st, idx) => {
                  const isDone = idx < stepIdx;
                  const isCurrent = idx === stepIdx;
                  return (
                    <View key={st.id} style={styles.nodeCol}>
                      <View
                        style={[
                          styles.nodeDot,
                          isDone && styles.nodeDotDone,
                          isCurrent && styles.nodeDotCurrent,
                        ]}
                      />
                      <Text
                        style={[
                          styles.nodeLabel,
                          (isDone || isCurrent) && styles.nodeLabelActive,
                        ]}
                      >
                        {st.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  toastBanner: {
    position: 'absolute',
    left: 12,
    right: 12,
    backgroundColor: '#0284c7',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 45,
    elevation: 10,
    shadowColor: '#0284c7',
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  toastTitle: { color: '#ffffff', fontWeight: '900', fontSize: 12 },
  toastMsg: { color: '#e0f2fe', fontSize: 11.5, fontWeight: '600' },

  card: {
    position: 'absolute',
    left: 10,
    right: 10,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#bae6fd',
    shadowColor: '#0284c7',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 35,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headline: { fontWeight: '900', fontSize: 13, color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailsPill: {
    backgroundColor: 'rgba(224, 242, 254, 0.85)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(125, 211, 252, 0.45)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  detailsText: { color: '#0369a1', fontSize: 11, fontWeight: '800' },
  cancelIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(254, 226, 226, 0.85)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: 'rgba(248, 113, 113, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(241, 245, 249, 0.85)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: 'rgba(203, 213, 225, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  stage: {
    marginTop: 32,
    position: 'relative',
  },
  supermanWrap: {
    position: 'absolute',
    top: -32,
    zIndex: 3,
  },
  rail: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 8,
  },
  railFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#0ea5e9',
  },
  nodesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nodeCol: {
    flex: 1,
    alignItems: 'center',
  },
  nodeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#cbd5e1',
    marginTop: -15,
    marginBottom: 5,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  nodeDotDone: { backgroundColor: '#0ea5e9' },
  nodeDotCurrent: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0284c7',
    borderWidth: 2,
    borderColor: '#bae6fd',
    marginTop: -16,
  },
  nodeLabel: { fontSize: 9.5, fontWeight: '700', color: '#94a3b8' },
  nodeLabelActive: { color: '#0284c7', fontWeight: '900' },
});
