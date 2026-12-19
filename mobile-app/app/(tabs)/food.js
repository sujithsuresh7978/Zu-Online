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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowUp,
  Bike,
  ChevronDown,
  Clock,
  Heart,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  Wallet,
  X,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { sortFoodCategoriesByTime } from '../../src/utils/timeSort';
import { getShopHeroPhoto, resolveImageSource } from '../../src/utils/images';
import { haptic } from '../../src/utils/haptics';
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
  const insets = useSafeAreaInsets();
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
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const scrollRef = useRef(null);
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
        const priDiff = Number(a.sortOrder ?? 99) - Number(b.sortOrder ?? 99);
        if (priDiff !== 0) return priDiff;
        return Number(a.distanceKm || 99) - Number(b.distanceKm || 99);
      });
  }, [shops, foodItems, searchQuery, activeFilter]);

  const handleManualRefresh = async () => {
    setManualRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setManualRefreshing(false);
    }
  };

  return (
    <View style={[styles.safe, { backgroundColor: isDark ? '#0D0F11' : '#FFFFFF' }]}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <ScrollView
        ref={scrollRef}
        style={[styles.scroll, isDark && { backgroundColor: '#0D0F11' }]}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 150 : 95 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 260 && !showBackToTop) setShowBackToTop(true);
          else if (y <= 260 && showBackToTop) setShowBackToTop(false);
        }}
        refreshControl={
          <RefreshControl
            refreshing={manualRefreshing}
            onRefresh={handleManualRefresh}
            tintColor="#007AFF"
            progressViewOffset={insets.top + 10}
          />
        }
      >
        {/* ===== Modern Sky-Blue Food Hero Section ===== */}
        <ImageBackground
          source={resolveImageSource('/images/hero-breakfast-dosa.jpg')}
          style={[styles.heroWrap, { paddingTop: insets.top + 8 }]}
          imageStyle={styles.heroBgImg}
          resizeMode="cover"
        >
          <View style={styles.heroTopScrim} />

          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backToHubBtn}
              onPress={() => {
                haptic.light();
                router.replace('/(tabs)');
              }}
              activeOpacity={0.85}
            >
              <ArrowLeft size={19} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.locBtn}
              onPress={() => {
                haptic.light();
                setEditingLocation(true);
              }}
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
                onPress={() => {
                  haptic.selection();
                  setActiveFilter(f.id);
                }}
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
                        onPress={() => {
                          haptic.light();
                          router.push(`/food/category/${cat.id}`);
                        }}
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

        {/* ===== Nearby Stores (Exact Vertical Portrait Card List) ===== */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[styles.sectionHeading, isDark && { color: '#F8FAFC' }]}>
                Nearby Stores
              </Text>
              <View
                style={[styles.syncDot, { backgroundColor: backendOnline ? '#22C55E' : '#F59E0B' }]}
              />
            </View>
            <Text style={styles.storeCountText}>{filteredShops.length} stores</Text>
          </View>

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
              const rawOffer = String(shop.offerBadge || '').trim();
              const photoOverlayText =
                String(shop.imageOfferText || '').trim() ||
                (shop.hasTopOffer &&
                rawOffer &&
                !rawOffer.toLowerCase().includes('cashback') &&
                rawOffer.toUpperCase() !== 'FREE DELIVERY'
                  ? rawOffer.toUpperCase()
                  : '');
              const bottomPillOffer =
                rawOffer && rawOffer.toUpperCase() !== 'FREE DELIVERY' ? rawOffer : '';

              return (
                <TouchableOpacity
                  key={shop.id}
                  style={[
                    styles.nearbyRowCard,
                    isDark && styles.nearbyRowCardDark,
                    !shop.isOpen && styles.storeCardClosed,
                  ]}
                  activeOpacity={shop.isOpen ? 0.88 : 1}
                  onPress={() => {
                    if (shop.isOpen) {
                      haptic.light();
                      router.push(`/shop/${shop.id}`);
                    }
                  }}
                >
                  {/* Left Rounded Portrait Image */}
                  <View style={[styles.nearbyPortraitBox, isDark && { backgroundColor: '#1E293B' }]}>
                    {heroPhoto ? (
                      <Image source={heroPhoto} style={styles.storeImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.storeThumbInner}>
                        <Text style={{ fontSize: 38 }}>{shop.emoji || '🍲'}</Text>
                      </View>
                    )}

                    {/* Top-right Favorite Heart */}
                    <TouchableOpacity
                      style={styles.portraitFavBtn}
                      onPress={() => toggleFavShop(shop.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Heart
                        size={19}
                        color={isFav ? '#EF4444' : '#FFFFFF'}
                        fill={isFav ? '#EF4444' : 'rgba(0,0,0,0.32)'}
                      />
                    </TouchableOpacity>

                    {/* Bottom-left bold white promo text */}
                    {!!photoOverlayText && shop.isOpen && (
                      <View style={styles.portraitBottomScrim}>
                        <Text style={styles.portraitOverlayText} numberOfLines={2}>
                          {photoOverlayText}
                        </Text>
                      </View>
                    )}

                    {!shop.isOpen && (
                      <View style={styles.closedOverlay}>
                        <Text style={styles.closedText}>CLOSED</Text>
                      </View>
                    )}
                  </View>

                  {/* Right Store Details */}
                  <View style={styles.nearbyRightCol}>
                    <Text
                      style={[styles.nearbyStoreName, isDark && { color: '#F8FAFC' }]}
                      numberOfLines={1}
                    >
                      {shop.name}
                    </Text>

                    <View style={styles.nearbyRatingRow}>
                      <View style={styles.greenStarCircle}>
                        <Star size={9.5} color="#FFFFFF" fill="#FFFFFF" />
                      </View>
                      <Text style={[styles.nearbyRatingBold, isDark && { color: '#E2E8F0' }]}>
                        {Number(shop.rating || 4.5).toFixed(1)} ({shop.reviewCount || '100+'}) •{' '}
                        {shop.time || '15-30 min'}
                      </Text>
                    </View>

                    <Text
                      style={[styles.nearbyCuisineText, isDark && { color: '#94A3B8' }]}
                      numberOfLines={1}
                    >
                      {shop.cuisine || 'Multi-Cuisine'}
                    </Text>

                    <Text
                      style={[styles.nearbyDistanceText, isDark && { color: '#64748B' }]}
                      numberOfLines={1}
                    >
                      {shop.zone || location?.label || 'Nearby'} •{' '}
                      {Number(shop.distanceKm || 1.5).toFixed(1)} km away
                    </Text>

                    {(Boolean(shop.freeDelivery) || !!bottomPillOffer) && (
                      <View style={styles.nearbyPillsStack}>
                        {Boolean(shop.freeDelivery) && (
                          <View
                            style={[
                              styles.freeDeliveryPill,
                              isDark && { backgroundColor: '#1E3A8A' },
                            ]}
                          >
                            <Bike size={12} color={isDark ? '#7DD3FC' : '#0284C7'} />
                            <Text
                              style={[
                                styles.freeDeliveryPillText,
                                isDark && { color: '#7DD3FC' },
                              ]}
                            >
                              FREE DELIVERY
                            </Text>
                          </View>
                        )}
                        {!!bottomPillOffer && (
                          <View
                            style={[
                              styles.cashbackPill,
                              isDark && { backgroundColor: '#0C4A6E' },
                            ]}
                          >
                            <Wallet size={12} color={isDark ? '#38BDF8' : '#007AFF'} />
                            <Text
                              style={[
                                styles.cashbackPillText,
                                isDark && { color: '#38BDF8' },
                              ]}
                              numberOfLines={1}
                            >
                              {bottomPillOffer}
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {Boolean(showBackToTop) && (
        <TouchableOpacity
          style={[styles.backToTopPill, { top: insets.top + 10 }, isDark && styles.backToTopPillDark]}
          activeOpacity={0.85}
          onPress={() => {
            haptic.light();
            scrollRef.current?.scrollTo({ y: 0, animated: true });
          }}
        >
          <View style={[styles.backToTopIconCircle, isDark && { backgroundColor: '#F8FAFC' }]}>
            <ArrowUp size={12} color={isDark ? '#111827' : '#FFFFFF'} strokeWidth={2.8} />
          </View>
          <Text style={[styles.backToTopText, isDark && { color: '#F8FAFC' }]}>Back to top</Text>
        </TouchableOpacity>
      )}

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </View>
  );
}

const PORTRAIT_W = Math.min(138, Math.max(122, Math.round(SCREEN_W * 0.34)));

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1, backgroundColor: '#FFFFFF' },
  heroWrap: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  heroBgImg: { transform: [{ scale: 1.05 }] },
  heroTopScrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2, 62, 138, 0.56)' },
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
    backgroundColor: 'rgba(0, 122, 255, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(186, 230, 253, 0.65)',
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
  filterPillActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderColor: '#38BDF8',
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
  },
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

  closedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17,24,39,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 0.6 },

  bannerRow: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  midPromoBanner: {
    width: 260,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 16,
    padding: 14,
  },
  midPromoTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#007AFF',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginBottom: 6,
  },
  midPromoTagText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '900' },
  midPromoTitle: { fontSize: 14.5, fontWeight: '900', color: '#0F172A' },
  midPromoSub: { fontSize: 12, color: '#475569', marginTop: 3 },

  storeCountText: { fontSize: 12, fontWeight: '700', color: '#6B7280', marginBottom: 10 },
  nearbyRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 15,
    padding: 7,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF2F7',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  nearbyRowCardDark: {
    backgroundColor: '#151921',
    borderColor: '#222834',
  },
  storeCardClosed: { opacity: 0.6 },
  nearbyPortraitBox: {
    width: PORTRAIT_W,
    height: 184,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  storeImg: { width: '100%', height: '100%' },
  storeThumbInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  portraitFavBtn: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portraitBottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    paddingTop: 22,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.50)',
  },
  portraitOverlayText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 18,
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  nearbyRightCol: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
  },
  nearbyStoreName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: -0.2,
  },
  nearbyRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenStarCircle: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearbyRatingBold: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1F2937',
  },
  nearbyCuisineText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
  },
  nearbyDistanceText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  nearbyPillsStack: {
    gap: 5,
    marginTop: 3,
  },
  freeDeliveryPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  freeDeliveryPillText: {
    color: '#0284C7',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  cashbackPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  cashbackPillText: {
    color: '#B45309',
    fontSize: 11,
    fontWeight: '800',
  },
  backToTopPill: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    zIndex: 35,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 6,
  },
  backToTopPillDark: {
    backgroundColor: 'rgba(24, 27, 31, 0.90)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  backToTopIconCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backToTopText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#111827',
  },

  emptyBox: { alignItems: 'center', paddingVertical: 22 },
  emptyText: { color: '#6B7280', fontSize: 13, textAlign: 'center', marginBottom: 10 },
  resetBtn: { backgroundColor: '#007AFF', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  resetBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 },
});
