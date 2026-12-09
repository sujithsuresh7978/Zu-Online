import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Banknote, CheckCircle2, CreditCard, PartyPopper, Wallet } from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { calculateMobileBill } from '../src/utils/billing';

export default function CheckoutScreen() {
  const router = useRouter();
  const {
    user,
    cart,
    shops,
    zones,
    coupons,
    orders,
    location,
    appliedCoupon,
    tipAmount,
    walletApplied,
    setWalletApplied,
    orderType,
    scheduledFor,
    needCutlery,
    completeOrder,
  } = useApp();

  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'ONLINE'
  const [walletInput, setWalletInput] = useState(walletApplied ? String(walletApplied) : '');
  const [walletError, setWalletError] = useState('');
  const [showGateway, setShowGateway] = useState(false);
  const [placedInfo, setPlacedInfo] = useState(null);
  const [placing, setPlacing] = useState(false);

  const primaryShopObj = shops.find((s) => s.id === cart[0]?.shopId);
  const canDelivery = primaryShopObj?.allowDelivery !== false;
  const canTakeAway = primaryShopObj?.allowTakeAway !== false;
  const resolvedOrderType =
    !canDelivery && canTakeAway
      ? 'takeaway'
      : canDelivery && !canTakeAway
      ? 'delivery'
      : orderType;

  const normalizedCode = (appliedCoupon || '').trim().toUpperCase();
  const userOrdersList = orders.filter(
    (o) =>
      user &&
      ((o.customerPhone && o.customerPhone === user.phone) ||
        (o.customerEmail && o.customerEmail === user.email) ||
        (o.customer && o.customer === user.contact))
  );
  const couponUseCount = normalizedCode
    ? userOrdersList.filter((o) => (o.couponCode || '').toUpperCase() === normalizedCode).length
    : 0;

  const bill = calculateMobileBill(
    cart,
    shops,
    zones,
    coupons,
    location.label,
    appliedCoupon,
    tipAmount,
    walletApplied,
    {
      userOrdersCount: userOrdersList.length,
      couponUseCount,
      orderType: resolvedOrderType,
    }
  );
  const userWalletBal = Number(user?.walletBalance || 0);

  const applyWallet = () => {
    setWalletError('');
    const amt = Number(walletInput || 0);
    if (amt <= 0) {
      setWalletApplied(0);
      return;
    }
    if (amt > userWalletBal) {
      setWalletError(`Insufficient balance. Available: €${userWalletBal.toFixed(2)}`);
      return;
    }
    setWalletApplied(Math.min(amt, bill.beforeWalletTotal));
  };

  const finalize = async (methodLabel, payStatus) => {
    setPlacing(true);
    const created = await completeOrder({
      items: cart,
      shopName: bill.primaryShop?.name || cart[0]?.shopName || 'zu Kitchen',
      bill,
      paymentMethod: methodLabel,
      paymentStatus: payStatus,
    });
    setShowGateway(false);
    setPlacing(false);
    setPlacedInfo({
      orderId: created.id,
      total: bill.grandTotal,
      saved: bill.totalSaved,
      method: methodLabel,
    });
  };

  const handlePlaceOrder = () => {
    if (bill.belowMinOrder) return;
    if (bill.grandTotal === 0 && bill.walletUsed > 0) {
      finalize('zu Wallet (Full Paid)', 'Paid');
      return;
    }
    if (paymentMethod === 'COD') {
      finalize('Cash On Delivery (COD)', 'Pending on Delivery');
    } else {
      setShowGateway(true);
    }
  };

  if (placedInfo) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.celebrationWrap}>
          <View style={styles.partyBadge}>
            <PartyPopper size={44} color="#0284c7" />
          </View>
          <Text style={styles.celTitle}>Order Placed!</Text>
          <Text style={styles.celSub}>Order {placedInfo.orderId} is confirmed &amp; sent to kitchen.</Text>
          {placedInfo.saved > 0 && (
            <View style={styles.savedPill}>
              <Text style={styles.savedPillText}>🎉 You saved €{placedInfo.saved.toFixed(2)}!</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.trackBtn}
            onPress={() => router.replace(`/order/${placedInfo.orderId}`)}
          >
            <Text style={styles.trackBtnText}>Track Order Live →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ marginTop: 14 }} onPress={() => router.replace('/(tabs)')}>
            <Text style={{ color: '#0284c7', fontWeight: '800' }}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
          <ArrowLeft size={20} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Checkout</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        {/* Wallet Card */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Wallet size={18} color="#0284c7" />
            <Text style={styles.cardTitle}>Use zu Wallet (Avail: €{userWalletBal.toFixed(2)})</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={styles.input}
              placeholder="Amount (€)"
              value={walletInput}
              onChangeText={setWalletInput}
              keyboardType="decimal-pad"
            />
            <TouchableOpacity style={styles.applyBtn} onPress={applyWallet}>
              <Text style={styles.applyBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>
          {!!walletError && <Text style={styles.errText}>{walletError}</Text>}
        </View>

        {/* Payment Method */}
        <View style={styles.card}>
          <Text style={[styles.cardTitle, { marginBottom: 10 }]}>Payment Method</Text>
          <TouchableOpacity
            style={[styles.payOption, paymentMethod === 'COD' && styles.payOptionActive]}
            onPress={() => setPaymentMethod('COD')}
          >
            <Banknote size={20} color="#0284c7" />
            <View style={{ flex: 1 }}>
              <Text style={styles.payTitle}>Cash On Delivery (COD)</Text>
              <Text style={styles.paySub}>Pay cash when your order arrives</Text>
            </View>
            {paymentMethod === 'COD' && <CheckCircle2 size={18} color="#0284c7" />}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.payOption, paymentMethod === 'ONLINE' && styles.payOptionActive]}
            onPress={() => setPaymentMethod('ONLINE')}
          >
            <CreditCard size={20} color="#0284c7" />
            <View style={{ flex: 1 }}>
              <Text style={styles.payTitle}>Digital Payment (Card / Apple Pay / UPI)</Text>
              <Text style={styles.paySub}>Instant secure online checkout</Text>
            </View>
            {paymentMethod === 'ONLINE' && <CheckCircle2 size={18} color="#0284c7" />}
          </TouchableOpacity>
        </View>

        {/* Final Summary */}
        <View style={styles.card}>
          <Text style={[styles.cardTitle, { marginBottom: 8 }]}>Payment Summary</Text>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>Item Subtotal</Text>
            <Text style={styles.sumVal}>€{bill.itemSubtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>
              {bill.gstEnabled === false ? 'GST (0%)' : `GST (${bill.gstPercent}%)`}
            </Text>
            <Text style={styles.sumVal}>€{bill.gst.toFixed(2)}</Text>
          </View>
          {resolvedOrderType === 'takeaway' && (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Order Mode</Text>
              <Text style={[styles.sumVal, { color: '#0e7490' }]}>Take Away Pickup</Text>
            </View>
          )}
          {!!scheduledFor && (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Scheduled For</Text>
              <Text style={[styles.sumVal, { color: '#92400e' }]}>{scheduledFor}</Text>
            </View>
          )}
          {needCutlery && (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Cutlery</Text>
              <Text style={[styles.sumVal, { color: '#065f46' }]}>Requested ✓</Text>
            </View>
          )}
          {bill.walletUsed > 0 && (
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>zu Wallet Used</Text>
              <Text style={[styles.sumVal, { color: '#16a34a' }]}>-€{bill.walletUsed.toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.sumRow}>
            <Text style={styles.grandLabel}>Payable Amount</Text>
            <Text style={styles.grandVal}>€{bill.grandTotal.toFixed(2)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomDock}>
        <TouchableOpacity
          style={[styles.placeBtn, (placing || bill.belowMinOrder) && { opacity: 0.45 }]}
          onPress={handlePlaceOrder}
          disabled={placing || bill.belowMinOrder}
        >
          <Text style={styles.placeBtnText}>
            {bill.belowMinOrder
              ? `Min €${bill.minOrderAmount.toFixed(2)} Required`
              : placing
              ? 'Placing Order...'
              : `Place Order • €${bill.grandTotal.toFixed(2)}`}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showGateway} transparent animationType="slide" onRequestClose={() => setShowGateway(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>zu Secure Digital Pay</Text>
            <Text style={styles.modalSub}>Amount to pay: €{bill.grandTotal.toFixed(2)}</Text>
            <TouchableOpacity
              style={styles.placeBtn}
              onPress={() => finalize('Digital Payment (Card/UPI)', 'Paid')}
            >
              <Text style={styles.placeBtnText}>Pay €{bill.grandTotal.toFixed(2)} Now</Text>
            </TouchableOpacity>
            <TouchableOpacity style={{ marginTop: 12, alignItems: 'center' }} onPress={() => setShowGateway(false)}>
              <Text style={{ color: '#64748b', fontWeight: '700' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  topTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: { fontSize: 15, fontWeight: '900', color: '#0f172a' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  applyBtn: { backgroundColor: '#0284c7', borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center' },
  applyBtnText: { color: '#fff', fontWeight: '800' },
  errText: { color: '#dc2626', fontSize: 12, fontWeight: '700', marginTop: 6 },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 13,
    marginBottom: 8,
  },
  payOptionActive: { borderColor: '#0284c7', backgroundColor: '#f0f9ff' },
  payTitle: { fontWeight: '800', fontSize: 14, color: '#0f172a' },
  paySub: { fontSize: 12, color: '#64748b' },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sumLabel: { fontSize: 13.5, color: '#475569' },
  sumVal: { fontSize: 13.5, fontWeight: '700', color: '#0f172a' },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 8 },
  grandLabel: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  grandVal: { fontSize: 17, fontWeight: '900', color: '#16a34a' },
  bottomDock: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 14, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  placeBtn: { backgroundColor: '#16a34a', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  placeBtnText: { color: '#fff', fontWeight: '900', fontSize: 15.5 },
  celebrationWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#f8fafc' },
  partyBadge: { width: 84, height: 84, borderRadius: 42, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  celTitle: { fontSize: 24, fontWeight: '900', color: '#0f172a' },
  celSub: { fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 6, marginBottom: 14 },
  savedPill: { backgroundColor: '#dcfce7', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginBottom: 20 },
  savedPillText: { color: '#15803d', fontWeight: '800', fontSize: 13 },
  trackBtn: { backgroundColor: '#0284c7', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 28 },
  trackBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  modalSub: { fontSize: 14, color: '#475569', marginTop: 4, marginBottom: 16 },
});
