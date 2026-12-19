import React from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Leaf } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { resolveImageSource } from '../../src/utils/images';
import { haptic } from '../../src/utils/haptics';
import BottomCartBar from '../../src/components/BottomCartBar';
import BottomOrderTracker from '../../src/components/BottomOrderTracker';

const FRESH_ITEMS = [
  {
    id: 'f9',
    name: 'Iced Mango Smoothie Bowl',
    desc: 'Fresh Alphonso mango, chia seeds & organic berries',
    price: 6.5,
    image: '/images/cat-fresh.jpg',
    tag: 'Cold-Pressed',
    shopId: 'shop-1',
    restaurant: 'zu fresh Express',
    emoji: '🥭',
  },
  {
    id: 'f2',
    name: 'Fresh Herb & Veg Box',
    desc: 'Farm-fresh greens & crispy veg starters',
    price: 2.0,
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&h=500&q=80',
    tag: '€2 Fresh Deal',
    shopId: 'shop-1',
    restaurant: 'zu fresh Express',
    emoji: '🥗',
  },
  {
    id: 'f4',
    name: 'Artisan Herb Garlic Bread',
    desc: 'Freshly baked warm rosemary garlic loaf',
    price: 2.0,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&h=500&q=80',
    tag: 'Daily Bake',
    shopId: 'shop-1',
    restaurant: 'zu fresh Express',
    emoji: '🥖',
  },
];

export default function ZuFreshScreen() {
  const router = useRouter();
  const { shops, foodItems, cart, addToCart, updateCartQty, getItemQty } = useApp();
  const freshShops = shops.filter((s) => s.vertical === 'fresh' || s.vertical === 'grocery');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Leaf size={20} color="#fff" />
          <Text style={styles.headerTitle}>zu fresh</Text>
        </View>
        <Text style={styles.headerSub}>Instant Grocery & Farm Fresh Picks</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: 16, paddingBottom: cart.length > 0 ? 150 : 90 }}
      >
        <View style={styles.heroBanner}>
          <Image source={resolveImageSource('/images/cat-fresh.jpg')} style={styles.heroBg} resizeMode="cover" />
          <View style={styles.heroOverlay}>
            <View style={styles.tagPill}>
              <Leaf size={12} color="#fff" />
              <Text style={styles.tagText}>zu fresh Express</Text>
            </View>
            <Text style={styles.heroTitle}>Farm Fresh Smoothies, Salads & Daily Picks</Text>
            <Text style={styles.heroSub}>Picked fresh every morning — delivered in 20 minutes.</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Daily Fresh Picks</Text>
        {FRESH_ITEMS.map((item) => {
          const liveItem = foodItems.find((f) => f.id === item.id) || item;
          const shop = shops.find((s) => s.id === liveItem.shopId) || { id: item.shopId, name: item.restaurant };
          const qty = getItemQty(liveItem.id);
          const img = resolveImageSource(item.image);

          return (
            <View key={item.id} style={styles.itemCard}>
              {img ? (
                <Image source={img} style={styles.itemImg} resizeMode="cover" />
              ) : (
                <View style={styles.emojiBox}>
                  <Text style={{ fontSize: 28 }}>{item.emoji}</Text>
                </View>
              )}
              <View style={styles.itemBody}>
                <View style={styles.itemTag}>
                  <Text style={styles.itemTagText}>{item.tag}</Text>
                </View>
                <Text style={styles.itemName}>{liveItem.name}</Text>
                <Text style={styles.itemDesc} numberOfLines={2}>
                  {item.desc}
                </Text>
                <View style={styles.itemFooter}>
                  <Text style={styles.price}>€{Number(liveItem.price).toFixed(2)}</Text>
                  {qty === 0 ? (
                    <TouchableOpacity style={styles.addBtn} onPress={() => addToCart(liveItem, shop)}>
                      <Text style={styles.addBtnText}>+ Add</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.qtyControl}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateCartQty(`${liveItem.id}::::`, -1)}
                      >
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyVal}>{qty}</Text>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => addToCart(liveItem, shop)}>
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </View>
          );
        })}

        {freshShops.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Available Fresh Stores</Text>
            {freshShops.map((shop) => (
              <TouchableOpacity
                key={shop.id}
                style={styles.storeRow}
                onPress={() => {
                  haptic.light();
                  router.push(`/shop/${shop.id}`);
                }}
              >
                <Text style={{ fontSize: 24 }}>{shop.emoji || '🥬'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.storeRowName}>{shop.name}</Text>
                  <Text style={styles.storeRowDist}>{shop.time || '20-30 min'}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284c7' },
  header: { backgroundColor: '#0284c7', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
  headerSub: { color: '#e0f2fe', fontSize: 12, marginTop: 2 },
  scroll: { flex: 1, backgroundColor: '#F8FAFC' },
  heroBanner: {
    height: 165,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: '#0369a1',
  },
  heroBg: { ...StyleSheet.absoluteFillObject, opacity: 0.4 },
  heroOverlay: { flex: 1, padding: 18, justifyContent: 'center' },
  tagPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  tagText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  heroTitle: { color: '#fff', fontSize: 18, fontWeight: '900', lineHeight: 23 },
  heroSub: { color: '#e0f2fe', fontSize: 12, marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 12 },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
  },
  itemImg: { width: 108, height: '100%', minHeight: 120 },
  emojiBox: {
    width: 108,
    minHeight: 120,
    backgroundColor: '#F0F9FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: { flex: 1, padding: 12, justifyContent: 'space-between' },
  itemTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  itemTagText: { color: '#0284c7', fontSize: 10, fontWeight: '800' },
  itemName: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  itemDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  itemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  price: { fontSize: 16, fontWeight: '900', color: '#0284c7' },
  addBtn: { backgroundColor: '#0284c7', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { color: '#0284c7', fontWeight: '900', fontSize: 16 },
  qtyVal: { fontWeight: '800', fontSize: 14, color: '#0F172A' },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  storeRowName: { color: '#0F172A', fontWeight: '800', fontSize: 14 },
  storeRowDist: { color: '#64748B', fontSize: 12, marginTop: 2 },
});
