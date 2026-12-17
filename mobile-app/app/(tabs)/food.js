import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  ImageBackground,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  Heart,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { lightTheme } from '../../src/theme';
import { sortFoodCategoriesByTime } from '../../src/utils/timeSort';
import { getShopHeroPhoto, resolveImageSource } from '../../src/utils/images';
import BottomCartBar from '../../src/components/BottomCartBar';
import BottomOrderTracker from '../../src/components/BottomOrderTracker';

const { width: SCREEN_W } = Dimensions.get('window');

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
    foodCategories,
    shops,
    foodItems,
    banners,
    appFeatures,
    favShopIds,
    toggleFavShop,
    cart,
    loading,
    backendOnline,
    refreshAll,
    isDark,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [bannerIndex, setBannerIndex] = useState(0);
  const bannerScrollRef = useRef(null);

  const heroBanners = useMemo(() => {
    const filtered = banners.filter(
      (b) =>
        b.placement === 'food' ||
        b.placement === 'food-top' ||
        b.placement === 'category' ||
        b.placement === 'all'
    );
    const mapped = filtered.map((b, idx) => ({
      id: b.id || `food-ban-${idx}`,
      line1: b.offerSource && b.offerSource !== 'Company Offer' ? b.offerSource : 'Wake Up to',
      title: b.title || 'Tasty Savings!!',
      subtitle: b.subtitle || 'Enjoy 30% OFF (Up to €5)',
      tag: b.tag || 'FREE DELIVERY',
      imageUrl: b.imageUrl || '/images/hero-breakfast-dosa.jpg',
    }));
    return mapped.length > 0
      ? mapped
      : [
          {
            id: 'food-default-1',
            line1: 'Wake Up to',
            title: 'Tasty Savings!!',
            subtitle: 'Enjoy 30% OFF (Up to €5)',
            tag: 'FREE DELIVERY',
            imageUrl: '/images/hero-breakfast-dosa.jpg',
          },
        ];
  }, [banners]);

  const midBanners = useMemo(
    () => banners.filter((b) => b.placement === 'food-mid'),
    [banners]
  );

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => {
        const next = (prev + 1) % heroBanners.length;
        bannerScrollRef.current?.scrollTo({ x: next * (SCREEN_W - 32), animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [heroBanners.length]);

  const sortedFoodCategories = useMemo(() => {
    const base = sortFoodCategoriesByTime(foodCategories);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (cat) =>
        (cat.name || '').toLowerCase().includes(q) ||
        (cat.subCategories || []).some((sc) => String(sc || '').toLowerCase().includes(q))
    );
  }, [foodCategories, searchQuery]);

  // 2-row horizontal columns matching the Golden-Amber Food Home screenshot
  const categoryColumns = useMemo(() => {
    const cols = [];
    for (let i = 0; i < sortedFoodCategories.length; i += 2) {
      cols.push(sortedFoodCategories.slice(i, i + 2));
    }
    return cols;
  }, [sortedFoodCategories]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...shops]
      .filter((shop) => {
        if (q) {
          const shopMatch =
            (shop.name || '').toLowerCase().includes(q) ||
            (shop.cuisine || '').toLowerCase().includes(q) ||
            (shop.zone || '').toLowerCase().includes(q);
          const itemMatch = foodItems.some(
            (it) =>
              it.shopId === shop.id &&
              it.isAvailable !== false &&
              (it.name || '').toLowerCase().includes(q)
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

  const nearbyShops = useMemo(() => filteredShops.slice(0, 12), [filteredShops]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" backgroundColor="#A66D00" />
      <ScrollView
        style={[styles.scroll, isDark && { backgroundColor: '#0D0F11' }]}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 150 : 95 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#D97706" />
        }
      >
        {/* ===== Golden-Amber Food Hero Section ===== */}
        <ImageBackground
          source={resolveImageSource('/images/hero-breakfast-dosa.jpg')}
          style={styles.heroWrap}
          imageStyle={styles.heroBgImg}
          resizeMode="cover"
        >
          <View style={styles.heroTopScrim} />

          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backToHubBtn}
              onPress={() => router.replace('/(tabs)')}
              activeOpacity={0.85}
            >
              <ArrowLeft size={19} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.locBtn}
              onPress={() => setEditingLocation(true)}
              activeOpacity={0.85}
            >
              <MapPin size={18} color="#FFFFFF" />
              <View style={{ flex: 1, marginLeft: 7 }}>
                <View style={styles.locTitleRow}>
                  <Text style={styles.locTitle}>Home</Text>
                  <ChevronDown size={14} color="#FFFFFF" />
                </View>
                <Text style={styles.locSub} numberOfLines={1}>
                  {location?.label || location?.address || 'Tap to set delivery location'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.searchPill}>
            <Search size={17} color="rgba(255,255,255,0.88)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search your desired foods or restaurants"
              placeholderTextColor="rgba(255,255,255,0.84)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>

          {appFeatures?.heroBannerEnabled !== false && (
            <View style={styles.carouselWrap}>
              <ScrollView
                ref={bannerScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / (SCREEN_W - 32));
                  if (!Number.isNaN(idx)) setBannerIndex(idx);
                }}
              >
                {heroBanners.map((slide) => (
                  <View key={slide.id} style={styles.slide}>
                    <View style={styles.slideTextBox}>
                      <Text style={styles.heroLine1} numberOfLines={1}>
                        {slide.line1}
                      </Text>
                      <Text style={styles.heroLine2} numberOfLines={2}>
                        {slide.title}
                      </Text>
                      <Text style={styles.heroSub} numberOfLines={2}>
                        {slide.subtitle}
                      </Text>
                      <View style={styles.freeBadge}>
                        <Text style={styles.freeBadgeText}>
                          {(slide.tag || 'FREE DELIVERY').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>

              {heroBanners.length > 1 && (
                <View style={styles.dotsRow}>
                  {heroBanners.map((b, idx) => (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => {
                        setBannerIndex(idx);
                        bannerScrollRef.current?.scrollTo({
                          x: idx * (SCREEN_W - 32),
                          animated: true,
                        });
                      }}
                      style={[
                        styles.dot,
                        idx === bannerIndex % heroBanners.length && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
        </ImageBackground>

        {/* ===== Food Filter Chips ===== */}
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
                style={[
                  styles.filterPill,
                  isDark && !active && { backgroundColor: '#181B1F', borderColor: '#2A3040' },
                  active && styles.filterPillActive,
                ]}
                onPress={() => setActiveFilter(f.id)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    isDark && !active && { color: '#E2E8F0' },
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ===== "What's in your mind?" — 2-Row Circular Dish Plates ===== */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionHeading, isDark && { color: '#F8FAFC' }]}>What&apos;s in your mind?</Text>
          {categoryColumns.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.platesRow}
            >
              {categoryColumns.map((col, colIdx) => (
                <View key={`col-${colIdx}`} style={styles.plateCol}>
                  {col.map((cat) => {
                    const catImg = resolveImageSource(cat.image);
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={styles.plateItem}
                        activeOpacity={0.82}
                        onPress={() => router.push(`/food/category/${cat.id}`)}
                      >
                        <View style={styles.plateCircle}>
                          {catImg ? (
                            <Image source={catImg} style={styles.plateImg} resizeMode="cover" />
                          ) : (
                            <Text style={{ fontSize: 28 }}>{cat.icon || '🍽️'}</Text>
                          )}
                        </View>
                        <Text style={[styles.plateLabel, isDark && { color: '#E2E8F0' }]} numberOfLines={1}>
                          {(cat.name || 'FOOD').toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No matching food categories found.</Text>
          )}
        </View>

        {/* ===== "Nearby Stores" Horizontal Strip ===== */}
        {nearbyShops.length > 0 && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.sectionHeading, isDark && { color: '#F8FAFC' }]}>Nearby Stores</Text>
                <View
                  style={[styles.syncDot, { backgroundColor: backendOnline ? '#22C55E' : '#F59E0B' }]}
                />
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.nearbyScroll}
            >
              {nearbyShops.map((shop) => {
                const isFav = favShopIds.includes(shop.id);
                const heroPhoto = resolveImageSource(getShopHeroPhoto(shop, foodItems));

                return (
                  <TouchableOpacity
                    key={shop.id}
                    style={[
                      styles.nearbyCard,
                      isDark && { backgroundColor: '#181B1F', borderColor: '#2A3040' },
                      !shop.isOpen && styles.nearbyCardClosed,
                    ]}
                    activeOpacity={shop.isOpen ? 0.88 : 1}
                    onPress={() => {
                      if (shop.isOpen) router.push(`/shop/${shop.id}`);
                    }}
                  >
                    <View style={styles.nearbyThumbWrap}>
                      {heroPhoto ? (
                        <Image source={heroPhoto} style={styles.nearbyImg} resizeMode="cover" />
                      ) : (
                        <View style={styles.nearbyPlaceholder}>
                          <Text style={{ fontSize: 34 }}>{shop.emoji || '🏪'}</Text>
                        </View>
                      )}
                      {!shop.isOpen && (
                        <View style={styles.closedOverlay}>
                          <Text style={styles.closedText}>CLOSED</Text>
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.favBtn}
                        onPress={() => toggleFavShop(shop.id)}
                      >
                        <Heart
                          size={15}
                          color={isFav ? '#EF4444' : '#FFFFFF'}
                          fill={isFav ? '#EF4444' : 'rgba(0,0,0,0.35)'}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.nearbyInfo}>
                      <Text style={[styles.nearbyName, isDark && { color: '#F8FAFC' }]} numberOfLines={1}>
                        {shop.name}
                      </Text>
                      <View style={styles.nearbyMeta}>
                        <Clock size={11} color="#6B7280" />
                        <Text style={styles.nearbyTime}> {shop.time || '15-25 min'}</Text>
                        <Text style={styles.nearbyTime}> • </Text>
                        <Star size={11} color="#16A34A" fill="#16A34A" />
                        <Text style={[styles.nearbyRating, isDark && { color: '#F8FAFC' }]}> {shop.rating || '4.5'}</Text>
                      </View>
                      <Text style={styles.nearbyCuisine} numberOfLines={1}>
                        {shop.cuisine || shop.zone || 'Malta'}
                      </Text>
                      <View style={styles.nearbyBadges}>
                        {shop.freeDelivery && (
                          <View style={styles.badgeFree}>
                            <Text style={styles.badgeFreeText}>FREE DELIVERY</Text>
                          </View>
                        )}
                        {!!shop.offerBadge && (
                          <View style={styles.badgeCashback}>
                            <Text style={styles.badgeCashbackText}>{shop.offerBadge}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ===== Food Mid Promotional Banners ===== */}
        {midBanners.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bannerRow}>
            {midBanners.map((b) => (
              <View key={b.id} style={styles.midPromoBanner}>
                <View style={styles.midPromoTag}>
                  <Text style={styles.midPromoTagText}>{b.tag || 'DEAL'}</Text>
                </View>
                <Text style={styles.midPromoTitle}>{b.title}</Text>
                {!!b.subtitle && <Text style={styles.midPromoSub}>{b.subtitle}</Text>}
              </View>
            ))}
          </ScrollView>
        )}

        {/* ===== Full Restaurants List ===== */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionHeading, isDark && { color: '#F8FAFC' }]}>
            Restaurants in {location?.label || 'Your Area'} ({filteredShops.length})
          </Text>

          {filteredShops.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No matching restaurants found.</Text>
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
            filteredShops.map((shop) => {
              const isFav = favShopIds.includes(shop.id);
              const heroPhoto = resolveImageSource(getShopHeroPhoto(shop, foodItems));

              return (
                <TouchableOpacity
                  key={shop.id}
                  style={[
                    styles.storeCard,
                    isDark && { backgroundColor: '#181B1F', borderColor: '#2A3040' },
                    !shop.isOpen && styles.storeCardClosed,
                  ]}
                  activeOpacity={shop.isOpen ? 0.88 : 1}
                  onPress={() => {
                    if (shop.isOpen) router.push(`/shop/${shop.id}`);
                  }}
                >
                  <View style={styles.storeThumb}>
                    {heroPhoto ? (
                      <Image source={heroPhoto} style={styles.storeImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.storeThumbInner}>
                        <Text style={{ fontSize: 32 }}>{shop.emoji || '🏪'}</Text>
                      </View>
                    )}
                    {!shop.isOpen && (
                      <View style={styles.closedOverlay}>
                        <Text style={styles.closedText}>CLOSED</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.storeInfo}>
                    <View style={styles.storeTopRow}>
                      <Text style={[styles.storeName, isDark && { color: '#F8FAFC' }]} numberOfLines={1}>
                        {shop.name}
                      </Text>
                      <TouchableOpacity onPress={() => toggleFavShop(shop.id)} style={{ padding: 2 }}>
                        <Heart
                          size={17}
                          color={isFav ? '#EF4444' : '#94A3B8'}
                          fill={isFav ? '#EF4444' : 'transparent'}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.storeMeta}>
                      <Star size={12} color="#16A34A" fill="#16A34A" />
                      <Text style={[styles.storeRating, isDark && { color: '#F8FAFC' }]}>
                        {' '}
                        {shop.rating || '4.5'} ({shop.reviewCount || '0'})
                      </Text>
                      <Text style={styles.storeMetaSep}> • </Text>
                      <Clock size={12} color="#64748B" />
                      <Text style={styles.storeTime}> {shop.time || '15-25 min'}</Text>
                    </View>

                    <Text style={styles.storeCuisine} numberOfLines={1}>
                      {shop.cuisine} • {shop.zone || 'Malta'}
                    </Text>

                    <View style={styles.nearbyBadges}>
                      {shop.freeDelivery && (
                        <View style={styles.badgeFree}>
                          <Text style={styles.badgeFreeText}>FREE DELIVERY</Text>
                        </View>
                      )}
                      {!!shop.offerBadge && (
                        <View style={styles.badgeCashback}>
                          <Text style={styles.badgeCashbackText}>{shop.offerBadge}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#B77900' },
  scroll: { flex: 1, backgroundColor: '#FFFFFF' },
  heroWrap: {
    backgroundColor: '#D99B00',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  heroBgImg: { transform: [{ scale: 1.05 }] },
  heroTopScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(130, 82, 0, 0.28)' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  backToHubBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  locBtn: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  locTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  locSub: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '600' },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13.5,
    paddingVertical: 8,
    fontWeight: '600',
  },
  carouselWrap: { marginTop: 2 },
  slide: { width: SCREEN_W - 32, minHeight: 144, justifyContent: 'center' },
  slideTextBox: { maxWidth: '64%' },
  heroLine1: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroLine2: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    lineHeight: 29,
    textShadowColor: 'rgba(0,0,0,0.24)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  heroSub: {
    color: '#FFFBEB',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  freeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(110, 60, 0, 0.88)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 12,
  },
  freeBadgeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 10.5, letterSpacing: 0.4 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
  dotActive: { width: 16, backgroundColor: '#FFFFFF' },

  filterRow: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4, gap: 8 },
  filterLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  filterLabelText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  filterPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterPillActive: { backgroundColor: '#EA580C', borderColor: '#EA580C' },
  filterPillText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  filterPillTextActive: { color: '#FFFFFF' },

  sectionBlock: { paddingTop: 18, paddingHorizontal: 16 },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeading: { fontSize: 18, fontWeight: '900', color: '#111827', marginBottom: 12 },
  syncDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 10 },
  platesRow: { gap: 16, paddingBottom: 4 },
  plateCol: { gap: 14, alignItems: 'center' },
  plateItem: { alignItems: 'center', width: 74 },
  plateCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    elevation: 3,
  },
  plateImg: { width: '100%', height: '100%' },
  plateLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#374151',
    marginTop: 6,
    textAlign: 'center',
  },

  nearbyScroll: { gap: 12, paddingBottom: 8 },
  nearbyCard: {
    width: 268,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    elevation: 2,
    gap: 10,
  },
  nearbyCardClosed: { opacity: 0.65 },
  nearbyThumbWrap: {
    width: 94,
    height: 94,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  nearbyImg: { width: '100%', height: '100%' },
  nearbyPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  closedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17,24,39,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  favBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearbyInfo: { flex: 1, justifyContent: 'space-between' },
  nearbyName: { fontSize: 15, fontWeight: '800', color: '#111827' },
  nearbyMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  nearbyTime: { fontSize: 11.5, color: '#6B7280', fontWeight: '600' },
  nearbyRating: { fontSize: 11.5, color: '#111827', fontWeight: '800' },
  nearbyCuisine: { fontSize: 11.5, color: '#6B7280', marginTop: 2 },
  nearbyBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  badgeFree: { backgroundColor: '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  badgeFreeText: { color: '#15803D', fontSize: 9, fontWeight: '800' },
  badgeCashback: { backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  badgeCashbackText: { color: '#B45309', fontSize: 9, fontWeight: '800' },

  bannerRow: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  midPromoBanner: {
    width: 260,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 16,
    padding: 14,
  },
  midPromoTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#EA580C',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginBottom: 6,
  },
  midPromoTagText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '900' },
  midPromoTitle: { fontSize: 14.5, fontWeight: '900', color: '#0F172A' },
  midPromoSub: { fontSize: 12, color: '#475569', marginTop: 3 },

  storeCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 11,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
    gap: 12,
    elevation: 2,
  },
  storeCardClosed: { opacity: 0.65 },
  storeThumb: {
    width: 96,
    height: 96,
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  storeImg: { width: '100%', height: '100%' },
  storeThumbInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  storeInfo: { flex: 1, justifyContent: 'space-between' },
  storeTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  storeName: { fontSize: 15.5, fontWeight: '900', color: '#111827', flex: 1 },
  storeMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  storeRating: { fontSize: 12, fontWeight: '800', color: '#111827' },
  storeMetaSep: { fontSize: 12, color: '#94A3B8' },
  storeTime: { fontSize: 12, color: lightTheme.textSecondary, fontWeight: '600' },
  storeCuisine: { fontSize: 12, color: '#64748B', marginTop: 2 },

  emptyBox: { alignItems: 'center', paddingVertical: 22 },
  emptyText: { color: '#6B7280', fontSize: 13, textAlign: 'center', marginBottom: 10 },
  resetBtn: { backgroundColor: '#EA580C', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  resetBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 },
});
