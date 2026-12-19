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
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import {
  ArrowLeft,
  Banknote,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Info,
  Landmark,
  Plus,
  Receipt,
  Sparkles,
  Wallet,
} from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { calculateMobileBill, round2, sanitizeMoney } from '../src/utils/billing';
import { haptic } from '../src/utils/haptics';

// Placeholder hook for future Razorpay integration (GPay, PhonePe, Cards, Netbanking)
async function initiateRazorpayCheckout({ method, amount, orderDraft }) {
  // When Razorpay SDK / backend order-create endpoint is connected:
  // 1. Call POST /api/payments/razorpay/order with { amount, receipt: orderDraft.id, method }
  // 2. Open RazorpayCheckout.open({ key, order_id, amount: Math.round(amount * 100), prefill, method })
  // 3. Verify signature on backend before calling finalize('Razorpay (' + method + ')', 'Paid')
  return {
    ready: false,
    method,
    amount,
    orderDraft,
    message:
      'Online payments (GPay, PhonePe, Cards & Netbanking via Razorpay) will be activated soon. Please select Pay on Delivery (Cash/UPI) or apply zu Wallet.',
  };
}

function GPayBadge() {
  return (
    <View style={styles.upiLogoBox}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path
          d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-1 2.3-2.1 3v2.5h3.4c2-1.8 3-4.5 3-7.4z"
          fill="#4285F4"
        />
        <Path
          d="M12 22c2.8 0 5.1-.9 6.8-2.4l-3.4-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.6C4.5 19.8 8 22 12 22z"
          fill="#34A853"
        />
        <Path
          d="M6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H2.8C2.1 8.9 1.8 10.4 1.8 12s.3 3.1 1 4.5l3.5-2.6z"
          fill="#FBBC05"
        />
        <Path
          d="M12 5.9c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 2.9 14.8 2 12 2 8 2 4.5 4.2 2.8 7.5l3.5 2.6C7.1 7.7 9.4 5.9 12 5.9z"
          fill="#EA4335"
        />
      </Svg>
    </View>
  );
}

function PhonePeBadge() {
  return (
    <View style={[styles.upiLogoBox, { backgroundColor: '#5f259f', borderRadius: 14 }]}>
      <Text style={{ color: '#fff', fontWeight: '900', fontSize: 15 }}>पे</Text>
    </View>
  );
}

