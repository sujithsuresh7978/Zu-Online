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

function round2(n) {
  return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
}

function sanitizeMoney(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num < 0) return 0;
  return round2(num);
}

export function calculateBill(
  cartItems,
  shops,
  zones,
  locationLabel,
  appliedCouponCode,
  tipAmount = 0,
  walletApplied = 0,
  couponsList = DEFAULT_COUPONS,
  couponContext = {}
) {
  const itemSubtotal = round2(
    cartItems.reduce((sum, item) => sum + sanitizeMoney(item.price) * Math.max(0, Number(item.qty || 0)), 0)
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

  const isTakeAway = couponContext.orderType === 'takeaway';
  const baseDeliveryFee =
    itemSubtotal <= 0 || isTakeAway || primaryShop?.freeDelivery
      ? 0
      : round2(Math.max(0, Number(matchingZone?.deliveryCharge ?? 2.5)));

  const freeDeliverySaving =
    itemSubtotal > 0 && !isTakeAway && primaryShop?.freeDelivery ? 2.5 : 0;

  const activeCatalog =
    Array.isArray(couponsList) && couponsList.length > 0 ? couponsList : DEFAULT_COUPONS;

  const coupon = activeCatalog.find(
    (c) => (c.code || '').toUpperCase() === (appliedCouponCode || '').trim().toUpperCase()
  );

  let couponDiscount = 0;
  let deliveryFee = baseDeliveryFee;
  let couponError = '';
  const todayIso = new Date().toISOString().slice(0, 10);

  if (appliedCouponCode && !coupon) {
    const sampleCodes = activeCatalog
      .filter((c) => c.isActive !== false)
      .slice(0, 3)
      .map((c) => c.code)
      .join(', ');
    couponError = sampleCodes
      ? `Invalid coupon code. Try ${sampleCodes}.`
      : 'Invalid coupon code.';
  } else if (coupon) {
    const minOrder = Number(coupon.minPurchase ?? coupon.minOrder ?? 0);
    const discTypeRaw = String(coupon.discountType || coupon.type || 'Amount').toLowerCase();
    const couponTypeRaw = String(coupon.couponType || coupon.type || 'Default').toLowerCase();
    const discValue = Number(coupon.discount ?? coupon.value ?? 0);
    const maxDisc = Number(coupon.maxDiscount ?? 0);
    const limitPerUser = Number(coupon.limitForSameUser ?? 0);

    if (coupon.isActive === false) {
      couponError = `Coupon ${coupon.code} is currently inactive.`;
    } else if (coupon.startDate && todayIso < coupon.startDate) {
      couponError = `Coupon ${coupon.code} starts on ${coupon.startDate}.`;
    } else if (coupon.expireDate && todayIso > coupon.expireDate) {
      couponError = `Coupon ${coupon.code} expired on ${coupon.expireDate}.`;
    } else if (couponTypeRaw === 'first order' && Number(couponContext.userOrdersCount || 0) > 0) {
      couponError = `${coupon.code} is valid only on your first order.`;
    } else if (
      couponTypeRaw === 'store wise' &&
      coupon.shopId &&
      primaryShopId &&
      coupon.shopId !== primaryShopId
    ) {
      couponError = `${coupon.code} is valid only for selected store orders.`;
    } else if (
      couponTypeRaw === 'zone wise' &&
      coupon.zoneId &&
      matchingZone?.id &&
      coupon.zoneId !== matchingZone.id
    ) {
      couponError = `${coupon.code} is valid only for ${coupon.zoneName || 'selected'} zone.`;
    } else if (
      limitPerUser > 0 &&
      Number(couponContext.couponUseCount || 0) >= limitPerUser
    ) {
      couponError = `Usage limit (${limitPerUser}) reached for ${coupon.code}.`;
    } else if (itemSubtotal < minOrder) {
      couponError = `Minimum purchase €${minOrder.toFixed(2)} required for ${coupon.code}.`;
    } else if (couponTypeRaw === 'free delivery' || couponTypeRaw === 'free_delivery') {
      couponDiscount = round2(baseDeliveryFee);
      deliveryFee = 0;
    } else if (discTypeRaw.includes('percent')) {
      const clampedPct = Math.min(Math.max(0, discValue), 100);
      const rawPct = round2((itemSubtotal * clampedPct) / 100);
      const cap = maxDisc > 0 ? Math.min(rawPct, maxDisc) : rawPct;
      couponDiscount = round2(Math.min(cap, itemSubtotal));
    } else {
      const safeVal = Math.max(0, discValue);
      const capped = maxDisc > 0 ? Math.min(safeVal, maxDisc) : safeVal;
      couponDiscount = round2(Math.min(capped, itemSubtotal));
    }
  }

  const isFreeDeliveryCoupon =
    coupon &&
    (String(coupon.couponType || '').toLowerCase() === 'free delivery' ||
      coupon.type === 'free_delivery');

  const discountedSubtotal = round2(
    Math.max(0, itemSubtotal - (isFreeDeliveryCoupon ? 0 : couponDiscount))
  );
  const gstEnabled = primaryShop?.gstEnabled !== false;
  const gstPercentValue = gstEnabled ? Math.max(0, Number(primaryShop?.gstPercent ?? 5)) : 0;
  const gstRate = gstPercentValue / 100;
  const gst = round2(discountedSubtotal * gstRate);
  const roundedDeliveryFee = round2(Math.max(0, deliveryFee));
  const platformFee = itemSubtotal > 0 ? 0.5 : 0;
  const tip = itemSubtotal > 0 ? sanitizeMoney(tipAmount) : 0;
  const minOrderAmount = Math.max(0, Number(primaryShop?.minOrderAmount ?? 0));
  const belowMinOrder =
    itemSubtotal > 0 && minOrderAmount > 0 && itemSubtotal < minOrderAmount;

  const originalTotalBeforeSavings = round2(
    itemSubtotal +
      itemPriceSavings +
      gst +
      (baseDeliveryFee || freeDeliverySaving) +
      platformFee +
      tip
  );

  const beforeWalletTotal = round2(
    discountedSubtotal + gst + roundedDeliveryFee + platformFee + tip
  );

  const requestedWallet = sanitizeMoney(walletApplied);
  const maxBalance =
    couponContext.maxWalletBalance !== undefined
      ? sanitizeMoney(couponContext.maxWalletBalance)
      : beforeWalletTotal;
  const walletUsed = round2(Math.min(requestedWallet, beforeWalletTotal, maxBalance));
  const grandTotal = round2(Math.max(0, beforeWalletTotal - walletUsed));
  const totalSaved = round2(itemPriceSavings + freeDeliverySaving + couponDiscount);

  return {
    primaryShop,
    itemSubtotal,
    discountedSubtotal,
    coupon: couponError ? null : coupon,
    couponError,
    couponDiscount,
    gst,
    gstPercent: gstPercentValue,
    gstEnabled,
    minOrderAmount,
    belowMinOrder,
    deliveryFee: roundedDeliveryFee,
    platformFee: round2(platformFee),
    tip,
    walletUsed,
    beforeWalletTotal,
    originalTotalBeforeSavings,
    grandTotal,
    totalSaved,
    unlockedFreeDelivery: roundedDeliveryFee === 0 && itemSubtotal > 0,
  };
}

export function recalculateOrderTotalsFromItems(order, nextItems = [], shops = []) {
  const cleanItems = Array.isArray(nextItems) ? nextItems : [];
  const subtotal = round2(
    cleanItems.reduce(
      (sum, it) => sum + sanitizeMoney(it.price) * Math.max(0, Number(it.qty || 0)),
      0
    )
  );
  const discount = sanitizeMoney(order?.discount || 0);
  const taxable = round2(Math.max(0, subtotal - discount));
  const matchedShop = shops.find(
    (s) => s.id === order?.shopId || (order?.shopName && s.name === order.shopName)
  );
  const gstEnabled = matchedShop ? matchedShop.gstEnabled !== false : Number(order?.gst || 0) > 0 || true;
  const gstPercentValue = gstEnabled ? Math.max(0, Number(matchedShop?.gstPercent ?? 5)) : 0;
  const gst = round2(taxable * (gstPercentValue / 100));
  const deliveryFee = sanitizeMoney(order?.deliveryFee || 0);
  const platformFee = order?.platformFee !== undefined ? sanitizeMoney(order.platformFee) : 0.5;
  const tip = sanitizeMoney(order?.tip || 0);
  const walletUsed = sanitizeMoney(order?.walletUsed || 0);
  const beforeWalletTotal = round2(taxable + gst + deliveryFee + platformFee + tip);
  const total = round2(Math.max(0, beforeWalletTotal - Math.min(walletUsed, beforeWalletTotal)));

  return {
    items: cleanItems,
    subtotal,
    gst,
    total,
  };
}
