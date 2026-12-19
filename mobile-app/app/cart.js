import React, { useMemo, useState } from 'react';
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
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  Home,
  PlusCircle,
  Receipt,
  Sparkles,
  Store,
  Tag,
  Trash2,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { calculateMobileBill, round2, sanitizeMoney } from '../src/utils/billing';
import { haptic } from '../src/utils/haptics';

function VegNonVegIcon({ veg }) {
  const color = veg ? '#16A34A' : '#DC2626';
  return (
    <View style={[styles.dietSquare, { borderColor: color }]}>
      {veg ? (
        <View style={[styles.dietCircle, { backgroundColor: color }]} />
      ) : (
        <View style={[styles.dietTriangle, { borderBottomColor: color }]} />
      )}
    </View>
  );
}

export default function CartScreen() {
  const router = useRouter();
  const {
    user,
    cart,
    foodItems,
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
    autoTipEnabled,
    setAutoTipEnabled,
    walletApplied,
    setWalletApplied,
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
  } = useApp();

  const [bottomTab, setBottomTab] = useState('tip'); // 'tip' | 'instructions'
  const [showOtherTip, setShowOtherTip] = useState(false);
  const [otherTipText, setOtherTipText] = useState('');
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [customCoupon, setCustomCoupon] = useState(appliedCoupon || '');
  const [walletInput, setWalletInput] = useState(walletApplied > 0 ? String(walletApplied) : '');
  const [walletError, setWalletError] = useState('');
  const [billExpanded, setBillExpanded] = useState(true);
  const [gstExpanded, setGstExpanded] = useState(false);

  const primaryShopObj = shops.find((s) => s.id === cart[0]?.shopId);
  const canDelivery = primaryShopObj?.allowDelivery !== false;
  const canTakeAway = primaryShopObj?.allowTakeAway !== false;
  const resolvedOrderType =
    !canDelivery && canTakeAway
      ? 'takeaway'
      : canDelivery && !canTakeAway
      ? 'delivery'
      : orderType;

  const userWalletBal = Math.max(0, round2(Number(user?.walletBalance || 0)));

  const normalizedCode = (appliedCoupon || '').trim().toUpperCase();
  const userOrdersList = useMemo(
    () =>
      orders.filter(
        (o) =>
          user &&
          ((o.customerPhone && o.customerPhone === user.phone) ||
            (o.customerEmail && o.customerEmail === user.email) ||
            (o.customer && o.customer === user.contact))
      ),
    [orders, user]
  );
  const couponUseCount = normalizedCode
    ? userOrdersList.filter((o) => (o.couponCode || '').toUpperCase() === normalizedCode).length
    : 0;

  const bill = useMemo(
    () =>
      calculateMobileBill(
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
          maxWalletBalance: userWalletBal,
        }
      ),
    [
      cart,
      shops,
      zones,
      coupons,
      location.label,
      appliedCoupon,
      tipAmount,
      walletApplied,
      userOrdersList.length,
      couponUseCount,
      resolvedOrderType,
      userWalletBal,
    ]
  );

  const shop = bill.primaryShop || primaryShopObj;
  const activeCoupons = coupons.filter((c) => c.isActive !== false);
  const bestCoupon = activeCoupons[0];

  const handleApplyWallet = (valOverride = null) => {
    setWalletError('');
    const raw = valOverride !== null ? valOverride : walletInput;
    const requested = sanitizeMoney(raw);
    if (requested <= 0) {
      haptic.light();
      setWalletApplied(0);
      setWalletInput('');
      return;
    }
    if (requested > userWalletBal) {
      haptic.error();
      setWalletError(`Insufficient balance. Available: €${userWalletBal.toFixed(2)}`);
      return;
    }
    haptic.success();
    const capped = round2(Math.min(requested, userWalletBal, bill.beforeWalletTotal));
    setWalletApplied(capped);
    setWalletInput(String(capped));
  };

  const handleRemoveWallet = () => {
    setWalletError('');
    setWalletApplied(0);
    setWalletInput('');
  };

  if (cart.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <View style={styles.topHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={21} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.shopTitle}>Your Cart</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptySub}>
            Add delicious items from our restaurants to see offers &amp; checkout.
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(tabs)/food')}>
            <Text style={styles.primaryBtnText}>Browse Restaurants</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#FFFFFF" />

      {/* Top Header matching Screenshots 1 & 2 */}
      <View style={styles.topHeader}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={21} color="#111827" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.shopTitle} numberOfLines={1}>
              {shop?.name || cart[0]?.shopName || 'zu Food'}
            </Text>
            <Text style={styles.shopTime}>{shop?.time || '15-25 min'}</Text>
          </View>
          <TouchableOpacity onPress={clearCart} style={styles.clearBtn}>
            <Trash2 size={15} color="#DC2626" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.addrBar} onPress={() => setEditingLocation(true)}>
          <Home size={14} color="#111827" />
          <Text style={styles.addrText} numberOfLines={1}>
            <Text style={{ fontWeight: '800', color: '#111827' }}>Home</Text> | {location.label}
          </Text>
          <ChevronDown size={15} color="#6B7280" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Plus / Savings Card matching Screenshot 2 */}
        <View style={styles.plusBanner}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="#16A34A" />
              <Text style={styles.plusBrand}>zu online</Text>
              <View style={styles.plusBadge}>
                <Text style={styles.plusBadgeText}>Plus</Text>
              </View>
            </View>
            <Text style={styles.plusTitle}>
              {bill.totalSaved > 0
                ? `Saving €${bill.totalSaved.toFixed(2)} on this order!`
                : 'Save on Delivery Fees & Offers'}
            </Text>
            <Text style={styles.plusSub}>
              {bill.deliveryFee === 0
                ? 'Free delivery unlocked for your cart'
                : `Apply FREEDEL or check coupons below`}
            </Text>
            {bestCoupon && !bill.coupon && (
              <TouchableOpacity
                style={styles.plusBtn}
                onPress={() => {
                  setAppliedCoupon(bestCoupon.code);
                  setCustomCoupon(bestCoupon.code);
                }}
              >
                <Text style={styles.plusBtnText}>Apply {bestCoupon.code}</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.plusRiderCircle}>
            <Bike size={30} color="#16A34A" />
          </View>
        </View>

        {/* Cart Items + Add More + Restaurant Instructions Card */}
        <View style={styles.card}>
          {cart.map((item, idx) => {
            const key = item.cartKey || item.id;
            const srcItem = foodItems.find((f) => f.id === item.id);
            const isVeg =
              String(srcItem?.itemType || srcItem?.dietaryNote || '').toLowerCase() === 'veg';
            const atLimit =
              Number(item.maxPurchaseLimit) > 0 && item.qty >= Number(item.maxPurchaseLimit);

            return (
              <View
                key={key}
                style={[styles.itemRow, idx < cart.length - 1 && styles.itemDivider]}
              >
                <VegNonVegIcon veg={isVeg} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {!!item.addonsText && <Text style={styles.itemSub}>{item.addonsText}</Text>}
                </View>

                <View style={styles.qtyPill}>
                  <TouchableOpacity
                    style={styles.qtyPillBtn}
                    onPress={() => updateCartQty(key, -1)}
                  >
                    <Text style={styles.qtyPillOp}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyPillVal}>{item.qty}</Text>
                  <TouchableOpacity
                    disabled={atLimit}
                    style={[styles.qtyPillBtn, atLimit && { opacity: 0.35 }]}
                    onPress={() => updateCartQty(key, 1)}
                  >
                    <Text style={styles.qtyPillOp}>+</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.itemTotal}>€{(Number(item.price) * item.qty).toFixed(2)}</Text>
                <TouchableOpacity onPress={() => deleteCartItem(key)} style={{ padding: 4 }}>
                  <Trash2 size={14} color="#EF4444" />
                </TouchableOpacity>
              </View>
            );
          })}

          <View style={styles.cardSubDivider} />

          <TouchableOpacity
            style={styles.addMoreRow}
            onPress={() => {
              haptic.light();
              router.push(shop ? `/shop/${shop.id}` : '/(tabs)/food');
            }}
          >
            <PlusCircle size={17} color="#007AFF" />
            <Text style={styles.addMoreText}>Add More Items</Text>
            <ChevronRight size={17} color="#007AFF" style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>

          <View style={styles.cardSubDivider} />

          <View style={styles.inlineNoteRow}>
            <FileText size={16} color="#9CA3AF" />
            <TextInput
              style={styles.inlineNoteInput}
              placeholder="Write instructions for the restaurant e.g. less spicy, no onion..."
              placeholderTextColor="#9CA3AF"
              value={restaurantNote}
              onChangeText={setRestaurantNote}
            />
          </View>
        </View>

        {/* Order Mode & Preferences */}
        {shop && (
          <View style={styles.card}>
            <Text style={styles.sectionSmallLabel}>ORDER PREFERENCES</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              {canDelivery && (
                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    resolvedOrderType === 'delivery' && styles.modeBtnActive,
                  ]}
                  onPress={() => setOrderType('delivery')}
                >
                  <Bike size={15} color={resolvedOrderType === 'delivery' ? '#15803D' : '#4B5563'} />
                  <Text
                    style={[
                      styles.modeText,
                      resolvedOrderType === 'delivery' && { color: '#15803D' },
                    ]}
                  >
                    Delivery
                  </Text>
                </TouchableOpacity>
              )}
              {canTakeAway && (
                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    resolvedOrderType === 'takeaway' && styles.modeBtnActive,
                  ]}
                  onPress={() => setOrderType('takeaway')}
                >
                  <Store size={15} color={resolvedOrderType === 'takeaway' ? '#15803D' : '#4B5563'} />
                  <Text
                    style={[
                      styles.modeText,
                      resolvedOrderType === 'takeaway' && { color: '#15803D' },
                    ]}
                  >
                    Take Away (Free)
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {shop.allowScheduledOrder && (
              <View style={{ marginTop: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Calendar size={14} color="#0284c7" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#374151' }}>
                    Scheduled Order (Optional)
                  </Text>
                </View>
                <TextInput
                  style={styles.noteInput}
                  placeholder="Leave blank for Deliver Now, or e.g. Today 19:30"
                  value={scheduledFor}
                  onChangeText={setScheduledFor}
                />
              </View>
            )}

            {shop.allowCutlery && (
              <View style={styles.cutleryRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <UtensilsCrossed size={15} color="#16A34A" />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#111827' }}>
                    Request Cutlery / Napkins
                  </Text>
                </View>
                <Switch
                  value={needCutlery}
                  onValueChange={setNeedCutlery}
                  trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
                  thumbColor={needCutlery ? '#16A34A' : '#F8FAFC'}
                />
              </View>
            )}
          </View>
        )}

        {/* OFFERS & BENEFITS Section */}
        <Text style={styles.outerLabel}>OFFERS &amp; BENEFITS</Text>
        <View style={styles.card}>
          <View style={styles.offerRow}>
            <Tag size={18} color="#007AFF" />
            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={() => {
                haptic.light();
                setShowCouponModal(true);
              }}
            >
              <Text style={styles.offerTitle}>
                {bill.coupon
                  ? `Applied: ${bill.coupon.code} (Saved €${bill.couponDiscount.toFixed(2)})`
                  : bestCoupon
                  ? `Save on this order with ${bestCoupon.code}`
                  : 'Apply Promo / Coupon Code'}
              </Text>
              <Text style={styles.offerSub}>View all coupons ›</Text>
            </TouchableOpacity>

            {appliedCoupon ? (
              <TouchableOpacity
                style={styles.removeSmallBtn}
                onPress={() => {
                  haptic.light();
                  setAppliedCoupon('');
                  setCustomCoupon('');
                }}
              >
                <Text style={styles.removeSmallText}>Remove</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.applySmallBtn}
                onPress={() => {
                  if (bestCoupon) {
                    setAppliedCoupon(bestCoupon.code);
                    setCustomCoupon(bestCoupon.code);
                  } else {
                    setShowCouponModal(true);
                  }
                }}
              >
                <Text style={styles.applySmallText}>Apply</Text>
              </TouchableOpacity>
            )}
          </View>

          {!!bill.couponError && (
            <View style={styles.couponErrBox}>
              <AlertTriangle size={14} color="#DC2626" />
              <Text style={styles.couponErrText}>{bill.couponError}</Text>
            </View>
          )}
        </View>

        {/* zu Wallet Update / Remove Card */}
        <Text style={styles.outerLabel}>ZU WALLET</Text>
        <View style={styles.card}>
          <View style={styles.walletHeadRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Wallet size={18} color="#0284c7" />
              <Text style={styles.offerTitle}>
                zu Wallet (Avail: €{userWalletBal.toFixed(2)})
              </Text>
            </View>
            {bill.walletUsed > 0 && (
              <TouchableOpacity style={styles.removeSmallBtn} onPress={handleRemoveWallet}>
                <Text style={styles.removeSmallText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <TextInput
              style={[styles.noteInput, { flex: 1 }]}
              placeholder={`Enter amount (max €${Math.min(userWalletBal, bill.beforeWalletTotal).toFixed(2)})`}
              value={walletInput}
              onChangeText={(txt) => {
                setWalletError('');
                setWalletInput(txt);
              }}
              keyboardType="decimal-pad"
            />
            <TouchableOpacity
              style={styles.walletApplyBtn}
              onPress={() => handleApplyWallet()}
            >
              <Text style={styles.walletApplyText}>
                {bill.walletUsed > 0 ? 'Update' : 'Apply'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.walletMaxBtn}
              onPress={() => {
                const maxUse = round2(Math.min(userWalletBal, bill.beforeWalletTotal));
                handleApplyWallet(String(maxUse));
              }}
            >
              <Text style={styles.walletMaxText}>Max</Text>
            </TouchableOpacity>
          </View>
          {!!walletError && <Text style={styles.errLine}>{walletError}</Text>}
          {bill.walletUsed > 0 && (
            <Text style={styles.walletAppliedHint}>
              ✓ €{bill.walletUsed.toFixed(2)} will be deducted from your zu Wallet
            </Text>
          )}
        </View>

        {/* Tip / Instructions Tabbed Card (Exact Match to Screenshot 1 & 2) */}
        <View style={styles.card}>
          <View style={styles.pillTabs}>
            <TouchableOpacity
              style={[styles.pillTab, bottomTab === 'tip' && styles.pillTabActive]}
              onPress={() => setBottomTab('tip')}
            >
              <Text style={[styles.pillTabText, bottomTab === 'tip' && styles.pillTabTextActive]}>
                Tip
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pillTab, bottomTab === 'instructions' && styles.pillTabActive]}
              onPress={() => setBottomTab('instructions')}
            >
              <Text
                style={[
                  styles.pillTabText,
                  bottomTab === 'instructions' && styles.pillTabTextActive,
                ]}
              >
                Instructions
              </Text>
            </TouchableOpacity>
          </View>

          {bottomTab === 'tip' ? (
            <>
              <Text style={styles.tipDesc}>
                You&apos;ve made their days! 100% of the tip will go to your delivery partner for this
                and future orders.
              </Text>
              <View style={styles.tipRow}>
                {[1, 2, 3, 5].map((amt) => {
                  const active = !showOtherTip && tipAmount === amt;
                  return (
                    <TouchableOpacity
                      key={amt}
                      style={[styles.tipChip, active && styles.tipChipActive]}
                      onPress={() => {
                        setShowOtherTip(false);
                        setTipAmount(tipAmount === amt ? 0 : amt);
                      }}
                    >
                      <Text style={[styles.tipChipText, active && styles.tipChipTextActive]}>
                        €{amt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity
                  style={[styles.tipChip, showOtherTip && styles.tipChipActive]}
                  onPress={() => setShowOtherTip((o) => !o)}
                >
                  <Text style={[styles.tipChipText, showOtherTip && styles.tipChipTextActive]}>
                    Other
                  </Text>
                </TouchableOpacity>
              </View>

              {showOtherTip && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <TextInput
                    style={[styles.noteInput, { flex: 1 }]}
                    placeholder="Custom tip (€)"
                    value={otherTipText}
                    onChangeText={(txt) => {
                      setOtherTipText(txt);
                      setTipAmount(txt);
                    }}
                    keyboardType="decimal-pad"
                  />
                  <TouchableOpacity
                    style={styles.removeSmallBtn}
                    onPress={() => {
                      setOtherTipText('');
                      setTipAmount(0);
                      setShowOtherTip(false);
                    }}
                  >
                    <Text style={styles.removeSmallText}>Clear</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={styles.autoTipRow}
                onPress={() => setAutoTipEnabled((prev) => !prev)}
              >
                <View style={[styles.checkbox, Boolean(autoTipEnabled) && styles.checkboxChecked]}>
                  {Boolean(autoTipEnabled) && <Check size={12} color="#fff" />}
                </View>
                <Text style={styles.autoTipText}>Add this tip automatically to future orders</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={{ gap: 10 }}>
              <TextInput
                style={styles.noteInput}
                placeholder="Delivery instructions for rider (e.g. Ring bell, Call on arrival)"
                value={deliveryNote}
                onChangeText={setDeliveryNote}
              />
            </View>
          )}
        </View>

        {/* Expandable "To Pay €..." Bill Summary Card (Exact Match to Screenshot 1) */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.billHeaderRow}
            onPress={() => setBillExpanded((e) => !e)}
            activeOpacity={0.8}
          >
            <View style={styles.receiptIconBox}>
              <Receipt size={16} color="#16A34A" />
            </View>
            <Text style={styles.billHeaderTitle}>To Pay €{bill.grandTotal.toFixed(2)}</Text>
            {billExpanded ? (
              <ChevronUp size={18} color="#4B5563" />
            ) : (
              <ChevronDown size={18} color="#4B5563" />
            )}
          </TouchableOpacity>

          {billExpanded && (
            <View style={{ marginTop: 12 }}>
              <BillRow label="Item Total" value={`€${bill.itemSubtotal.toFixed(2)}`} />
              {bill.couponDiscount > 0 && (
                <BillRow
                  label={`Coupon Discount (${bill.coupon?.code || ''})`}
                  value={`-€${bill.couponDiscount.toFixed(2)}`}
                  green
                />
              )}
              <BillRow
                label={`Delivery Charges${shop?.distanceKm ? ` | ${shop.distanceKm} kms` : ''}`}
                value={bill.deliveryFee === 0 ? 'FREE' : `€${bill.deliveryFee.toFixed(2)}`}
                green={bill.deliveryFee === 0}
              />

              <TouchableOpacity
                style={styles.billRow}
                onPress={() => setGstExpanded((g) => !g)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.billLabelDashed}>GST &amp; Other Charges</Text>
                  <ChevronDown size={13} color="#6B7280" />
                </View>
                <Text style={styles.billVal}>
                  €{round2(bill.gst + bill.platformFee).toFixed(2)}
                </Text>
              </TouchableOpacity>

              {gstExpanded && (
                <View style={styles.gstSubBox}>
                  <BillRow
                    label={bill.gstEnabled ? `GST (${bill.gstPercent}%)` : 'GST (0%)'}
                    value={`€${bill.gst.toFixed(2)}`}
                  />
                  <BillRow label="Platform Fee" value={`€${bill.platformFee.toFixed(2)}`} />
                </View>
              )}

              {bill.tip > 0 && (
                <BillRow label="Delivery Partner Tip" value={`€${bill.tip.toFixed(2)}`} />
              )}
              {bill.walletUsed > 0 && (
                <BillRow
                  label="zu Wallet Applied"
                  value={`-€${bill.walletUsed.toFixed(2)}`}
                  green
                />
              )}

              <View style={styles.divider} />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>To Pay</Text>
                <Text style={styles.totalVal}>€{bill.grandTotal.toFixed(2)}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Minimum Order Warning */}
        {bill.belowMinOrder && (
          <View style={styles.minOrderAlert}>
            <AlertTriangle size={16} color="#B45309" />
            <Text style={styles.minOrderText}>
              Minimum order for {shop?.name} is €{bill.minOrderAmount.toFixed(2)}. Add €
              {(bill.minOrderAmount - bill.itemSubtotal).toFixed(2)} more to proceed.
            </Text>
          </View>
        )}

        {/* Cancellation Note matching Screenshot 1 */}
        <View style={styles.cancelNoteWrap}>
          <Text style={styles.cancelNoteTitle}>Cancellation note</Text>
          <Text style={styles.cancelNoteBody}>
            Cancel within 60 seconds of ordering and no fee is charged. Please review your order and
            address first.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Total Amount + Green "Proceed to Pay >" Bar */}
      <View style={styles.bottomDock}>
        <View>
          <Text style={styles.bottomTotalLabel}>Total Amount</Text>
          <Text style={styles.bottomTotalVal}>€{bill.grandTotal.toFixed(2)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.proceedBtn, bill.belowMinOrder && { opacity: 0.45 }]}
          disabled={bill.belowMinOrder}
          onPress={() => {
            haptic.medium();
            router.push('/checkout');
          }}
          activeOpacity={0.88}
        >
          <Text style={styles.proceedBtnText}>Proceed to Pay ›</Text>
        </TouchableOpacity>
      </View>

      {/* Coupons Modal */}
      <Modal
        visible={showCouponModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCouponModal(false)}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Apply Promo Coupon</Text>
              <TouchableOpacity onPress={() => setShowCouponModal(false)}>
                <X size={20} color="#64748B" />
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
                style={styles.modalApplyBtn}
                onPress={() => {
                  setAppliedCoupon(customCoupon.trim().toUpperCase());
                  setShowCouponModal(false);
                }}
              >
                <Text style={styles.modalApplyText}>Apply</Text>
              </TouchableOpacity>
            </View>

            {!!appliedCoupon && (
              <TouchableOpacity
                style={styles.clearCouponRow}
                onPress={() => {
                  setAppliedCoupon('');
                  setCustomCoupon('');
                  setShowCouponModal(false);
                }}
              >
                <Text style={styles.clearCouponText}>Remove Current Coupon ({appliedCoupon})</Text>
              </TouchableOpacity>
            )}

            <ScrollView style={{ maxHeight: 280 }}>
              {activeCoupons.map((c) => (
                <TouchableOpacity
                  key={c.code}
                  style={styles.couponOption}
                  onPress={() => {
                    setAppliedCoupon(c.code);
                    setCustomCoupon(c.code);
                    setShowCouponModal(false);
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.couponOptionCode}>{c.code}</Text>
                    <Text style={styles.couponTapText}>TAP TO APPLY</Text>
                  </View>
                  <Text style={styles.couponOptionDesc}>
                    {c.description ||
                      `Min purchase €${Number(c.minPurchase ?? c.minOrder ?? 0).toFixed(0)}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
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
      <Text style={[styles.billVal, green && { color: '#16A34A', fontWeight: '800' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  topHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { padding: 4 },
  shopTitle: { fontSize: 17, fontWeight: '900', color: '#111827' },
  shopTime: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  clearBtn: { padding: 8, backgroundColor: '#FEF2F2', borderRadius: 10 },
  addrBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  addrText: { flex: 1, fontSize: 12.5, color: '#6B7280' },
  scroll: { flex: 1, backgroundColor: '#F8FAFC' },
  plusBanner: {
    backgroundColor: '#ECFDF5',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  plusBrand: { fontSize: 15, fontWeight: '900', color: '#111827' },
  plusBadge: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  plusBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  plusTitle: { fontSize: 15, fontWeight: '900', color: '#111827', marginTop: 6 },
  plusSub: { fontSize: 12, color: '#4B5563', marginTop: 2 },
  plusBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#16A34A',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    marginTop: 10,
  },
  plusBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  plusRiderCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  itemDivider: { borderBottomWidth: 1, borderBottomColor: '#F3F4F6', paddingBottom: 12, marginBottom: 4 },
  dietSquare: {
    width: 16,
    height: 16,
    borderWidth: 1.5,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietCircle: { width: 7, height: 7, borderRadius: 4 },
  dietTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  itemName: { fontSize: 14.5, fontWeight: '800', color: '#111827' },
  itemSub: { fontSize: 11.5, color: '#6B7280', marginTop: 2 },
  qtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 8,
  },
  qtyPillBtn: { paddingHorizontal: 9, paddingVertical: 4 },
  qtyPillOp: { color: '#16A34A', fontWeight: '900', fontSize: 15 },
  qtyPillVal: { fontWeight: '800', fontSize: 13, color: '#111827', minWidth: 16, textAlign: 'center' },
  itemTotal: { fontWeight: '800', fontSize: 14, color: '#111827', minWidth: 52, textAlign: 'right' },
  cardSubDivider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 10 },
  addMoreRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  addMoreText: { fontSize: 14, fontWeight: '800', color: '#007AFF' },
  inlineNoteRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inlineNoteInput: { flex: 1, fontSize: 12.5, color: '#111827', paddingVertical: 4 },
  sectionSmallLabel: { fontSize: 11.5, fontWeight: '800', color: '#6B7280', letterSpacing: 0.6 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  modeBtnActive: { borderColor: '#16A34A', backgroundColor: '#F0FDF4' },
  modeText: { fontWeight: '800', fontSize: 13, color: '#4B5563' },
  noteInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#F9FAFB',
    fontSize: 13,
    color: '#111827',
  },
  cutleryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  outerLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#6B7280',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 2,
  },
  offerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  offerTitle: { fontSize: 14.5, fontWeight: '800', color: '#111827' },
  offerSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  applySmallBtn: {
    backgroundColor: 'rgba(224, 242, 254, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 999,
  },
  applySmallText: { color: '#007AFF', fontWeight: '800', fontSize: 13 },
  removeSmallBtn: {
    backgroundColor: 'rgba(254, 226, 226, 0.78)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: 'rgba(248, 113, 113, 0.45)',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  removeSmallText: { color: '#DC2626', fontWeight: '800', fontSize: 12 },
  couponErrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    padding: 9,
    borderRadius: 9,
    marginTop: 10,
  },
  couponErrText: { flex: 1, color: '#DC2626', fontSize: 12, fontWeight: '700' },
  walletHeadRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  walletApplyBtn: {
    backgroundColor: 'rgba(2, 132, 199, 0.88)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    paddingHorizontal: 16,
    borderRadius: 999,
    justifyContent: 'center',
  },
  walletApplyText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  walletMaxBtn: {
    backgroundColor: 'rgba(224, 242, 254, 0.85)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(125, 211, 252, 0.5)',
    paddingHorizontal: 13,
    borderRadius: 999,
    justifyContent: 'center',
  },
  walletMaxText: { color: '#0284c7', fontWeight: '800', fontSize: 12 },
  errLine: { color: '#DC2626', fontSize: 12, fontWeight: '700', marginTop: 6 },
  walletAppliedHint: { color: '#16A34A', fontSize: 12, fontWeight: '700', marginTop: 8 },
  pillTabs: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 999,
    padding: 3,
    marginBottom: 14,
  },
  pillTab: { flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: 'center' },
  pillTabActive: { backgroundColor: '#111827' },
  pillTabText: { fontSize: 13, fontWeight: '800', color: '#374151' },
  pillTabTextActive: { color: '#FFFFFF' },
  tipDesc: { fontSize: 12.5, color: '#374151', lineHeight: 18, marginBottom: 12 },
  tipRow: { flexDirection: 'row', gap: 8 },
  tipChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  tipChipActive: { backgroundColor: '#111827', borderColor: '#111827' },
  tipChipText: { fontWeight: '800', fontSize: 13, color: '#111827' },
  tipChipTextActive: { color: '#FFFFFF' },
  autoTipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  autoTipText: { fontSize: 12.5, color: '#374151', fontWeight: '600' },
  billHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  receiptIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  billHeaderTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: '#111827' },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  billLabel: { fontSize: 13.5, color: '#4B5563' },
  billLabelDashed: { fontSize: 13.5, color: '#4B5563', textDecorationLine: 'underline' },
  billVal: { fontSize: 13.5, fontWeight: '700', color: '#111827' },
  gstSubBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 16, fontWeight: '900', color: '#111827' },
  totalVal: { fontSize: 17, fontWeight: '900', color: '#111827' },
  minOrderAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  minOrderText: { flex: 1, color: '#92400E', fontSize: 12.5, fontWeight: '700' },
  cancelNoteWrap: { paddingHorizontal: 4, marginBottom: 14 },
  cancelNoteTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6B7280',
    textDecorationLine: 'underline',
    marginBottom: 4,
  },
  cancelNoteBody: { fontSize: 11.5, color: '#9CA3AF', lineHeight: 16 },
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomTotalLabel: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
  bottomTotalVal: { fontSize: 21, fontWeight: '900', color: '#111827' },
  proceedBtn: {
    backgroundColor: 'rgba(22, 163, 74, 0.90)',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.68)',
    borderColor: 'rgba(74, 222, 128, 0.50)',
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 999,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  proceedBtnText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    backgroundColor: '#F8FAFC',
  },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#111827', marginBottom: 6 },
  emptySub: { textAlign: 'center', color: '#6B7280', marginBottom: 18 },
  primaryBtn: {
    backgroundColor: 'rgba(22, 163, 74, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(74, 222, 128, 0.48)',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
  },
  primaryBtnText: { color: '#fff', fontWeight: '900' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 17, fontWeight: '900', color: '#111827' },
  modalApplyBtn: {
    backgroundColor: 'rgba(22, 163, 74, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(74, 222, 128, 0.48)',
    borderRadius: 999,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  modalApplyText: { color: '#fff', fontWeight: '800' },
  clearCouponRow: {
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  clearCouponText: { color: '#DC2626', fontWeight: '800', fontSize: 12.5 },
  couponOption: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 8,
  },
  couponOptionCode: { fontWeight: '900', color: '#15803D', fontSize: 14 },
  couponTapText: { fontWeight: '800', color: '#16A34A', fontSize: 11 },
  couponOptionDesc: { fontSize: 12, color: '#4B5563', marginTop: 3 },
});
