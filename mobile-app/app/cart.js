import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, Home, PlusCircle, Tag, Trash2, X } from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { calculateMobileBill } from '../src/utils/billing';

export default function CartScreen() {
  const router = useRouter();
  const {
    cart,
    updateCartQty,
    deleteCartItem,
    clearCart,
    shops,
    zones,
    coupons,
    location,
    setEditingLocation,
    appliedCoupon,
    setAppliedCoupon,
    tipAmount,
    setTipAmount,
    restaurantNote,
    setRestaurantNote,
    deliveryNote,
    setDeliveryNote,
  } = useApp();

  const [bottomTab, setBottomTab] = useState('tip'); // 'tip' | 'instructions'
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [customCoupon, setCustomCoupon] = useState(appliedCoupon || '');

  const bill = calculateMobileBill(cart, shops, zones, coupons, location.label, appliedCoupon, tipAmount, 0);
  const shop = bill.primaryShop;

  if (cart.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBackBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Your Cart</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptySub}>Add delicious items from our restaurants to see offers & checkout.</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(tabs)/food')}>
            <Text style={styles.primaryBtnText}>Browse Restaurants</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top App Header matching CartPage.jsx */}
      <View style={styles.topBackBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={20} color="#0f172a" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.topTitle}>{shop?.name || cart[0]?.shopName || 'zu Food'}</Text>
            <Text style={styles.topSub}>{shop?.time || '25-35 min'}</Text>
          </View>
          <TouchableOpacity onPress={clearCart} style={styles.clearBtn}>
            <Trash2 size={15} color="#dc2626" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.addrSubBar} onPress={() => setEditingLocation(true)}>
          <Home size={14} color="#0284c7" />
          <Text style={styles.addrText} numberOfLines={1}>
            <Text style={{ fontWeight: '800' }}>Home</Text> | {location.label}
          </Text>
        </TouchableOpacity>
      </View>

      {bill.totalSaved > 0 && (
        <View style={styles.savingsStrip}>
          <Text style={styles.savingsText}>🎉 You are saving €{bill.totalSaved.toFixed(2)} on this order!</Text>
        </View>
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        {/* Cart Items */}
        <View style={styles.card}>
          {cart.map((item) => {
            const key = item.cartKey || item.id;
            return (
              <View key={key} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {!!item.addonsText && <Text style={styles.itemAddons}>{item.addonsText}</Text>}
                  <Text style={styles.itemPrice}>€{(Number(item.price) * item.qty).toFixed(2)}</Text>
                </View>
                <View style={styles.qtyControl}>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => updateCartQty(key, -1)}>
                    <Text style={styles.qtyBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyVal}>{item.qty}</Text>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => updateCartQty(key, 1)}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => deleteCartItem(key)} style={{ padding: 4 }}>
                  <Trash2 size={15} color="#ef4444" />
                </TouchableOpacity>
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.addMoreRow}
            onPress={() => router.push(shop ? `/shop/${shop.id}` : '/(tabs)/food')}
          >
            <PlusCircle size={16} color="#0284c7" />
            <Text style={styles.addMoreText}>Add more items</Text>
          </TouchableOpacity>
        </View>

        {/* Coupons Card */}
        <TouchableOpacity style={styles.couponCard} onPress={() => setShowCouponModal(true)}>
          <Tag size={18} color="#0284c7" />
          <View style={{ flex: 1 }}>
            <Text style={styles.couponTitle}>
              {bill.coupon ? `Applied: ${bill.coupon.code}` : 'Apply Promo / Coupon Code'}
            </Text>
            <Text style={styles.couponSub}>
              {bill.coupon
                ? `Saved €${bill.couponDiscount.toFixed(2)} • Tap to change`
                : 'Tap to view ZU50, SAVE2, FREEDEL'}
            </Text>
          </View>
          <ChevronRight size={18} color="#64748b" />
        </TouchableOpacity>

        {/* Tip & Instructions Tabs */}
        <View style={styles.card}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, bottomTab === 'tip' && styles.tabBtnActive]}
              onPress={() => setBottomTab('tip')}
            >
              <Text style={[styles.tabText, bottomTab === 'tip' && styles.tabTextActive]}>Tip Rider</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, bottomTab === 'instructions' && styles.tabBtnActive]}
              onPress={() => setBottomTab('instructions')}
            >
              <Text style={[styles.tabText, bottomTab === 'instructions' && styles.tabTextActive]}>
                Instructions
              </Text>
            </TouchableOpacity>
          </View>

          {bottomTab === 'tip' ? (
            <View style={styles.tipRow}>
              {[0, 1, 2, 3].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[styles.tipChip, tipAmount === amt && styles.tipChipActive]}
                  onPress={() => setTipAmount(amt)}
                >
                  <Text style={[styles.tipText, tipAmount === amt && { color: '#fff' }]}>
                    {amt === 0 ? 'No Tip' : `€${amt}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <TextInput
                style={styles.noteInput}
                placeholder="Cooking instructions for restaurant..."
                value={restaurantNote}
                onChangeText={setRestaurantNote}
              />
              <TextInput
                style={styles.noteInput}
                placeholder="Delivery instructions for rider..."
                value={deliveryNote}
                onChangeText={setDeliveryNote}
              />
            </View>
          )}
        </View>

        {/* Bill Summary */}
        <View style={styles.card}>
          <Text style={styles.billHeading}>Bill Details</Text>
          <BillRow label="Item Total" value={`€${bill.itemSubtotal.toFixed(2)}`} />
          {bill.couponDiscount > 0 && (
            <BillRow label="Coupon Discount" value={`-€${bill.couponDiscount.toFixed(2)}`} green />
          )}
          <BillRow
            label="Delivery Fee"
            value={bill.deliveryFee === 0 ? 'FREE' : `€${bill.deliveryFee.toFixed(2)}`}
            green={bill.deliveryFee === 0}
          />
          <BillRow label="Platform Fee" value={`€${bill.platformFee.toFixed(2)}`} />
          <BillRow label="GST (5%)" value={`€${bill.gst.toFixed(2)}`} />
          {bill.tip > 0 && <BillRow label="Rider Tip" value={`€${bill.tip.toFixed(2)}`} />}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>To Pay</Text>
            <Text style={styles.totalVal}>€{bill.beforeWalletTotal.toFixed(2)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomDock}>
        <TouchableOpacity style={styles.checkoutBtn} onPress={() => router.push('/checkout')}>
          <Text style={styles.checkoutBtnText}>
            Proceed to Checkout • €{bill.beforeWalletTotal.toFixed(2)} →
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showCouponModal} transparent animationType="slide" onRequestClose={() => setShowCouponModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Apply Coupon</Text>
              <TouchableOpacity onPress={() => setShowCouponModal(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              <TextInput
                style={[styles.noteInput, { flex: 1 }]}
                placeholder="Enter code (ZU50)"
                value={customCoupon}
                onChangeText={setCustomCoupon}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={() => {
                  setAppliedCoupon(customCoupon.trim().toUpperCase());
                  setShowCouponModal(false);
                }}
              >
                <Text style={styles.applyBtnText}>Apply</Text>
              </TouchableOpacity>
            </View>
            {coupons.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={styles.couponOption}
                onPress={() => {
                  setAppliedCoupon(c.code);
                  setCustomCoupon(c.code);
                  setShowCouponModal(false);
                }}
              >
                <Text style={styles.couponOptionCode}>{c.code}</Text>
                <Text style={styles.couponOptionDesc}>{c.description || `Min order €${c.minOrder || 0}`}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function BillRow({ label, value, green }) {
  return (
    <View style={styles.billRow}>
      <Text style={styles.billLabel}>{label}</Text>
      <Text style={[styles.billVal, green && { color: '#16a34a' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  topBackBar: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  topSub: { fontSize: 12, color: '#64748b' },
  clearBtn: { padding: 8, backgroundColor: '#fef2f2', borderRadius: 10 },
  addrSubBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addrText: { flex: 1, fontSize: 12, color: '#0369a1' },
  savingsStrip: { backgroundColor: '#dcfce7', paddingVertical: 8, paddingHorizontal: 16 },
  savingsText: { color: '#15803d', fontWeight: '800', fontSize: 12, textAlign: 'center' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  itemName: { fontWeight: '800', fontSize: 14, color: '#0f172a' },
  itemAddons: { fontSize: 11, color: '#0284c7' },
  itemPrice: { fontWeight: '800', fontSize: 13, color: '#0284c7', marginTop: 2 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 26, height: 26, borderRadius: 7, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { color: '#0284c7', fontWeight: '900', fontSize: 15 },
  qtyVal: { fontWeight: '800', fontSize: 13, minWidth: 16, textAlign: 'center' },
  addMoreRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12 },
  addMoreText: { color: '#0284c7', fontWeight: '800', fontSize: 13 },
  couponCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  couponTitle: { fontWeight: '900', color: '#0f172a', fontSize: 14 },
  couponSub: { fontSize: 12, color: '#0284c7', marginTop: 1 },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#0284c7' },
  tabText: { fontWeight: '800', fontSize: 12, color: '#475569' },
  tabTextActive: { color: '#fff' },
  tipRow: { flexDirection: 'row', gap: 8 },
  tipChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
  },
  tipChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  tipText: { fontWeight: '800', fontSize: 12, color: '#334155' },
  noteInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#f8fafc',
    fontSize: 13,
  },
  billHeading: { fontSize: 15, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  billLabel: { color: '#64748b', fontSize: 13 },
  billVal: { color: '#0f172a', fontWeight: '700', fontSize: 13 },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  totalVal: { fontSize: 17, fontWeight: '900', color: '#0284c7' },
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
  checkoutBtn: { backgroundColor: '#0284c7', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  checkoutBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, backgroundColor: '#f8fafc' },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a', marginBottom: 6 },
  emptySub: { textAlign: 'center', color: '#64748b', marginBottom: 18 },
  primaryBtn: { backgroundColor: '#0284c7', paddingHorizontal: 22, paddingVertical: 13, borderRadius: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '900' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  applyBtn: { backgroundColor: '#0284c7', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  applyBtnText: { color: '#fff', fontWeight: '800' },
  couponOption: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    marginBottom: 8,
  },
  couponOptionCode: { fontWeight: '900', color: '#0284c7', fontSize: 14 },
  couponOptionDesc: { fontSize: 12, color: '#475569', marginTop: 2 },
});
