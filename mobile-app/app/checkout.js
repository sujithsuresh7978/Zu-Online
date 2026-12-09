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
    location,
    appliedCoupon,
    tipAmount,
    walletApplied,
    setWalletApplied,
    completeOrder,
  } = useApp();

  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'ONLINE'
  const [walletInput, setWalletInput] = useState(walletApplied ? String(walletApplied) : '');
  const [walletError, setWalletError] = useState('');
  const [showGateway, setShowGateway] = useState(false);
  const [placedInfo, setPlacedInfo] = useState(null);
  const [placing, setPlacing] = useState(false);

  const bill = calculateMobileBill(
    cart,
    shops,
    zones,
    coupons,
    location.label,
    appliedCoupon,
    tipAmount,
    walletApplied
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
          <Text style={styles.celSub}>Order {placedInfo.orderId} is confirmed & sent to kitchen.</Text>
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
            <Text style={styles.sumLabel}>Order Total</Text>
            <Text style={styles.sumVal}>€{bill.beforeWalletTotal.toFixed(2)}</Text>
          </View>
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
        <TouchableOpacity style={styles.placeBtn} onPress={handlePlaceOrder} disabled={placing}>
          <Text style={styles.placeBtnText}>
            {placing ? 'Placing Order...' : `Place Order • €${bill.grandTotal.toFixed(2)}`}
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
    backgroundColor: '#f8fafc',
  },
  applyBtn: { backgroundColor: '#0284c7', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  applyBtnText: { color: '#fff', fontWeight: '800' },
  errText: { color: '#dc2626', fontSize: 12, fontWeight: '700', marginTop: 6 },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
  },
  payOptionActive: { borderColor: '#0284c7', backgroundColor: '#f0f9ff' },
  payTitle: { fontWeight: '800', fontSize: 14, color: '#0f172a' },
  paySub: { fontSize: 11, color: '#64748b', marginTop: 1 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sumLabel: { color: '#64748b', fontSize: 13 },
  sumVal: { color: '#0f172a', fontWeight: '700', fontSize: 13 },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 8 },
  grandLabel: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  grandVal: { fontSize: 17, fontWeight: '900', color: '#0284c7' },
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  placeBtn: { backgroundColor: '#0284c7', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  placeBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 4 },
  modalSub: { fontSize: 14, color: '#0284c7', fontWeight: '800', marginBottom: 16 },
  celebrationWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, backgroundColor: '#f0f9ff' },
  partyBadge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  celTitle: { fontSize: 26, fontWeight: '900', color: '#0f172a' },
  celSub: { fontSize: 14, color: '#475569', textAlign: 'center', marginTop: 6, marginBottom: 16 },
  savedPill: { backgroundColor: '#dcfce7', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, marginBottom: 20 },
  savedPillText: { color: '#15803d', fontWeight: '800', fontSize: 13 },
  trackBtn: { backgroundColor: '#0284c7', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  trackBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
});
