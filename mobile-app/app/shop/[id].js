import React, { useMemo, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Clock, Heart, Info, MapPin, Search, Sparkles, Star, X } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { WEEK_DAYS, isTimeWindowActive } from '../../src/utils/timeSort';
import { getShopHeroPhoto, resolveImageSource } from '../../src/utils/images';
import ProductCustomizeModal from '../../src/components/ProductCustomizeModal';
import BottomCartBar from '../../src/components/BottomCartBar';

export default function ShopDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const {
    shops,
    foodItems,
    favShopIds,
    toggleFavShop,
    addToCart,
    updateCartQty,
    getItemQty,
    cart,
    language,
  } = useApp();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMenuCat, setActiveMenuCat] = useState('ALL');
  const [showInfo, setShowInfo] = useState(false);
  const [customItem, setCustomItem] = useState(null);

  const shop = shops.find((s) => s.id === id);
  const isFav = shop ? favShopIds.includes(shop.id) : false;

  const shopMenu = useMemo(() => {
    if (!shop) return [];
    return foodItems.filter((item) => {
      if (item.shopId !== shop.id || item.isAvailable === false) return false;
      const isVegDish = item.itemType === 'Veg' || item.itemType === 'Vegan';
      const isNonVegDish = item.itemType === 'Non veg';
      if (shop.servesVeg === false && isVegDish) return false;
      if (shop.servesNonVeg === false && isNonVegDish) return false;
      if (item.availableStart && item.availableEnd) {
        return isTimeWindowActive(item.availableStart, item.availableEnd);
      }
      return true;
    });
  }, [shop, foodItems]);

  const menuCategories = useMemo(() => {
    const set = new Set();
    if (shopMenu.some((m) => m.isSignature)) set.add('Signature Specials');
    shopMenu.forEach((m) => set.add(m.category || 'Specials'));
    return ['ALL', ...Array.from(set)];
  }, [shopMenu]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shopMenu.filter((item) => {
      if (activeMenuCat === 'Signature Specials' && !item.isSignature) return false;
      if (
        activeMenuCat !== 'ALL' &&
        activeMenuCat !== 'Signature Specials' &&
        (item.category || 'Specials') !== activeMenuCat
      ) {
        return false;
      }
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          (item.translations?.ml?.name || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [shopMenu, activeMenuCat, searchQuery]);

  if (!shop) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ padding: 24, backgroundColor: '#fff', flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800' }}>Shop not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={{ color: '#0284c7', fontWeight: '800' }}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const heroImg = resolveImageSource(shop.coverBannerImage || getShopHeroPhoto(shop, foodItems));
  const metaImgSrc = resolveImageSource(shop.metaImage);
  const metaTitle =
    (language === 'ml' && shop.metaData?.ml?.title) ||
    shop.metaData?.en?.title ||
    shop.metaData?.default?.title ||
    shop.name;
  const metaDesc =
    (language === 'ml' && shop.metaData?.ml?.description) ||
    shop.metaData?.en?.description ||
    shop.metaData?.default?.description ||
    shop.cuisine;

  const handleAdd = (item) => {
    if (!shop.isOpen) return;
    if (item.variants?.length > 0 || item.addonGroups?.length > 0 || Number(item.maxPurchaseLimit) > 0) {
      setCustomItem(item);
    } else {
      addToCart(item, shop);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Hero Banner */}
      <View style={styles.heroWrap}>
        {heroImg ? (
          <Image source={heroImg} style={styles.heroImg} resizeMode="cover" />
        ) : (
          <View style={styles.heroFallback}>
            <Text style={{ fontSize: 54 }}>{shop.emoji || '🏪'}</Text>
          </View>
        )}
        <View style={styles.heroTopBar}>
          <TouchableOpacity style={styles.circleBtn} onPress={() => router.back()}>
            <ArrowLeft size={19} color="#0f172a" />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => setSearchOpen((s) => !s)}>
              <Search size={18} color="#0f172a" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.circleBtn} onPress={() => toggleFavShop(shop.id)}>
              <Heart size={18} color={isFav ? '#ef4444' : '#0f172a'} fill={isFav ? '#ef4444' : 'transparent'} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.circleBtn} onPress={() => setShowInfo(true)}>
              <Info size={18} color="#0f172a" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 110 : 30 }}
      >
        <View style={styles.shopInfoCard}>
          <Text style={styles.shopName}>{shop.name}</Text>
          <Text style={styles.cuisine}>{shop.cuisine}</Text>
          <View style={styles.metaRow}>
            <View style={styles.ratingBadge}>
              <Star size={12} color="#fff" fill="#fff" />
              <Text style={styles.ratingText}>{shop.rating}</Text>
            </View>
            <Clock size={13} color="#64748b" />
            <Text style={styles.metaText}>{shop.time}</Text>
            <Text style={styles.metaText}>•</Text>
            <MapPin size={13} color="#0284c7" />
            <Text style={styles.metaText}>{shop.zone}</Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {shop.freeDelivery && (
              <View style={styles.freePill}>
                <Text style={styles.freePillText}>Free Delivery</Text>
              </View>
            )}
            {shop.allowTakeAway !== false && (
              <View style={[styles.freePill, { backgroundColor: '#ecfeff' }]}>
                <Text style={[styles.freePillText, { color: '#0e7490' }]}>Take Away</Text>
              </View>
            )}
            {Number(shop.minOrderAmount || 0) > 0 && (
              <View style={[styles.freePill, { backgroundColor: '#fef3c7' }]}>
                <Text style={[styles.freePillText, { color: '#b45309' }]}>
                  Min Order €{Number(shop.minOrderAmount).toFixed(0)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {!shop.isOpen && (
          <View style={styles.closedBanner}>
            <Text style={styles.closedBannerText}>
              {shop.tempClosed && shop.tempClosedTitle
                ? shop.tempClosedTitle
                : 'This store is currently closed and not accepting orders right now.'}
            </Text>
          </View>
        )}

        {searchOpen && (
          <View style={styles.searchWrap}>
            <Search size={16} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search dishes in this menu..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#64748b" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catTabs}>
          {menuCategories.map((mc) => (
            <TouchableOpacity
              key={mc}
              style={[styles.catTab, activeMenuCat === mc && styles.catTabActive]}
              onPress={() => setActiveMenuCat(mc)}
            >
              <Text style={[styles.catTabText, activeMenuCat === mc && { color: '#fff' }]}>{mc}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={{ paddingHorizontal: 16 }}>
          <Text style={styles.menuHeading}>Menu ({filteredMenu.length})</Text>
          {filteredMenu.map((item) => {
            const img = resolveImageSource(item.image);
            const hasCustom = item.variants?.length > 0 || item.addonGroups?.length > 0;
            const qty = getItemQty(item.id);
            const displayName =
              (language === 'ml' && item.translations?.ml?.name) ||
              (language === 'en' && item.translations?.en?.name) ||
              item.name;
            const displayDesc =
              (language === 'ml' && item.translations?.ml?.description) ||
              (language === 'en' && item.translations?.en?.description) ||
              item.description;
            const isVegType = item.itemType === 'Veg' || item.itemType === 'Vegan' || item.itemType === 'Halal';
            const offerBadge =
              (item.offerType === 'percentage' || item.offerType === 'percent') && Number(item.offerValue) > 0
                ? `${item.offerValue}% OFF`
                : item.offerType === 'amount' && Number(item.offerValue) > 0
                ? `€${Number(item.offerValue).toFixed(2)} OFF`
                : null;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.88}
                style={styles.menuCard}
                onPress={() => shop.isOpen && setCustomItem(item)}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.itemBadges}>
                    {!!item.itemType && (
                      <View
                        style={[
                          styles.badgePill,
                          { backgroundColor: isVegType ? '#ecfdf5' : '#fef2f2' },
                        ]}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '800', color: isVegType ? '#059669' : '#dc2626' }}>
                          {item.itemType}
                        </Text>
                      </View>
                    )}
                    {item.isSignature && (
                      <View style={[styles.badgePill, { backgroundColor: '#fef3c7' }]}>
                        <Sparkles size={10} color="#b45309" />
                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#b45309' }}>Signature</Text>
                      </View>
                    )}
                    {!!offerBadge && (
                      <View style={[styles.badgePill, { backgroundColor: '#dcfce7' }]}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#15803d' }}>{offerBadge}</Text>
                      </View>
                    )}
                    {item.isTwoEuro && (
                      <View style={[styles.badgePill, { backgroundColor: '#e0f2fe' }]}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#0369a1' }}>€2 Deal</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.itemName}>{displayName}</Text>
                  {!!displayDesc && (
                    <Text style={styles.itemDesc} numberOfLines={2}>
                      {displayDesc}
                    </Text>
                  )}
                  {!!(item.availableStart && item.availableEnd) && (
                    <Text style={styles.timeHint}>
                      Available {item.availableStart}–{item.availableEnd}
                    </Text>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                    <Text style={styles.price}>€{Number(item.price).toFixed(2)}</Text>
                    {!!item.originalPrice && (
                      <Text style={styles.origPrice}>€{Number(item.originalPrice).toFixed(2)}</Text>
                    )}
                  </View>
                </View>

                <View style={{ alignItems: 'center', gap: 6 }}>
                  {img ? (
                    <Image source={img} style={styles.dishImg} />
                  ) : (
                    <View style={styles.dishEmoji}>
                      <Text style={{ fontSize: 28 }}>{item.emoji || '🍽️'}</Text>
                    </View>
                  )}

                  {!hasCustom && qty > 0 ? (
                    <View style={styles.qtyControl}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateCartQty(`${item.id}::::`, -1)}
                      >
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyVal}>{qty}</Text>
                      <TouchableOpacity
                        disabled={!shop.isOpen}
                        style={styles.qtyBtn}
                        onPress={() => handleAdd(item)}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      disabled={!shop.isOpen}
                      style={[styles.addBtn, !shop.isOpen && { opacity: 0.4 }]}
                      onPress={() => handleAdd(item)}
                    >
                      <Text style={styles.addBtnText}>{hasCustom ? 'CUSTOMIZE' : '+ ADD'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <BottomCartBar bottomOffset={14} />

      <ProductCustomizeModal
        visible={!!customItem}
        item={customItem}
        language={language}
        onClose={() => setCustomItem(null)}
        onConfirm={(customization) => addToCart(customItem, shop, customization)}
      />

      {/* Shop Details & Opening Hours Modal (Matches Website More info, NO Shop Location Map) */}
      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                {metaImgSrc && <Image source={metaImgSrc} style={{ width: 40, height: 40, borderRadius: 10 }} />}
                <Text style={[styles.modalTitle, { flex: 1 }]}>{metaTitle}</Text>
              </View>
              <TouchableOpacity onPress={() => setShowInfo(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalLine, { color: '#64748b' }]}>{metaDesc}</Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>
              {shop.allowDelivery !== false && <Text style={styles.infoBadge}>Delivery</Text>}
              {shop.allowTakeAway !== false && <Text style={styles.infoBadge}>Take Away</Text>}
              {shop.allowScheduledOrder && <Text style={styles.infoBadge}>Scheduled Order</Text>}
              {shop.allowCutlery && <Text style={styles.infoBadge}>Cutlery Option</Text>}
              {Number(shop.minOrderAmount || 0) > 0 && (
                <Text style={styles.infoBadge}>Min Order €{Number(shop.minOrderAmount).toFixed(2)}</Text>
              )}
              <Text style={styles.infoBadge}>
                {shop.gstEnabled === false ? 'GST 0%' : `GST ${shop.gstPercent ?? 5}%`}
              </Text>
            </View>

            <Text style={styles.modalLine}>Zone: {shop.zone}, Malta ({shop.distanceKm} km away)</Text>
            {!!shop.fssaiNumber && <Text style={styles.modalLine}>FSSAI License: {shop.fssaiNumber}</Text>}
            {!!shop.gstNumber && <Text style={styles.modalLine}>GST / VAT: {shop.gstNumber}</Text>}

            <View style={styles.hoursBox}>
              <Text style={{ fontWeight: '800', marginBottom: 6, color: '#0f172a' }}>Opening Hours</Text>
              {shop.weeklySchedule ? (
                WEEK_DAYS.map((d) => {
                  const cfg = shop.weeklySchedule[d.key];
                  const slots = [];
                  if (cfg?.enabled && cfg.slot1Start && cfg.slot1End) {
                    slots.push(`${cfg.slot1Start}–${cfg.slot1End}`);
                  }
                  if (cfg?.enabled && cfg.slot2Start && cfg.slot2End) {
                    slots.push(`${cfg.slot2Start}–${cfg.slot2End}`);
                  }
                  return (
                    <View key={d.key} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
                      <Text style={{ fontSize: 12, color: '#475569' }}>{d.label}</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f172a' }}>
                        {slots.length > 0 ? slots.join(', ') : 'Closed'}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <Text style={{ fontSize: 12, color: '#334155' }}>
                  Daily: {shop.openTime || '09:00'} – {shop.closeTime || '23:00'}
                </Text>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  heroWrap: { height: 170, backgroundColor: '#f1f5f9', position: 'relative' },
  heroImg: { width: '100%', height: '100%' },
  heroFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e0f2fe' },
  heroTopBar: {
    position: 'absolute',
    top: 10,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  shopInfoCard: { backgroundColor: '#fff', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  shopName: { fontSize: 21, fontWeight: '900', color: '#0f172a' },
  cuisine: { fontSize: 13, color: '#64748b', marginTop: 2, marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#16a34a',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  ratingText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  metaText: { fontSize: 12.5, color: '#475569', fontWeight: '600' },
  freePill: { backgroundColor: '#dcfce7', borderRadius: 6, paddingHorizontal: 9, paddingVertical: 4 },
  freePillText: { color: '#15803d', fontWeight: '800', fontSize: 11.5 },
  closedBanner: {
    margin: 14,
    marginBottom: 0,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  closedBannerText: { color: '#b91c1c', fontWeight: '800', fontSize: 13 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
  catTabs: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  catTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  catTabActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  catTabText: { fontWeight: '800', fontSize: 12.5, color: '#334155' },
  menuHeading: { fontSize: 17, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  itemBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 4 },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  itemName: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  itemDesc: { fontSize: 12, color: '#64748b', marginTop: 3 },
  timeHint: { fontSize: 11, color: '#0369a1', fontWeight: '700', marginTop: 3 },
  price: { fontSize: 15, fontWeight: '900', color: '#0f172a' },
  origPrice: { fontSize: 12, color: '#94a3b8', textDecorationLine: 'line-through' },
  dishImg: { width: 82, height: 82, borderRadius: 12, backgroundColor: '#f1f5f9' },
  dishEmoji: { width: 82, height: 82, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  addBtn: { backgroundColor: '#0284c7', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 },
  addBtnText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0284c7', borderRadius: 8, paddingHorizontal: 4 },
  qtyBtn: { paddingHorizontal: 8, paddingVertical: 5 },
  qtyBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  qtyVal: { color: '#fff', fontWeight: '900', paddingHorizontal: 6 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  modalLine: { fontSize: 13.5, color: '#334155', marginBottom: 6, fontWeight: '600' },
  infoBadge: {
    backgroundColor: '#f0f9ff',
    color: '#0369a1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 11.5,
    fontWeight: '700',
  },
  hoursBox: {
    marginTop: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
});
