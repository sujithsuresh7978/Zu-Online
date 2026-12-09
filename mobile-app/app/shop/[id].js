import React, { useMemo, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Clock, Heart, Info, MapPin, Search, Star, X } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { isTimeWindowActive } from '../../src/utils/timeSort';
import { getShopHeroPhoto, resolveImageSource } from '../../src/utils/images';
import ProductCustomizeModal from '../../src/components/ProductCustomizeModal';
import BottomCartBar from '../../src/components/BottomCartBar';

export default function ShopDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { shops, foodItems, favShopIds, toggleFavShop, addToCart, updateCartQty, getItemQty, cart } = useApp();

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
      if (item.availableStart && item.availableEnd) {
        return isTimeWindowActive(item.availableStart, item.availableEnd);
      }
      return true;
    });
  }, [shop, foodItems]);

  const menuCategories = useMemo(() => {
    const set = new Set();
    shopMenu.forEach((m) => set.add(m.category || 'Specials'));
    return ['ALL', ...Array.from(set)];
  }, [shopMenu]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shopMenu.filter((item) => {
      if (activeMenuCat !== 'ALL' && (item.category || 'Specials') !== activeMenuCat) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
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

  const heroImg = resolveImageSource(getShopHeroPhoto(shop, foodItems));

  const handleAdd = (item) => {
    if (item.variants?.length > 0 || item.addonGroups?.length > 0) {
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
          {shop.freeDelivery && (
            <View style={styles.freePill}>
              <Text style={styles.freePillText}>Free Delivery Available</Text>
            </View>
          )}
        </View>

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

            return (
              <View key={item.id} style={styles.menuCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {!!item.description && (
                    <Text style={styles.itemDesc} numberOfLines={2}>
                      {item.description}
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
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => handleAdd(item)}>
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.addBtn} onPress={() => handleAdd(item)}>
                      <Text style={styles.addBtnText}>{hasCustom ? 'CUSTOMIZE' : '+ ADD'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <BottomCartBar bottomOffset={14} />

      <ProductCustomizeModal
        visible={!!customItem}
        item={customItem}
        onClose={() => setCustomItem(null)}
        onConfirm={(customization) => addToCart(customItem, shop, customization)}
      />

      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={styles.modalTitle}>{shop.name}</Text>
              <TouchableOpacity onPress={() => setShowInfo(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalLine}>📍 Zone: {shop.zone}, Malta</Text>
            <Text style={styles.modalLine}>🍽️ Cuisine: {shop.cuisine}</Text>
            <Text style={styles.modalLine}>⏱️ Delivery Time: {shop.time}</Text>
            <Text style={styles.modalLine}>⭐ Rating: {shop.rating}</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284c7' },
  heroWrap: { height: 185, backgroundColor: '#e0f2fe' },
  heroImg: { width: '100%', height: '100%' },
  heroFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroTopBar: {
    position: 'absolute',
    top: 12,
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
  shopInfoCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  shopName: { fontSize: 22, fontWeight: '900', color: '#0f172a' },
  cuisine: { fontSize: 13, color: '#64748b', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  ratingBadge: {
    backgroundColor: '#16a34a',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  metaText: { fontSize: 12, color: '#475569', fontWeight: '700' },
  freePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 10,
  },
  freePillText: { color: '#15803d', fontWeight: '800', fontSize: 11 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 14 },
  catTabs: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  catTab: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  catTabActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  catTabText: { fontSize: 12, fontWeight: '800', color: '#334155' },
  menuHeading: { fontSize: 17, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  itemName: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  itemDesc: { fontSize: 12, color: '#64748b', marginTop: 4 },
  price: { fontSize: 15, fontWeight: '900', color: '#0284c7' },
  origPrice: { fontSize: 12, color: '#94a3b8', textDecorationLine: 'line-through' },
  dishImg: { width: 82, height: 72, borderRadius: 12 },
  dishEmoji: {
    width: 82,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#f0f9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: { backgroundColor: '#0284c7', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9 },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 25, height: 25, borderRadius: 7, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { color: '#0284c7', fontWeight: '900', fontSize: 14 },
  qtyVal: { fontWeight: '800', fontSize: 13 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  modalLine: { fontSize: 14, color: '#334155', marginBottom: 8 },
});
