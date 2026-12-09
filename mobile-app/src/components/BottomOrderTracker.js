import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';

const TRACK_STEPS = ['Preparing', 'Ready', 'Pickup', 'Flying', 'Delivered'];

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

function getHeadline(stepIdx, shopName) {
  switch (stepIdx) {
    case 0:
      return `🍳 ${shopName || 'Kitchen'} is Preparing your food`;
    case 1:
      return '📦 Packed & Ready for Pickup';
    case 2:
      return '🛍️ Rider Picked Up your order';
    case 3:
      return '🦸‍♂️ Superman is Flying with your food!';
    case 4:
      return '✅ Order Delivered!';
    default:
      return 'Order Live Tracking';
  }
}

export default function BottomOrderTracker({ bottomOffset = 8 }) {
  const router = useRouter();
  const { user, orders, cart } = useApp();
  const [minimized, setMinimized] = useState(false);
  const [dismissedSig, setDismissedSig] = useState('');

  const trackedOrder = useMemo(() => {
    if (!orders || orders.length === 0) return null;
    const pool = orders.filter((o) => !o.customerHidden && o.status !== 'Cancelled' && o.status !== 'Rejected');
    if (pool.length === 0) return null;
    const userMatch = pool.filter(
      (o) =>
        (user?.phone && o.customerPhone === user.phone) ||
        (user?.name && o.customerName === user.name)
    );
    const list = userMatch.length > 0 ? userMatch : pool;
    return list.find((o) => o.status !== 'Delivered') || list[0];
  }, [orders, user]);

  if (!trackedOrder) return null;
  const sig = `${trackedOrder.id}:${trackedOrder.status}`;
  if (dismissedSig === sig) return null;

  const stepIdx = getTrackerStepIndex(trackedOrder.status);
  const effectiveBottom = cart?.length > 0 ? bottomOffset + 66 : bottomOffset;

  return (
    <View style={[styles.card, { bottom: effectiveBottom }]}>
      <View style={styles.topRow}>
        <TouchableOpacity style={{ flex: 1 }} onPress={() => router.push(`/order/${trackedOrder.id}`)}>
          <Text style={styles.headline} numberOfLines={1}>
            {getHeadline(stepIdx, trackedOrder.shopName)}
          </Text>
          <Text style={styles.sub}>
            {trackedOrder.id} • Tap to track & chat →
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMinimized((m) => !m)} style={styles.iconBtn}>
          {minimized ? <ChevronUp size={16} color="#0284c7" /> : <ChevronDown size={16} color="#0284c7" />}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setDismissedSig(sig)} style={styles.iconBtn}>
          <X size={16} color="#64748b" />
        </TouchableOpacity>
      </View>

      {!minimized && (
        <View style={styles.stepsRow}>
          {TRACK_STEPS.map((label, idx) => {
            const done = idx <= stepIdx;
            return (
              <View key={label} style={styles.stepCol}>
                <View style={[styles.stepBar, done && styles.stepBarDone]} />
                <Text style={[styles.stepLabel, done && styles.stepLabelDone]}>{label}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    shadowColor: '#0284c7',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 7,
    zIndex: 35,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headline: { fontWeight: '900', fontSize: 13, color: '#0f172a' },
  sub: { fontSize: 11, color: '#0284c7', fontWeight: '700', marginTop: 1 },
  iconBtn: { padding: 4 },
  stepsRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  stepCol: { flex: 1, alignItems: 'center' },
  stepBar: { width: '100%', height: 4, borderRadius: 4, backgroundColor: '#e2e8f0', marginBottom: 4 },
  stepBarDone: { backgroundColor: '#0284c7' },
  stepLabel: { fontSize: 9, fontWeight: '700', color: '#94a3b8' },
  stepLabelDone: { color: '#0284c7' },
});
