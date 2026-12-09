import React, { useMemo, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronDown, Clock, MapPin, Search, SlidersHorizontal, Star, X } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { sortFoodCategoriesByTime } from '../../src/utils/timeSort';
import { getShopHeroPhoto, resolveImageSource } from '../../src/utils/images';
import ShopCard from '../../src/components/ShopCard';
import BottomCartBar from '../../src/components/BottomCartBar';
import BottomOrderTracker from '../../src/components/BottomOrderTracker';

const FOOD_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'free_delivery', label: 'Free Delivery' },
  { id: 'top_rated', label: 'Top Rated' },
  { id: 'top_offers', label: 'Top Offers' },
  { id: 'nearest', label: 'Nearest' },
];

export default function FoodScreen() {
  const router = useRouter();
  const {
    location,
    setEditingLocation,
    shops,
    foodCategories,
    foodItems,
    banners,
    cart,
    loading,
    refreshAll,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const sortedCategories = useMemo(() => sortFoodCategoriesByTime(foodCategories), [foodCategories]);

  const categoryPageBanners = useMemo(
    () => banners.filter((b) => b.placement === 'category' || b.placement === 'food' || b.placement === 'all'),
    [banners]
  );

  const brandedShops = useMemo(() => shops.filter((s) => s.isBranded), [shops]);
  const newShops = useMemo(() => shops.filter((s) => s.isOpen && s.isNewShop), [shops]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shops
      .filter((shop) => {
        if (q) {
          const shopMatch =
            shop.name.toLowerCase().includes(q) ||
            (shop.cuisine || '').toLowerCase().includes(q) ||
            (shop.zone || '').toLowerCase().includes(q);
          const itemMatch = foodItems.some(
            (it) =>
              it.shopId === shop.id &&
              it.isAvailable !== false &&
              it.name.toLowerCase().includes(q)
          );
          if (!shopMatch && !itemMatch) return false;
        }
        if (activeFilter === 'free_delivery') return shop.freeDelivery;
        if (activeFilter === 'top_rated') return Number(shop.rating || 0) >= 4.6;
        if (activeFilter === 'top_offers') return shop.hasTopOffer;
        if (activeFilter === 'nearest') return shop.isNearest;
        return true;
      })
      .sort((a, b) => {
        if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
        return Number(a.distanceKm || 99) - Number(b.distanceKm || 99);
      });
  }, [shops, foodItems, searchQuery, activeFilter]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Classic Sky-Blue Top Bar matching FoodPage.jsx */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoWrap}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>zu</Text>
            </View>
            <Text style={styles.brandText}>
              zu <Text style={{ color: '#bae6fd' }}>food</Text>
            </Text>
          </View>
          <TouchableOpacity style={styles.locPill} onPress={() => setEditingLocation(true)}>
            <MapPin size={13} color="#fff" />
            <Text style={styles.locPillText} numberOfLines={1}>
              {location.label}
            </Text>
            <ChevronDown size={13} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchWrap}>
          <Search size={16} color="#64748b" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Biryani, Mandhi, Pizza, Burgers..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 150 : 90 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} />}
      >
        {/* 1. Classic Filter Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          <View style={styles.filterLabelPill}>
            <SlidersHorizontal size={13} color="#475569" />
            <Text style={styles.filterLabelText}>Filters</Text>
          </View>
          {FOOD_FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setActiveFilter(f.id)}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Category Page Banners */}
        {categoryPageBanners.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bannerRow}>
            {categoryPageBanners.slice(0, 2).map((b) => {
              const img = resolveImageSource(b.imageUrl);
              return (
                <View key={b.id} style={styles.promoBanner}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.promoTag}>
                      <Text style={styles.promoTagText}>{b.tag || 'OFFER'}</Text>
                    </View>
                    <Text style={styles.promoTitle}>{b.title}</Text>
                    {!!b.subtitle && <Text style={styles.promoSub}>{b.subtitle}</Text>}
                  </View>
                  {img && <Image source={img} style={styles.promoImg} />}
                </View>
              );
            })}
          </ScrollView>
        )}

        {/* 2. Food Categories Strip -> taps navigate to /food/category/[catId] */}
        {sortedCategories.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.heading}>What's on your mind?</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              {sortedCategories.map((cat) => {
                const img = resolveImageSource(cat.image);
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.fCatChip}
                    onPress={() => router.push(`/food/category/${cat.id}`)}
                  >
                    <View style={styles.fCatAvatar}>
                      {img ? (
                        <Image source={img} style={styles.fCatImg} />
                      ) : (
                        <Text style={{ fontSize: 28 }}>{cat.icon || '🍽️'}</Text>
                      )}
                    </View>
                    <Text style={styles.fCatName} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 3. Top Brands For You */}
        {brandedShops.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.heading}>Top Brands For You</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {brandedShops.map((shop) => {
                const img = resolveImageSource(getShopHeroPhoto(shop, foodItems));
                return (
                  <TouchableOpacity
                    key={shop.id}
                    style={styles.brandCard}
                    onPress={() => router.push(`/shop/${shop.id}`)}
                  >
                    <View style={styles.brandAvatar}>
                      {img ? (
                        <Image source={img} style={styles.brandAvatarImg} />
                      ) : (
                        <Text style={{ fontSize: 26 }}>{shop.emoji || '🏪'}</Text>
                      )}
                    </View>
                    <Text style={styles.brandCardName} numberOfLines={1}>
                      {shop.name}
                    </Text>
                    <Text style={styles.brandCardTime}>{shop.time}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 3b. New on zu online */}
        {newShops.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.heading}>New on zu online</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {newShops.map((shop) => {
                const img = resolveImageSource(getShopHeroPhoto(shop, foodItems));
                return (
                  <TouchableOpacity
                    key={shop.id}
                    style={styles.newShopCard}
                    onPress={() => router.push(`/shop/${shop.id}`)}
                  >
                    <View style={styles.newShopMedia}>
                      {img ? (
                        <Image source={img} style={styles.newShopImg} />
                      ) : (
                        <Text style={{ fontSize: 32 }}>{shop.emoji || '🍽️'}</Text>
                      )}
                      <View style={styles.miniRating}>
                        <Star size={10} fill="#fff" color="#fff" />
                        <Text style={styles.miniRatingText}>{shop.rating}</Text>
                      </View>
                    </View>
                    <View style={{ padding: 10 }}>
                      <Text style={styles.newShopName} numberOfLines={1}>
                        {shop.name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                        <Clock size={10} color="#64748b" />
                        <Text style={{ fontSize: 11, color: '#64748b' }}>{shop.time}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 4. Restaurants Grid */}
        <View style={styles.section}>
          <Text style={styles.heading}>Restaurants in {location.label || 'Your Area'}</Text>
          {filteredShops.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No matching open shops found for this selection.</Text>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
              >
                <Text style={styles.resetBtnText}>Reset Filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredShops.map((shop) => <ShopCard key={shop.id} shop={shop} foodItems={foodItems} />)
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>zu online</Text>
          <Text style={styles.footerTag}>crafted with ❤ in Malta</Text>
        </View>
      </ScrollView>

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284c7' },
  topBar: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  logoWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  brandText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    maxWidth: '55%',
  },
  locPillText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: '#0f172a' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  filterRow: { paddingHorizontal: 16, paddingTop: 14, gap: 8, alignItems: 'center' },
  filterLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  filterLabelText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  filterPill: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  filterPillActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  filterPillText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  filterPillTextActive: { color: '#fff' },
  bannerRow: { paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  promoBanner: {
    width: 280,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#0284c7',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  promoTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
  },
  promoTagText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  promoTitle: { color: '#fff', fontSize: 15, fontWeight: '900' },
  promoSub: { color: '#e0f2fe', fontSize: 11, marginTop: 2 },
  promoImg: { width: 56, height: 56, borderRadius: 12 },
  section: { paddingHorizontal: 16, marginTop: 20 },
  heading: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginBottom: 12 },
  fCatChip: { alignItems: 'center', width: 74 },
  fCatAvatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  fCatImg: { width: '100%', height: '100%' },
  fCatName: { fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 6, textAlign: 'center' },
  brandCard: {
    width: 104,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  brandAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 6,
  },
  brandAvatarImg: { width: '100%', height: '100%' },
  brandCardName: { fontSize: 12, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  brandCardTime: { fontSize: 10, color: '#64748b', marginTop: 2 },
  newShopCard: {
    width: 160,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  newShopMedia: { height: 96, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  newShopImg: { width: '100%', height: '100%' },
  miniRating: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: '#16a34a',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  miniRatingText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  newShopName: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  emptyBox: { backgroundColor: '#fff', padding: 24, borderRadius: 16, alignItems: 'center' },
  emptyText: { fontWeight: '700', color: '#334155', textAlign: 'center' },
  resetBtn: { marginTop: 12, backgroundColor: '#0284c7', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10 },
  resetBtnText: { color: '#fff', fontWeight: '800' },
  footer: { alignItems: 'center', paddingVertical: 24 },
  footerBrand: { fontSize: 16, fontWeight: '900', color: '#0284c7' },
  footerTag: { fontSize: 12, color: '#64748b', marginTop: 2 },
});
