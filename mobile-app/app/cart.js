import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Calendar,
  ChevronRight,
  Home,
  PlusCircle,
  Store,
  Tag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { calculateMobileBill } from '../src/utils/billing';

export default function CartScreen() {
  const router = useRouter();
  const {
    user,
    cart,
    updateCartQty,
    deleteCartItem,
    clearCart,
    shops,
    zones,
    coupons,
    orders,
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
    orderType,
    setOrderType,
    scheduledFor,
    setScheduledFor,
    needCutlery,
    setNeedCutlery,
    language,
  } = useApp();

  const [bottomTab, setBottomTab] = useState('tip'); // 'tip' | 'instructions'
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [customCoupon, setCustomCoupon] = useState(appliedCoupon || '');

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
    0,
    {
      userOrdersCount: userOrdersList.length,
      couponUseCount,
      orderType: resolvedOrderType,
    }
  );
  const shop = bill.primaryShop;
  const activeCoupons = coupons.filter((c) => c.isActive !== false);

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
          <Text style={styles.emptySub}>Add delicious items from our restaurants to see offers &amp; checkout.</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(tabs)/food')}>
            <Text style={styles.primaryBtnText}>Browse Restaurants</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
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
            const atLimit =
              Number(item.maxPurchaseLimit) > 0 && item.qty >= Number(item.maxPurchaseLimit);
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
                  <TouchableOpacity
                    disabled={atLimit}
                    style={[styles.qtyBtn, atLimit && { opacity: 0.4 }]}
                    onPress={() => updateCartQty(key, 1)}
                  >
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

        {/* Store Order Preferences (Delivery / Take Away, Scheduled Order, Cutlery) */}
        {shop && (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Order Preferences ({shop.name})</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
              {canDelivery && (
                <TouchableOpacity
                  style={[
                    styles.modeChoice,
                    resolvedOrderType === 'delivery' && styles.modeChoiceActive,
                  ]}
                  onPress={() => setOrderType('delivery')}
                >
                  <Bike size={15} color={resolvedOrderType === 'delivery' ? '#0e7490' : '#475569'} />
                  <Text
                    style={[
                      styles.modeChoiceText,
                      resolvedOrderType === 'delivery' && { color: '#0e7490' },
                    ]}
                  >
                    Delivery
                  </Text>
                </TouchableOpacity>
              )}
              {canTakeAway && (
                <TouchableOpacity
                  style={[
                    styles.modeChoice,
                    resolvedOrderType === 'takeaway' && styles.modeChoiceActive,
                  ]}
                  onPress={() => setOrderType('takeaway')}
                >
                  <Store size={15} color={resolvedOrderType === 'takeaway' ? '#0e7490' : '#475569'} />
                  <Text
                    style={[
                      styles.modeChoiceText,
                      resolvedOrderType === 'takeaway' && { color: '#0e7490' },
                    ]}
                  >
                    Take Away (Free)
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {shop.allowScheduledOrder && (
              <View style={styles.prefBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Calendar size={14} color="#0891b2" />
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#334155' }}>
                    Scheduled Order (Optional — e.g. Today 19:30)
                  </Text>
                </View>
                <TextInput
                  style={styles.noteInput}
                  placeholder="Leave blank for Deliver Now, or enter time/date"
                  value={scheduledFor}
                  onChangeText={setScheduledFor}
                />
              </View>
            )}

            {shop.allowCutlery && (
              <View style={styles.cutleryRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <UtensilsCrossed size={15} color="#0891b2" />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f172a' }}>
                    Need Cutlery (spoons, forks &amp; napkins)
                  </Text>
                </View>
                <Switch value={needCutlery} onValueChange={setNeedCutlery} />
              </View>
            )}
          </View>
        )}

        {/* Minimum Order Amount Enforcement Banner */}
        {bill.belowMinOrder && shop && (
          <View style={styles.minOrderAlert}>
            <AlertTriangle size={16} color="#b91c1c" />
            <Text style={styles.minOrderAlertText}>
              Minimum order amount for {shop.name} is €{bill.minOrderAmount.toFixed(2)}. Add €
              {(bill.minOrderAmount - bill.itemSubtotal).toFixed(2)} more to checkout.
            </Text>
          </View>
        )}

        {/* Coupons Card */}
        <TouchableOpacity style={styles.couponCard} onPress={() => setShowCouponModal(true)}>
          <Tag size={18} color="#0284c7" />
          <View style={{ flex: 1 }}>
            <Text style={styles.couponTitle}>
              {bill.coupon ? `Applied: ${bill.coupon.code}` : 'Apply Promo / Coupon Code'}
            </Text>
            <Text style={styles.couponSub}>
              {bill.couponError
                ? bill.couponError
                : bill.coupon
                ? `Saved €${bill.couponDiscount.toFixed(2)} • Tap to change`
                : `Tap to view ${activeCoupons.slice(0, 3).map((c) => c.code).join(', ') || 'coupons'}`}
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
          <BillRow
            label={bill.gstEnabled === false ? 'GST (Disabled)' : `GST (${bill.gstPercent}%)`}
            value={`€${bill.gst.toFixed(2)}`}
          />
          {bill.tip > 0 && <BillRow label="Rider Tip" value={`€${bill.tip.toFixed(2)}`} />}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>To Pay</Text>
            <Text style={styles.totalVal}>€{bill.beforeWalletTotal.toFixed(2)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomDock}>
        <TouchableOpacity
          disabled={bill.belowMinOrder}
          style={[styles.checkoutBtn, bill.belowMinOrder && { opacity: 0.45 }]}
          onPress={() => {
            if (!bill.belowMinOrder) router.push('/checkout');
          }}
        >
          <Text style={styles.checkoutBtnText}>
            {bill.belowMinOrder
              ? `Min €${bill.minOrderAmount.toFixed(2)} Required`
              : `Proceed to Checkout • €${bill.beforeWalletTotal.toFixed(2)} →`}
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
                placeholder="Enter code (e.g. ZU50)"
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
            {activeCoupons.map((c) => {
              const titleText =
                (language === 'ml' && c.translations?.ml?.title) || c.title || c.label;
              const minVal = Number(c.minPurchase ?? c.minOrder ?? 0);
              return (
                <TouchableOpacity
                  key={c.id || c.code}
                  style={styles.couponOption}
                  onPress={() => {
                    setCustomCoupon(c.code);
                    setAppliedCoupon(c.code);
                    setShowCouponModal(false);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '900', color: '#0284c7' }}>{c.code}</Text>
                    <Text style={{ fontSize: 12, color: '#475569' }}>{titleText}</Text>
                  </View>
                  <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '700' }}>
                    Min €{minVal.toFixed(0)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function BillRow({ label, value, green }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
      <Text style={{ fontSize: 13.5, color: '#475569' }}>{label}</Text>
      <Text style={{ fontSize: 13.5, fontWeight: '700', color: green ? '#16a34a' : '#0f172a' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  topBackBar: {
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a' },
  topSub: { fontSize: 12, color: '#64748b' },
  clearBtn: { padding: 6, backgroundColor: '#fef2f2', borderRadius: 8 },
  addrSubBar: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  addrText: { fontSize: 12.5, color: '#334155', flex: 1 },
  savingsStrip: { backgroundColor: '#dcfce7', paddingVertical: 8, paddingHorizontal: 16 },
  savingsText: { color: '#15803d', fontWeight: '800', fontSize: 12.5, textAlign: 'center' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeading: { fontSize: 14.5, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  modeChoice: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  modeChoiceActive: { borderColor: '#0891b2', backgroundColor: '#ecfeff' },
  modeChoiceText: { fontWeight: '800', fontSize: 12.5, color: '#334155' },
  prefBox: { marginBottom: 10 },
  cutleryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  minOrderAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  minOrderAlertText: { flex: 1, color: '#b91c1c', fontSize: 12.5, fontWeight: '700' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  itemName: { fontWeight: '800', fontSize: 14, color: '#0f172a' },
  itemAddons: { fontSize: 11.5, color: '#64748b' },
  itemPrice: { fontWeight: '800', fontSize: 13.5, color: '#0284c7', marginTop: 2 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e0f2fe', borderRadius: 8 },
  qtyBtn: { paddingHorizontal: 9, paddingVertical: 5 },
  qtyBtnText: { color: '#0369a1', fontWeight: '900', fontSize: 15 },
  qtyVal: { color: '#0f172a', fontWeight: '900', paddingHorizontal: 4 },
  addMoreRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12 },
  addMoreText: { color: '#0284c7', fontWeight: '800', fontSize: 13.5 },
  couponCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  couponTitle: { fontWeight: '800', fontSize: 14, color: '#0f172a' },
  couponSub: { fontSize: 12, color: '#64748b' },
  tabRow: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 10, padding: 3, marginBottom: 12 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#fff' },
  tabText: { fontWeight: '700', fontSize: 13, color: '#64748b' },
  tabTextActive: { color: '#0284c7', fontWeight: '900' },
  tipRow: { flexDirection: 'row', gap: 8 },
  tipChip: { flex: 1, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  tipChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  tipText: { fontWeight: '800', color: '#334155', fontSize: 13 },
  noteInput: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13.5, backgroundColor: '#f8fafc' },
  billHeading: { fontWeight: '900', fontSize: 15, color: '#0f172a', marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  totalVal: { fontSize: 17, fontWeight: '900', color: '#0284c7' },
  bottomDock: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 14, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  checkoutBtn: { backgroundColor: '#16a34a', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  checkoutBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, backgroundColor: '#f8fafc' },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a', marginBottom: 8 },
  emptySub: { fontSize: 13.5, color: '#64748b', textAlign: 'center', marginBottom: 20 },
  primaryBtn: { backgroundColor: '#0284c7', paddingHorizontal: 22, paddingVertical: 13, borderRadius: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '900' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: '900' },
  applyBtn: { backgroundColor: '#0284c7', borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center' },
  applyBtnText: { color: '#fff', fontWeight: '800' },
  couponOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#f0f9ff',
    marginBottom: 8,
  },
});
