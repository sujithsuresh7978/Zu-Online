import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Send, XCircle } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { mobileApi } from '../../src/services/api';
import { haptic } from '../../src/utils/haptics';
import {
  FlyingSupermanSvg,
  getHeadlineByStep,
  getTrackerStepIndex,
  TRACK_STEPS,
} from '../../src/components/BottomOrderTracker';

export default function OrderTrackerScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { orders, setOrders, user, cancelCustomerOrder, showDialog } = useApp();
  const [thread, setThread] = useState('customer');
  const [message, setMessage] = useState('');
  const [trackWidth, setTrackWidth] = useState(0);
  const progressAnim = useRef(new Animated.Value(8)).current;
  const bobAnim = useRef(new Animated.Value(0)).current;

  const order = orders.find((o) => o.id === id) || orders[0];
  const currentStep = order ? getTrackerStepIndex(order.status) : 0;
  const activeStep = TRACK_STEPS[currentStep];
  const isCancelled = order?.status === 'Cancelled' || order?.status === 'Rejected';
  const canCancel =
    Boolean(order) &&
    order.status !== 'Delivered' &&
    order.status !== 'Cancelled' &&
    order.status !== 'Rejected';

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: activeStep.pct,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [activeStep.pct, progressAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bobAnim, { toValue: -3, duration: 650, useNativeDriver: true }),
        Animated.timing(bobAnim, { toValue: 2, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bobAnim]);

  if (!order) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={{ fontWeight: '800', color: '#64748b' }}>Order not found</Text>
      </SafeAreaView>
    );
  }

  const messages = order.chatThreads?.[thread] || [];

  const handleCancelOrder = () => {
    showDialog({
      title: 'Cancel Order?',
      message: `Are you sure you want to cancel order ${order.id} from ${order.shopName || 'this store'}?`,
      highlightNote:
        Number(order.walletUsed || 0) > 0
          ? `€${Number(order.walletUsed).toFixed(2)} paid from zu Wallet will be refunded automatically.`
          : 'Any wallet balance used for this order is refunded automatically.',
      tone: 'danger',
      cancelText: 'Keep Order',
      confirmText: 'Yes, Cancel',
      onConfirm: () => cancelCustomerOrder(order.id),
    });
  };

  const sendMessage = async () => {
    const txt = message.trim();
    if (!txt) return;
    setMessage('');

    const newMsg = {
      id: `m-${Date.now()}`,
      sender: user?.name || 'Customer',
      text: txt,
      timestamp: new Date().toISOString(),
    };

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              chatThreads: {
                ...(o.chatThreads || {}),
                [thread]: [...(o.chatThreads?.[thread] || []), newMsg],
              },
            }
          : o
      )
    );

    try {
      await mobileApi.orders.sendChat(order.id, thread, txt, user?.name || 'Customer');
    } catch {
      // keep local optimistic message
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            haptic.light();
            router.back();
          }}
          hitSlop={8}
          style={{ padding: 4 }}
        >
          <ArrowLeft size={21} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Order Tracking</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Website-style Live Superman Milestone Card (Cancel-Only for Customer) */}
        <View style={styles.card}>
          <View style={styles.headBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.orderId}>Order {order.id}</Text>
              <Text style={styles.shop}>{order.shopName || 'zu Kitchen'}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                isCancelled
                  ? { backgroundColor: '#fef2f2', borderColor: '#fecaca' }
                  : order.status === 'Delivered'
                  ? { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' }
                  : null,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  isCancelled
                    ? { color: '#dc2626' }
                    : order.status === 'Delivered'
                    ? { color: '#047857' }
                    : null,
                ]}
              >
                {order.status || 'Pending'}
              </Text>
            </View>
          </View>

          {!isCancelled ? (
            <>
              <Text style={styles.liveHeadline}>{getHeadlineByStep(currentStep, order.shopName)}</Text>
              <View
                style={styles.stage}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              >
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
                    <Animated.View style={{ transform: [{ translateY: bobAnim }] }}>
                      <FlyingSupermanSvg isDelivered={currentStep === 4} />
                    </Animated.View>
                  </Animated.View>
                )}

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

                <View style={styles.nodesRow}>
                  {TRACK_STEPS.map((step, idx) => {
                    const isDone = idx < currentStep;
                    const isCurr = idx === currentStep;
                    return (
                      <View key={step.id} style={styles.nodeCol}>
                        <View
                          style={[
                            styles.nodeDot,
                            isDone && styles.nodeDotDone,
                            isCurr && styles.nodeDotCurrent,
                          ]}
                        />
                        <Text
                          style={[
                            styles.stepText,
                            (isDone || isCurr) && styles.stepTextActive,
                          ]}
                        >
                          {step.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </>
          ) : (
            <View style={styles.cancelledBox}>
              <Text style={styles.cancelledText}>
                This order has been {String(order.status || 'cancelled').toLowerCase()}.
                {order.walletUsed > 0 ? ` €${Number(order.walletUsed).toFixed(2)} refunded to zu Wallet.` : ''}
              </Text>
            </View>
          )}

          {/* Customer has ONLY Cancel Order option — never status change/delete */}
          {canCancel && (
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelOrder} activeOpacity={0.85}>
              <XCircle size={16} color="#dc2626" />
              <Text style={styles.cancelBtnText}>Cancel Order</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Order Summary & Bill Breakdown */}
        <View style={styles.card}>
          <Text style={styles.secTitle}>Order Summary</Text>
          {(order.items || []).map((it, idx) => (
            <View key={idx} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {it.qty}x {it.name}
              </Text>
              <Text style={styles.itemPrice}>€{(Number(it.price) * it.qty).toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          {Number(order.discount || 0) > 0 && (
            <View style={styles.itemRow}>
              <Text style={styles.metaLabel}>Coupon Discount</Text>
              <Text style={[styles.itemPrice, { color: '#16a34a' }]}>
                -€{Number(order.discount).toFixed(2)}
              </Text>
            </View>
          )}
          <View style={styles.itemRow}>
            <Text style={styles.metaLabel}>Delivery + Platform + GST</Text>
            <Text style={styles.itemPrice}>
              €{(Number(order.deliveryFee || 0) + Number(order.platformFee || 0) + Number(order.gst || 0)).toFixed(2)}
            </Text>
          </View>
          {Number(order.tip || 0) > 0 && (
            <View style={styles.itemRow}>
              <Text style={styles.metaLabel}>Delivery Tip</Text>
              <Text style={styles.itemPrice}>€{Number(order.tip).toFixed(2)}</Text>
            </View>
          )}
          {Number(order.walletUsed || 0) > 0 && (
            <View style={styles.itemRow}>
              <Text style={styles.metaLabel}>zu Wallet Used</Text>
              <Text style={[styles.itemPrice, { color: '#0284C7' }]}>
                -€{Number(order.walletUsed).toFixed(2)}
              </Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.itemRow}>
            <Text style={styles.totalLabel}>Total ({order.paymentMethod || 'COD'})</Text>
            <Text style={styles.totalVal}>€{Number(order.total || 0).toFixed(2)}</Text>
          </View>
        </View>

        {/* Live 3-Party Chat */}
        <View style={styles.card}>
          <Text style={styles.secTitle}>Live Order Chat</Text>
          <View style={styles.threadTabs}>
            {[
              { id: 'customer', label: 'Support' },
              { id: 'shop', label: 'Kitchen' },
              { id: 'boy', label: 'Rider' },
            ].map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[styles.threadTab, thread === t.id && styles.threadTabActive]}
                onPress={() => {
                  haptic.selection();
                  setThread(t.id);
                }}
              >
                <Text style={[styles.threadText, thread === t.id && { color: '#fff' }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.chatBox}>
            {messages.length === 0 ? (
              <Text style={styles.noMsg}>No messages yet. Say hello!</Text>
            ) : (
              messages.map((m) => (
                <View key={m.id} style={styles.msgBubble}>
                  <Text style={styles.msgSender}>{m.sender}</Text>
                  <Text style={styles.msgText}>{m.text}</Text>
                </View>
              ))
            )}
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder={`Message ${thread}...`}
              value={message}
              onChangeText={setMessage}
              onSubmitEditing={sendMessage}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
              <Send size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  topTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  orderId: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  shop: { fontSize: 13.5, color: '#64748b', marginTop: 2, fontWeight: '600' },
  statusBadge: {
    backgroundColor: '#e0f2fe',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  statusBadgeText: { fontSize: 12, fontWeight: '900', color: '#0369a1' },
  liveHeadline: { fontSize: 13.5, fontWeight: '800', color: '#0284c7', marginTop: 12 },

  stage: { marginTop: 34, position: 'relative' },
  supermanWrap: { position: 'absolute', top: -32, zIndex: 3 },
  rail: { height: 6, borderRadius: 999, backgroundColor: '#e2e8f0', overflow: 'hidden', marginBottom: 8 },
  railFill: { height: '100%', borderRadius: 999, backgroundColor: '#0ea5e9' },
  nodesRow: { flexDirection: 'row', justifyContent: 'space-between' },
  nodeCol: { flex: 1, alignItems: 'center' },
  nodeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#cbd5e1',
    marginTop: -16,
    marginBottom: 5,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  nodeDotDone: { backgroundColor: '#0ea5e9' },
  nodeDotCurrent: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#0284c7',
    borderWidth: 2,
    borderColor: '#bae6fd',
    marginTop: -17,
  },
  stepText: { fontSize: 10.5, fontWeight: '700', color: '#94a3b8' },
  stepTextActive: { color: '#0284c7', fontWeight: '900' },

  cancelledBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  cancelledText: { fontSize: 13, fontWeight: '700', color: '#b91c1c' },

  cancelBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 999,
    backgroundColor: 'rgba(254, 226, 226, 0.72)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.85)',
    borderColor: 'rgba(248, 113, 113, 0.45)',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 2,
  },
  cancelBtnText: { color: '#dc2626', fontWeight: '900', fontSize: 13.5 },

  secTitle: { fontSize: 15.5, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  itemName: { fontSize: 13.5, color: '#334155', flex: 1 },
  metaLabel: { fontSize: 13, color: '#64748b' },
  itemPrice: { fontSize: 13.5, fontWeight: '700', color: '#0f172a' },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 10 },
  totalLabel: { fontSize: 14.5, fontWeight: '900', color: '#0f172a' },
  totalVal: { fontSize: 16, fontWeight: '900', color: '#16a34a' },

  threadTabs: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  threadTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(241, 245, 249, 0.85)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: 'rgba(203, 213, 225, 0.65)',
    alignItems: 'center',
  },
  threadTabActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
  },
  threadText: { fontWeight: '800', fontSize: 12.5, color: '#334155' },
  chatBox: { backgroundColor: '#f8fafc', borderRadius: 12, padding: 10, minHeight: 90, marginBottom: 10 },
  noMsg: { textAlign: 'center', color: '#94a3b8', paddingVertical: 20, fontSize: 12.5 },
  msgBubble: { backgroundColor: '#fff', borderRadius: 10, padding: 9, marginBottom: 6, borderWidth: 1, borderColor: '#e2e8f0' },
  msgSender: { fontSize: 11, fontWeight: '800', color: '#0284c7' },
  msgText: { fontSize: 13.5, color: '#0f172a', marginTop: 2 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, fontSize: 13.5 },
  sendBtn: {
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    borderRadius: 999,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
