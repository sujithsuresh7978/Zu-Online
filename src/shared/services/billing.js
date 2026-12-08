import { DEFAULT_COUPONS } from '../data/initialData';
import { findMatchingZoneForLocation } from './geo';

export function buildCustomizedCartKey(baseId, variantLabel = '', selectedAddons = []) {
  const cleanVariant = variantLabel || '';
  if (!Array.isArray(selectedAddons) || selectedAddons.length === 0) {
    return cleanVariant ? `${baseId}::${cleanVariant}` : baseId;
  }
  const compact = selectedAddons
    .map((a) => ({
      l: String(a.label || '').trim(),
      p: Number(a.price || 0),
    }))
    .sort((a, b) => a.l.localeCompare(b.l));
  const encoded = encodeURIComponent(JSON.stringify(compact));
  return `${baseId}::${cleanVariant}::${encoded}`;
}

export function resolveCartItems(cart = {}, foodItems = []) {
  return Object.entries(cart)
    .map(([cartKey, qty]) => {
      if (!qty || qty <= 0) return null;
      const parts = cartKey.split('::');
      const baseId = parts[0];
      const variantLabel = parts[1] || null;
      const addonsEncoded = parts[2] || '';

      const product = foodItems.find((item) => item.id === baseId);
      if (!product) return null;

      const matchedVariant = variantLabel
        ? (product.variants || []).find((v) => v.label === variantLabel)
        : null;

      let selectedAddons = [];
      if (addonsEncoded) {
        try {
          const parsed = JSON.parse(decodeURIComponent(addonsEncoded));
          if (Array.isArray(parsed)) {
            selectedAddons = parsed.map((a) => ({
              label: a.l || a.label || '',
              price: Number(a.p ?? a.price ?? 0),
            }));
          }
        } catch {
          selectedAddons = [];
        }
      }

      const addonsExtraPrice = selectedAddons.reduce((s, a) => s + Number(a.price || 0), 0);
      const basePrice = matchedVariant ? Number(matchedVariant.price) : Number(product.price);
      const unitPrice = Number((basePrice + addonsExtraPrice).toFixed(2));

      const baseDisplayName = matchedVariant
        ? `${product.name} (${matchedVariant.label})`
        : product.name;
      const addonSummary = selectedAddons.map((a) => a.label).filter(Boolean).join(', ');
      const fullName = addonSummary ? `${baseDisplayName} [+ ${addonSummary}]` : baseDisplayName;

      return {
        ...product,
        cartKey,
        baseId,
        variantLabel: matchedVariant?.label || variantLabel || '',
        selectedAddons,
        addonSummary,
        name: fullName,
        price: unitPrice,
        qty,
      };
    })
    .filter(Boolean);
}

export function getItemTotalQty(cart = {}, baseId) {
  return Object.entries(cart).reduce((sum, [key, qty]) => {
    const id = key.includes('::') ? key.split('::')[0] : key;
    return id === baseId ? sum + Number(qty || 0) : sum;
  }, 0);
}

export function calculateBill(
  cartItems,
  shops,
  zones,
  locationLabel,
  appliedCouponCode,
  tipAmount = 0,
  walletApplied = 0
) {
  const itemSubtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.qty,
    0
  );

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

  const baseDeliveryFee = primaryShop?.freeDelivery
    ? 0
    : Number(matchingZone?.deliveryCharge ?? 2.5);

  const freeDeliverySaving = primaryShop?.freeDelivery ? 2.5 : 0;

  const coupon = DEFAULT_COUPONS.find(
    (c) => c.code === (appliedCouponCode || '').trim().toUpperCase()
  );

  let couponDiscount = 0;
  let deliveryFee = baseDeliveryFee;
  let couponError = '';

  if (appliedCouponCode && !coupon) {
    couponError = 'Invalid coupon code. Try ZU50, SAVE2, or FREEDEL.';
  } else if (coupon) {
    if (itemSubtotal < coupon.minOrder) {
      couponError = `Minimum order €${coupon.minOrder.toFixed(2)} required for ${coupon.code}.`;
    } else if (coupon.type === 'percent') {
      couponDiscount = Math.min(
        (itemSubtotal * coupon.value) / 100,
        coupon.maxDiscount
      );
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

  const originalTotalBeforeSavings = +(
    itemSubtotal +
    itemPriceSavings +
    gst +
    (baseDeliveryFee || freeDeliverySaving) +
    platformFee +
    tip
  ).toFixed(2);

  const beforeWalletTotal = +(
    discountedSubtotal +
    gst +
    deliveryFee +
    platformFee +
    tip
  ).toFixed(2);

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
    originalTotalBeforeSavings,
    grandTotal,
    totalSaved,
    unlockedFreeDelivery: deliveryFee === 0 && itemSubtotal > 0,
  };
}