function OrderPlacedCelebration({ placedInfo, onTrack, onHome }) {
  const scaleAnim = useRef(new Animated.Value(0.25)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const burstAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 75,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(burstAnim, {
        toValue: 1,
        duration: 750,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [burstAnim, fadeAnim, pulseAnim, scaleAnim, slideAnim]);

  const dots = [
    { dx: -68, dy: -52, color: '#22c55e', size: 10 },
    { dx: 66, dy: -46, color: '#f97316', size: 9 },
    { dx: -76, dy: 24, color: '#0ea5e9', size: 8 },
    { dx: 74, dy: 28, color: '#eab308', size: 10 },
    { dx: 0, dy: -74, color: '#10b981', size: 8 },
    { dx: -44, dy: 62, color: '#ec4899', size: 7 },
    { dx: 46, dy: 64, color: '#8b5cf6', size: 7 },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.celebrationWrap}>
        <View style={styles.animStage}>
          <Animated.View
            style={[
              styles.pulseHalo,
              { transform: [{ scale: pulseAnim }] },
            ]}
          />
          {dots.map((d, idx) => (
            <Animated.View
              key={idx}
              style={{
                position: 'absolute',
                width: d.size,
                height: d.size,
                borderRadius: d.size / 2,
                backgroundColor: d.color,
                opacity: burstAnim.interpolate({
                  inputRange: [0, 0.4, 1],
                  outputRange: [0, 1, 0.85],
                }),
                transform: [
                  {
                    translateX: burstAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, d.dx],
                    }),
                  },
                  {
                    translateY: burstAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, d.dy],
                    }),
                  },
                  {
                    scale: burstAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0.2, 1.2, 1],
                    }),
                  },
                ],
              }}
            />
          ))}

          <Animated.View style={[styles.successCircle, { transform: [{ scale: scaleAnim }] }]}>
            <Check size={44} color="#ffffff" strokeWidth={3.2} />
          </Animated.View>
        </View>

        <Animated.View
          style={{
            alignItems: 'center',
            width: '100%',
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          <Text style={styles.celTitle}>Order Confirmed!</Text>
          <Text style={styles.celSub}>
            Order <Text style={{ fontWeight: '900', color: '#0f172a' }}>{placedInfo.orderId}</Text> •{' '}
            {placedInfo.method}
          </Text>

          <View style={styles.celReceiptCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Sparkles size={16} color="#15803d" />
              <Text style={styles.celSavedLabel}>
                {placedInfo.saved > 0
                  ? `You Saved €${Number(placedInfo.saved).toFixed(2)} on this order!`
                  : 'Order sent to kitchen & Rider'}
              </Text>
            </View>
            <Text style={styles.celAmountLine}>
              Amount Payable: €{Number(placedInfo.total || 0).toFixed(2)}
            </Text>
          </View>

          <TouchableOpacity style={styles.trackBtn} onPress={onTrack} activeOpacity={0.9}>
            <Text style={styles.trackBtnText}>Track Order Live →</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.homeLinkBtn} onPress={onHome}>
            <Text style={styles.homeLinkText}>Back to Home</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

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

  // Default to COD because Razorpay online gateways are currently in preview / coming soon
  const [selectedMethod, setSelectedMethod] = useState('COD'); // 'COD' | 'GPAY' | 'PHONEPE' | 'CARD' | 'NETBANKING'
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [walletInput, setWalletInput] = useState(walletApplied ? String(walletApplied) : '');
  const [walletError, setWalletError] = useState('');
  const [gatewayNotice, setGatewayNotice] = useState('');
  const [placedInfo, setPlacedInfo] = useState(null);
  const [placing, setPlacing] = useState(false);
  const submittingRef = useRef(false);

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

  const userWalletBal = Math.max(0, round2(Number(user?.walletBalance || 0)));
  const totalItemsQty = cart.reduce((s, it) => s + Math.max(0, Number(it.qty || 0)), 0);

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
      maxWalletBalance: userWalletBal,
    }
  );

  const applyWallet = () => {
    setWalletError('');
    const amt = sanitizeMoney(walletInput);
    if (amt <= 0) {
      setWalletApplied(0);
      setWalletInput('');
      return;
    }
    if (amt > userWalletBal) {
      setWalletError(`Insufficient balance. Available: €${userWalletBal.toFixed(2)}`);
      return;
    }
    const capped = round2(Math.min(amt, bill.beforeWalletTotal, userWalletBal));
    setWalletApplied(capped);
    setWalletInput(String(capped));
  };

  const applyMaxWallet = () => {
    setWalletError('');
    const maxUsable = round2(Math.min(userWalletBal, bill.beforeWalletTotal));
    if (maxUsable <= 0) {
      setWalletError('No wallet balance available.');
      return;
    }
    setWalletApplied(maxUsable);
    setWalletInput(String(maxUsable));
  };

  const removeWallet = () => {
    setWalletError('');
    setWalletApplied(0);
    setWalletInput('');
  };

  const handleSelectOnlinePlaceholder = (methodKey, label) => {
    haptic.selection();
    setSelectedMethod(methodKey);
    setGatewayNotice(
      `${label} via Razorpay will be enabled soon. Online payments are disabled for now — please choose Pay on Delivery (Cash/UPI) to complete your order.`
    );
  };

  const finalize = async (methodLabel, payStatus) => {
    if (submittingRef.current || cart.length === 0) return;
    submittingRef.current = true;
    setPlacing(true);
    try {
      const created = await completeOrder({
        items: cart,
        shopName: bill.primaryShop?.name || cart[0]?.shopName || 'zu Kitchen',
        bill,
        paymentMethod: methodLabel,
        paymentStatus: payStatus,
      });
      setPlacedInfo({
        orderId: created.id,
        total: bill.grandTotal,
        saved: bill.totalSaved,
        method: methodLabel,
      });
    } finally {
      setPlacing(false);
      submittingRef.current = false;
    }
  };

  const handlePayNow = async () => {
    if (cart.length === 0 || bill.belowMinOrder || placing) return;
    haptic.medium();

    if (bill.grandTotal === 0 && bill.walletUsed > 0) {
      await finalize('zu Wallet (Full Paid)', 'Paid');
      return;
    }

    if (selectedMethod === 'COD') {
      await finalize('Cash On Delivery (COD)', 'Pending on Delivery');
      return;
    }

    // Online payment buttons (GPay / PhonePe / Card / Netbanking) route through Razorpay stub
    const res = await initiateRazorpayCheckout({
      method: selectedMethod,
      amount: bill.grandTotal,
      orderDraft: { shopId: bill.primaryShop?.id || '', subtotal: bill.itemSubtotal },
    });
    if (!res.ready) {
      haptic.warning();
      setGatewayNotice(res.message);
    }
  };

  if (placedInfo) {
    return (
      <OrderPlacedCelebration
        placedInfo={placedInfo}
        onTrack={() => router.replace(`/order/${placedInfo.orderId}`)}
        onHome={() => router.replace('/(tabs)')}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Bar matching screenshot */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={21} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Payment Method</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Expandable Top Summary Pill Card */}
        <View style={styles.summaryPillCard}>
          <TouchableOpacity
            style={styles.summaryHeadRow}
            activeOpacity={0.85}
            onPress={() => setSummaryExpanded((v) => !v)}
          >
            <View style={styles.receiptIconBox}>
              <Receipt size={18} color="#16a34a" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toPayHeadline}>
                To Pay <Text style={{ fontWeight: '900' }}>€{bill.grandTotal.toFixed(2)}</Text>
              </Text>
              <Text style={styles.toPaySub} numberOfLines={1}>
                {totalItemsQty} {totalItemsQty === 1 ? 'item' : 'items'} •{' '}
                {bill.primaryShop?.name || cart[0]?.shopName || 'zu Kitchen'}
              </Text>
            </View>
            {summaryExpanded ? (
              <ChevronUp size={19} color="#64748b" />
            ) : (
              <ChevronDown size={19} color="#64748b" />
            )}
          </TouchableOpacity>

          {summaryExpanded && (
            <View style={styles.expandedBillWrap}>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Item Subtotal</Text>
                <Text style={styles.sumVal}>€{bill.itemSubtotal.toFixed(2)}</Text>
              </View>
              {bill.couponDiscount > 0 && (
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Coupon ({bill.coupon?.code})</Text>
                  <Text style={[styles.sumVal, { color: '#16a34a' }]}>-€{bill.couponDiscount.toFixed(2)}</Text>
                </View>
              )}
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Delivery Fee</Text>
                <Text style={[styles.sumVal, bill.deliveryFee === 0 && { color: '#16a34a' }]}>
                  {bill.deliveryFee === 0 ? 'FREE' : `€${bill.deliveryFee.toFixed(2)}`}
                </Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Platform Fee</Text>
                <Text style={styles.sumVal}>€{bill.platformFee.toFixed(2)}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>
                  {bill.gstEnabled === false ? 'GST (0%)' : `GST (${bill.gstPercent}%)`}
                </Text>
                <Text style={styles.sumVal}>€{bill.gst.toFixed(2)}</Text>
              </View>
              {bill.tip > 0 && (
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Delivery Tip</Text>
                  <Text style={styles.sumVal}>€{bill.tip.toFixed(2)}</Text>
                </View>
              )}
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
                  <Text style={[styles.sumVal, { color: '#0284C7' }]}>-€{bill.walletUsed.toFixed(2)}</Text>
                </View>
              )}
              <View style={styles.sumDivider} />
              <View style={styles.sumRow}>
                <Text style={styles.grandLabel}>Payable Amount</Text>
                <Text style={styles.grandVal}>€{bill.grandTotal.toFixed(2)}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Wallet Card */}
        <View style={styles.whiteCard}>
          <View style={styles.walletHeader}>
            <View style={styles.orangeIconBox}>
              <Wallet size={17} color="#007AFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardHeading}>Wallet</Text>
              <Text style={styles.walletSub}>Balance: €{userWalletBal.toFixed(2)}</Text>
            </View>
            {userWalletBal > 0 && bill.walletUsed === 0 && (
              <TouchableOpacity
                style={styles.useMaxPill}
                onPress={() => {
                  haptic.light();
                  applyMaxWallet();
                }}
              >
                <Text style={styles.useMaxText}>Use Max</Text>
              </TouchableOpacity>
            )}
            {bill.walletUsed > 0 && (
              <TouchableOpacity
                style={styles.removeWalletPill}
                onPress={() => {
                  haptic.light();
                  removeWallet();
                }}
              >
                <Text style={styles.removeWalletText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.walletInputRow}>
            <View style={styles.walletInputWrap}>
              <Text style={styles.currencyPrefix}>€</Text>
              <TextInput
                style={styles.walletTextInput}
                placeholder="Enter amount"
                placeholderTextColor="#94a3b8"
                value={walletInput}
                onChangeText={setWalletInput}
                keyboardType="decimal-pad"
              />
            </View>
            <TouchableOpacity style={styles.orangeApplyBtn} onPress={applyWallet} activeOpacity={0.85}>
              <Text style={styles.orangeApplyText}>{bill.walletUsed > 0 ? 'Update' : 'Apply'}</Text>
            </TouchableOpacity>
          </View>
          {!!walletError && <Text style={styles.errText}>{walletError}</Text>}
          {bill.walletUsed > 0 && (
            <Text style={styles.walletAppliedMsg}>
              €{bill.walletUsed.toFixed(2)} applied from your zu Wallet! Remaining to pay: €
              {bill.grandTotal.toFixed(2)}
            </Text>
          )}
        </View>

        {/* Online Payments Info Notice when Razorpay options are tapped */}
        {!!gatewayNotice && (
          <View style={styles.noticeBanner}>
            <Info size={16} color="#b45309" style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.noticeTitle}>Razorpay Online Pay Coming Soon</Text>
              <Text style={styles.noticeBody}>{gatewayNotice}</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setSelectedMethod('COD');
                setGatewayNotice('');
              }}
              style={styles.switchCodBtn}
            >
              <Text style={styles.switchCodText}>Use COD</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Pay by UPI App (Razorpay-ready buttons) */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>Pay by UPI App</Text>
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonText}>Razorpay Soon</Text>
          </View>
        </View>
        <View style={styles.groupCard}>
          <TouchableOpacity
            style={[styles.upiOptionRow, selectedMethod === 'GPAY' && styles.selectedRowOrange]}
            activeOpacity={0.8}
            onPress={() => {
              haptic.selection();
              handleSelectOnlinePlaceholder('GPAY', 'GPay');
            }}
          >
            <GPayBadge />
            <Text style={styles.optionTitle}>GPay</Text>
            <View style={{ flex: 1 }} />
            <View style={[styles.radioOuter, selectedMethod === 'GPAY' && styles.radioOuterOrange]}>
              {selectedMethod === 'GPAY' && <View style={styles.radioInnerOrange} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.upiOptionRow,
              { marginTop: 10 },
              selectedMethod === 'PHONEPE' && styles.selectedRowOrange,
            ]}
            activeOpacity={0.8}
            onPress={() => {
              haptic.selection();
              handleSelectOnlinePlaceholder('PHONEPE', 'PhonePe');
            }}
          >
            <PhonePeBadge />
            <Text style={styles.optionTitle}>PhonePe</Text>
            <View style={{ flex: 1 }} />
            <View style={[styles.radioOuter, selectedMethod === 'PHONEPE' && styles.radioOuterOrange]}>
              {selectedMethod === 'PHONEPE' && <View style={styles.radioInnerOrange} />}
            </View>
          </TouchableOpacity>
        </View>

        {/* Credit & Debit Cards */}
        <Text style={styles.sectionLabel}>Credit &amp; Debit Cards</Text>
        <TouchableOpacity
          style={[styles.actionCard, selectedMethod === 'CARD' && styles.selectedRowOrange]}
          activeOpacity={0.8}
          onPress={() => {
            haptic.selection();
            handleSelectOnlinePlaceholder('CARD', 'Credit / Debit Cards');
          }}
        >
          <View style={styles.softOrangePlusBox}>
            <Plus size={18} color="#007AFF" strokeWidth={2.5} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.orangeActionTitle}>Add New Card</Text>
            <Text style={styles.actionSub}>Save and Pay via Cards.</Text>
          </View>
        </TouchableOpacity>

        {/* More Payment Options */}
        <Text style={styles.sectionLabel}>More Payment Options</Text>
        <TouchableOpacity
          style={[styles.actionCard, selectedMethod === 'NETBANKING' && styles.selectedRowOrange]}
          activeOpacity={0.8}
          onPress={() => {
            haptic.selection();
            handleSelectOnlinePlaceholder('NETBANKING', 'Netbanking');
          }}
        >
          <View style={styles.softOrangePlusBox}>
            <Landmark size={18} color="#007AFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Netbanking</Text>
            <Text style={styles.actionSub}>Select from a list of banks</Text>
          </View>
          <ChevronRight size={18} color="#94a3b8" />
        </TouchableOpacity>

        {/* Pay on Delivery */}
        <Text style={styles.sectionLabel}>Pay on Delivery</Text>
        <TouchableOpacity
          style={[styles.actionCard, selectedMethod === 'COD' && styles.selectedRowGreen]}
          activeOpacity={0.85}
          onPress={() => {
            haptic.selection();
            setSelectedMethod('COD');
            setGatewayNotice('');
          }}
        >
          <View style={[styles.softOrangePlusBox, selectedMethod === 'COD' && { backgroundColor: '#dcfce7' }]}>
            <Banknote size={18} color={selectedMethod === 'COD' ? '#16a34a' : '#007AFF'} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Pay on Delivery (Cash/UPI)</Text>
            <Text style={styles.actionSub}>Active now • Pay when order arrives</Text>
          </View>
          <View style={[styles.radioOuter, selectedMethod === 'COD' && styles.radioOuterGreen]}>
            {selectedMethod === 'COD' && <View style={styles.radioInnerGreen} />}
          </View>
        </TouchableOpacity>

        {bill.belowMinOrder && (
          <Text style={styles.errText}>
            Minimum order amount for {bill.primaryShop?.name || 'this store'} is €
            {bill.minOrderAmount.toFixed(2)}.
          </Text>
        )}
      </ScrollView>

      {/* Bottom Sticky Pay Now Button */}
      <View style={styles.bottomDock}>
        <TouchableOpacity
          style={[
            styles.payNowBtn,
            (placing || bill.belowMinOrder || cart.length === 0) && { opacity: 0.45 },
          ]}
          onPress={handlePayNow}
          disabled={placing || bill.belowMinOrder || cart.length === 0}
          activeOpacity={0.9}
        >
          <Text style={styles.payNowText}>
            {bill.belowMinOrder
              ? `Min €${bill.minOrderAmount.toFixed(2)} Required`
              : placing
              ? 'Placing Order...'
              : bill.grandTotal === 0 && bill.walletUsed > 0
              ? `Confirm Order • €0.00 (Wallet Paid)`
              : `Pay Now  •  €${bill.grandTotal.toFixed(2)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 17.5, fontWeight: '800', color: '#0f172a' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },

  summaryPillCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
    overflow: 'hidden',
  },
  summaryHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  receiptIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toPayHeadline: { fontSize: 15.5, fontWeight: '700', color: '#0f172a' },
  toPaySub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  expandedBillWrap: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fafafa',
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  sumLabel: { fontSize: 13, color: '#475569' },
  sumVal: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  sumDivider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 7 },
  grandLabel: { fontSize: 14.5, fontWeight: '900', color: '#0f172a' },
  grandVal: { fontSize: 15, fontWeight: '900', color: '#16a34a' },

  whiteCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 18,
  },
  walletHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  orangeIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeading: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  walletSub: { fontSize: 12, color: '#64748b', marginTop: 1 },
  useMaxPill: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  useMaxText: { color: '#007AFF', fontSize: 11.5, fontWeight: '800' },
  removeWalletPill: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  removeWalletText: { color: '#dc2626', fontSize: 11.5, fontWeight: '800' },
  walletInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  walletInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
    height: 46,
  },
  currencyPrefix: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginRight: 6 },
  walletTextInput: { flex: 1, fontSize: 14, color: '#0f172a', fontWeight: '600' },
  orangeApplyBtn: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 22,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  orangeApplyText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  walletAppliedMsg: { color: '#15803d', fontSize: 12, fontWeight: '700', marginTop: 8 },
  errText: { color: '#dc2626', fontSize: 12, fontWeight: '700', marginTop: 8 },

  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  noticeTitle: { fontSize: 12.5, fontWeight: '900', color: '#92400e', marginBottom: 2 },
  noticeBody: { fontSize: 11.5, color: '#78350f', lineHeight: 16 },
  switchCodBtn: {
    backgroundColor: 'rgba(22, 163, 74, 0.90)',
    borderWidth: 1.1,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(74, 222, 128, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    alignSelf: 'center',
  },
  switchCodText: { color: '#ffffff', fontSize: 11.5, fontWeight: '800' },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  comingSoonBadge: {
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 10,
  },
  comingSoonText: { fontSize: 10.5, fontWeight: '800', color: '#c2410c' },

  groupCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 18,
  },
  upiOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  upiLogoBox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: { fontSize: 14.5, fontWeight: '700', color: '#0f172a' },
  selectedRowOrange: {
    borderColor: '#38BDF8',
    backgroundColor: '#EFF6FF',
  },
  selectedRowGreen: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.6,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterOrange: { borderColor: '#007AFF' },
  radioInnerOrange: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#007AFF' },
  radioOuterGreen: { borderColor: '#16a34a' },
  radioInnerGreen: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#16a34a' },

  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    marginBottom: 18,
  },
  softOrangePlusBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orangeActionTitle: { fontSize: 14.5, fontWeight: '800', color: '#007AFF' },
  actionSub: { fontSize: 12, color: '#64748b', marginTop: 1 },

  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  payNowBtn: {
    backgroundColor: 'rgba(20, 164, 107, 0.90)',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.68)',
    borderColor: 'rgba(52, 211, 153, 0.50)',
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#14A46B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  payNowText: { color: '#ffffff', fontWeight: '900', fontSize: 15.5 },

  celebrationWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
    backgroundColor: '#f8fafc',
  },
  animStage: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  pulseHalo: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(20, 164, 107, 0.16)',
  },
  successCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#14a46b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#14a46b',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  celTitle: { fontSize: 25, fontWeight: '900', color: '#0f172a' },
  celSub: { fontSize: 13.5, color: '#64748b', textAlign: 'center', marginTop: 6, marginBottom: 16 },
  celReceiptCard: {
    width: '100%',
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 22,
  },
  celSavedLabel: { fontSize: 13.5, fontWeight: '800', color: '#047857' },
  celAmountLine: { fontSize: 13, fontWeight: '700', color: '#065f46', marginTop: 2 },
  trackBtn: {
    width: '100%',
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.68)',
    borderColor: 'rgba(56, 189, 248, 0.48)',
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  trackBtnText: { color: '#ffffff', fontWeight: '900', fontSize: 15.5 },
  homeLinkBtn: { marginTop: 14, padding: 8 },
  homeLinkText: { color: '#0284c7', fontWeight: '800', fontSize: 14 },
});
