import { DEFAULT_COUPONS } from '../data/initialData';
import { findMatchingZoneForLocation } from './geo';

export function calculateMobileBill(
  cartItems = [],
  shops = [],
  zones = [],
  coupons = DEFAULT_COUPONS,
  locationLabel = '',
  appliedCouponCode = '',
  tipAmount = 0,
  walletApplied = 0
) {
  const itemSubtotal = cartItems.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const itemPriceSavings = cartItems.reduce((sum, item) => {
    const orig = Number(item.originalPrice || item.price);
    const diff = Math.max(0, orig - Number(item.price));
    return sum + diff * item.qty;
  }, 0);

  const primaryShopId = cartItems[0]?.shopId;
  const primaryShop = shops.find((s) => s.id === primaryShopId);
  const matchingZone = findMatchingZoneForLocation(
    zones,
    locationLabel,
    primaryShop && primaryShop.lat && primaryShop.lng
      ? { lat: primaryShop.lat, lng: primaryShop.lng }
      : null
  );

  const baseDeliveryFee = primaryShop?.freeDelivery ? 0 : Number(matchingZone?.deliveryCharge ?? 2.5);
  const freeDeliverySaving = primaryShop?.freeDelivery ? 2.5 : 0;

  const pool = coupons?.length ? coupons : DEFAULT_COUPONS;
  const coupon = pool.find((c) => c.code.toUpperCase() === (appliedCouponCode || '').trim().toUpperCase());

  let couponDiscount = 0;
  let deliveryFee = baseDeliveryFee;
  let couponError = '';

  if (appliedCouponCode && !coupon) {
    couponError = 'Invalid coupon code. Try ZU50, SAVE2, or FREEDEL.';
  } else if (coupon) {
    if (itemSubtotal < (coupon.minOrder || 0)) {
      couponError = `Minimum order €${Number(coupon.minOrder || 0).toFixed(2)} required for ${coupon.code}.`;
    } else if (coupon.type === 'percent') {
      couponDiscount = Math.min((itemSubtotal * coupon.value) / 100, coupon.maxDiscount || 5);
    } else if (coupon.type === 'flat') {
      couponDiscount = Math.min(coupon.value, itemSubtotal);
    } else if (coupon.type === 'free_delivery') {
      couponDiscount = baseDeliveryFee;
      deliveryFee = 0;
    }
  }

  const discountedSubtotal = Math.max(
    0,
    itemSubtotal - (coupon?.type === 'free_delivery' ? 0 : couponDiscount)
  );
  const gstRate = Number(primaryShop?.gstPercent ?? 5) / 100;
  const gst = +(discountedSubtotal * gstRate).toFixed(2);
  const platformFee = itemSubtotal > 0 ? 0.5 : 0;
  const tip = Math.max(0, Number(tipAmount || 0));

  const beforeWalletTotal = +(discountedSubtotal + gst + deliveryFee + platformFee + tip).toFixed(2);
  const walletUsed = Math.min(Math.max(0, Number(walletApplied || 0)), beforeWalletTotal);
  const grandTotal = +(beforeWalletTotal - walletUsed).toFixed(2);
  const totalSaved = +(itemPriceSavings + freeDeliverySaving + couponDiscount).toFixed(2);

  return {
    primaryShop,
    itemSubtotal: +itemSubtotal.toFixed(2),
    coupon: couponError ? null : coupon,
    couponError,
    couponDiscount: +couponDiscount.toFixed(2),
    gst,
    deliveryFee: +deliveryFee.toFixed(2),
    platformFee: +platformFee.toFixed(2),
    tip: +tip.toFixed(2),
    walletUsed: +walletUsed.toFixed(2),
    beforeWalletTotal,
    grandTotal,
    totalSaved,
    unlockedFreeDelivery: deliveryFee === 0 && itemSubtotal > 0,
  };
}
