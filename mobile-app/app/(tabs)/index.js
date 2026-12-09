import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  Modal,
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
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  ChevronDown,
  Clock,
  Gamepad2,
  Heart,
  LayoutGrid,
  MapPin,
  Search,
  Star,
  X,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { getShopHeroPhoto, resolveImageSource } from '../../src/utils/images';
import { sortFoodCategoriesByTime } from '../../src/utils/timeSort';
import ShopCard from '../../src/components/ShopCard';
import BottomCartBar from '../../src/components/BottomCartBar';
import BottomOrderTracker from '../../src/components/BottomOrderTracker';

const { width: SCREEN_W } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const {
    location,
    setEditingLocation,
    categories,
    foodCategories,
    foodItems,
    shops,
    banners,
    appFeatures,
    favShopIds,
    toggleFavShop,
    cart,
    loading,
    refreshAll,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [servicesOpen, setServicesOpen] = useState(false);
  const bannerScrollRef = useRef(null);

  const heroBanners = useMemo(() => {
    const filtered = banners.filter((b) => b.placement === 'all' || b.placement === 'home' || b.placement === 'food-top');
    const firstSlide = {
      id: 'default-hero-1',
      titleLine1: 'Wake Up to',
      titleLine2: 'Tasty Savings!!',
      subtitle: 'Enjoy 30% OFF (Up to €5)',
      tag: 'FREE DELIVERY',
      imageUrl: '/images/hero-breakfast-dosa.jpg',
    };
    const mapped = filtered.map((b, idx) => ({
      id: b.id || `ban-${idx}`,
      titleLine1: b.offerSource || (idx === 0 ? 'Super Zu Deals' : 'Hot Offer'),
      titleLine2: b.title || 'Tasty Savings!!',
      subtitle: b.subtitle || 'Order fresh food delivered fast',
      tag: b.tag || 'FREE DELIVERY',
      imageUrl: b.imageUrl || '/images/hero-breakfast-dosa.jpg',
    }));
    return [firstSlide, ...mapped].slice(0, 4);
  }, [banners]);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => {
        const next = (prev + 1) % heroBanners.length;
        bannerScrollRef.current?.scrollTo({ x: next * SCREEN_W, animated: true });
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
        cat.name.toLowerCase().includes(q) ||
        (cat.subCategories || []).some((sc) => sc.toLowerCase().includes(q))
    );
  }, [foodCategories, searchQuery]);

  // Group into columns of 2 plates so it scrolls horizontally in 2 neat rows like the reference screenshot
  const categoryColumns = useMemo(() => {
    const cols = [];
    for (let i = 0; i < sortedFoodCategories.length; i += 2) {
      cols.push(sortedFoodCategories.slice(i, i + 2));
    }
    return cols;
  }, [sortedFoodCategories]);

  const nearbyShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...shops]
      .filter((shop) => {
        if (!q) return true;
        const shopMatch =
          shop.name.toLowerCase().includes(q) ||
          (shop.cuisine || '').toLowerCase().includes(q) ||
          (shop.zone || '').toLowerCase().includes(q);
        const itemMatch = foodItems.some(
          (it) => it.shopId === shop.id && it.isAvailable !== false && it.name.toLowerCase().includes(q)
        );
        return shopMatch || itemMatch;
      })
      .sort((a, b) => {
        if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
        return Number(a.distanceKm || 99) - Number(b.distanceKm || 99);
      });
  }, [shops, foodItems, searchQuery]);

  const visibleServices = useMemo(
    () =>
      categories.filter((cat) => {
        if (cat.isVisible === false) return false;
        if (cat.id === 'super-zu' && appFeatures?.superZuEnabled === false) return false;
        return true;
      }),
    [categories, appFeatures]
  );

  const openServiceRoute = (cat) => {
    setServicesOpen(false);
    if (!cat.isActive) return;
    if (cat.id === 'food' || cat.route === '/food') router.push('/(tabs)/food');
    else if (cat.id === 'zu-fresh' || cat.route === '/zu-fresh') router.push('/(tabs)/zufresh');
    else if (cat.id === 'super-zu' || cat.route === '/super-zu') router.push('/(tabs)/super-zu');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" backgroundColor="#9B6800" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 150 : 90 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#fff" />}
      >
        {/* Top Warm Golden-Amber Hero Section */}
        <View style={styles.heroWrap}>
          {/* Smooth vertical golden-amber SVG gradient */}
          <View style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="heroAmberGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#8F6100" />
                  <Stop offset="35%" stopColor="#D39300" />
                  <Stop offset="100%" stopColor="#EEA700" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroAmberGrad)" />
            </Svg>
          </View>

          {/* Location Header & 2x2 Hub Switcher Button */}
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.locBtn} onPress={() => setEditingLocation(true)} activeOpacity={0.8}>
              <MapPin size={21} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <View style={styles.locTitleRow}>
                  <Text style={styles.locTitle}>Home</Text>
                  <ChevronDown size={16} color="#FFFFFF" />
                </View>
                <Text style={styles.locSub} numberOfLines={1}>
                  {location.label || 'Tap to set delivery location'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.hubCircleBtn}
              onPress={() => setServicesOpen(true)}
              activeOpacity={0.8}
              accessibilityLabel="Open all services"
            >
              <LayoutGrid size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Search Pill Bar */}
          <View style={styles.searchPill}>
            <Search size={18} color="rgba(255,255,255,0.88)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search your desired foods or restaurants"
              placeholderTextColor="rgba(255,255,255,0.82)"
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

          {/* Hero Promo Carousel */}
          {appFeatures?.heroBannerEnabled !== false && (
            <View style={styles.carouselWrap}>
              <ScrollView
                ref={bannerScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
                  if (!Number.isNaN(idx)) setBannerIndex(idx);
                }}
              >
                {heroBanners.map((slide) => {
                  const isDefaultDosa = slide.imageUrl === '/images/hero-breakfast-dosa.jpg';
                  const imgSrc = resolveImageSource(
                    slide.imageUrl,
                    resolveImageSource('/images/hero-breakfast-dosa.jpg')
                  );
                  return (
                    <View key={slide.id} style={styles.slide}>
                      {isDefaultDosa && imgSrc ? (
                        <>
                          <Image
                            source={imgSrc}
                            style={styles.slideBgPhoto}
                            resizeMode="cover"
                          />
                          <View pointerEvents="none" style={styles.slideTopBlend}>
                            <Svg width="100%" height="100%" preserveAspectRatio="none">
                              <Defs>
                                <LinearGradient id="slideSeamFade" x1="0%" y1="0%" x2="0%" y2="100%">
                                  <Stop offset="0%" stopColor="#D39300" stopOpacity="1" />
                                  <Stop offset="100%" stopColor="#D39300" stopOpacity="0" />
                                </LinearGradient>
                              </Defs>
                              <Rect x="0" y="0" width="100%" height="100%" fill="url(#slideSeamFade)" />
                            </Svg>
                          </View>
                        </>
                      ) : null}

                      {/* Soft gradient fade on left so text stays super crisp */}
                      <View style={styles.slideContent}>
                        <View style={styles.slideLeft}>
                          <Text style={styles.heroLine1} numberOfLines={1}>
                            {slide.titleLine1}
                          </Text>
                          <Text style={styles.heroLine2} numberOfLines={2}>
                            {slide.titleLine2}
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

                        {!isDefaultDosa && imgSrc && (
                          <Image source={imgSrc} style={styles.slideSidePhoto} resizeMode="cover" />
                        )}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {heroBanners.length > 1 && (
                <View style={styles.dotsRow}>
                  {heroBanners.map((b, idx) => (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => {
                        setBannerIndex(idx);
                        bannerScrollRef.current?.scrollTo({ x: idx * SCREEN_W, animated: true });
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
        </View>

        {/* What's in your mind? 2-Row Circular Plate Grid */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionHeading}>What&apos;s in your mind?</Text>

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
                        <View style={styles.plateOuter}>
                          <View style={styles.plateInner}>
                            {catImg ? (
                              <Image source={catImg} style={styles.plateImg} resizeMode="cover" />
                            ) : (
                              <Text style={{ fontSize: 28 }}>{cat.icon || '🍽️'}</Text>
                            )}
                          </View>
                        </View>
                        <Text style={styles.plateLabel} numberOfLines={1}>
                          {cat.name.toUpperCase()}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No matching categories found for &quot;{searchQuery}&quot;.</Text>
          )}
        </View>

        {/* Nearby Stores Carousel Card matching screenshot */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Nearby Stores</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/food')}>
              <Text style={styles.seeAllText}>See all</Text>
            </TouchableOpacity>
          </View>

          {nearbyShops.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.nearbyScroll}
            >
              {nearbyShops.slice(0, 6).map((shop) => {
                const imgSrc = resolveImageSource(getShopHeroPhoto(shop, foodItems));
                const isFav = favShopIds.includes(shop.id);
                return (
                  <TouchableOpacity
                    key={shop.id}
                    style={[styles.nearbyCard, !shop.isOpen && styles.nearbyCardClosed]}
                    activeOpacity={0.88}
                    onPress={() => {
                      if (shop.isOpen) router.push(`/shop/${shop.id}`);
                    }}
                  >
                    <View style={styles.nearbyThumbWrap}>
                      {imgSrc ? (
                        <Image source={imgSrc} style={styles.nearbyThumb} resizeMode="cover" />
                      ) : (
                        <View style={styles.nearbyPlaceholder}>
                          <Text style={{ fontSize: 32 }}>{shop.emoji || '🏪'}</Text>
                        </View>
                      )}

                      <TouchableOpacity
                        style={styles.heartBtn}
                        onPress={() => toggleFavShop(shop.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Heart
                          size={15}
                          color={isFav ? '#EF4444' : '#FFFFFF'}
                          fill={isFav ? '#EF4444' : 'transparent'}
                        />
                      </TouchableOpacity>

                      {!shop.isOpen && (
                        <View style={styles.closedChip}>
                          <Text style={styles.closedChipText}>Closed</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.nearbyInfo}>
                      <Text style={styles.nearbyName} numberOfLines={1}>
                        {shop.name}
                      </Text>
                      <Text style={styles.nearbyTime}>{shop.time || '15-25 min'}</Text>

                      <View style={styles.nearbyMetaRow}>
                        <Star size={12} color="#F59E0B" fill="#F59E0B" />
                        <Text style={styles.nearbyRating}>{shop.rating || '4.6'}</Text>
                        <Text style={styles.nearbyDot}>•</Text>
                        <Text style={styles.nearbyZone} numberOfLines={1}>
                          {shop.cuisine || shop.zone}
                        </Text>
                      </View>

                      {!!shop.offerBadge && (
                        <View style={styles.nearbyOfferPill}>
                          <Text style={styles.nearbyOfferText} numberOfLines={1}>
                            {shop.offerBadge}
                          </Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No nearby stores match your search.</Text>
          )}
        </View>

        {/* Full Explore Restaurants List below */}
        <View style={[styles.sectionBlock, { paddingTop: 4 }]}>
          <Text style={styles.sectionHeading}>Popular Around You</Text>
          <View style={{ marginTop: 10 }}>
            {nearbyShops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} foodItems={foodItems} />
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Services Hub Modal triggered by top-right 2x2 grid button */}
      <Modal
        visible={servicesOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setServicesOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>All Zu Online Services</Text>
                <Text style={styles.modalSub}>Switch between verticals or play Spin &amp; Win</Text>
              </View>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setServicesOpen(false)}>
                <X size={18} color="#374151" />
              </TouchableOpacity>
            </View>

            <View style={styles.servicesGrid}>
              {visibleServices.map((cat) => {
                const catImg = resolveImageSource(cat.image);
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.serviceTile, !cat.isActive && { opacity: 0.65 }]}
                    activeOpacity={cat.isActive ? 0.85 : 1}
                    onPress={() => openServiceRoute(cat)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.serviceName}>{cat.name}</Text>
                      <Text style={styles.serviceDesc} numberOfLines={2}>
                        {cat.description}
                      </Text>
                      <View
                        style={[
                          styles.servicePill,
                          { backgroundColor: cat.isActive ? '#FEF3C7' : '#F3F4F6' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.servicePillText,
                            { color: cat.isActive ? '#B45309' : '#6B7280' },
                          ]}
                        >
                          {cat.badge || (cat.isActive ? 'OPEN NOW' : 'COMING SOON')}
                        </Text>
                      </View>
                    </View>
                    {catImg ? (
                      <Image source={catImg} style={styles.serviceThumb} resizeMode="cover" />
                    ) : (
                      <Text style={{ fontSize: 28 }}>{cat.icon || '🛍️'}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={styles.spinTile}
                onPress={() => {
                  setServicesOpen(false);
                  router.push('/games');
                }}
              >
                <Gamepad2 size={20} color="#EA580C" />
                <Text style={styles.spinTileText}>Zu Spin &amp; Win Rewards</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#8F6100' },
  scroll: { flex: 1, backgroundColor: '#FFFFFF' },
  heroWrap: {
    position: 'relative',
    paddingTop: 6,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
    zIndex: 2,
  },
  locBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 10,
  },
  locTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  locTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  locSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  hubCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: 'rgba(92, 60, 0, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    zIndex: 2,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 8,
  },
  carouselWrap: {
    position: 'relative',
  },
  slide: {
    width: SCREEN_W,
    minHeight: 220,
    position: 'relative',
    justifyContent: 'center',
  },
  slideBgPhoto: {
    ...StyleSheet.absoluteFillObject,
    width: SCREEN_W,
    height: '100%',
  },
  slideTopBlend: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 44,
    zIndex: 1,
  },
  slideContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
    zIndex: 2,
  },
  slideLeft: {
    width: '62%',
  },
  heroLine1: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroLine2: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    lineHeight: 30,
    marginTop: 1,
    textShadowColor: 'rgba(0,0,0,0.26)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroSub: {
    color: '#FFFBEB',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 7,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  freeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#7C4500',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 22,
  },
  freeBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  slideSidePhoto: {
    width: 120,
    height: 120,
    borderRadius: 20,
    marginLeft: 'auto',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    zIndex: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  dotActive: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  sectionBlock: {
    backgroundColor: '#FFFFFF',
    paddingTop: 18,
    paddingBottom: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 16,
  },
  sectionHeading: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#111827',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#EA580C',
    marginBottom: 12,
  },
  platesRow: {
    paddingHorizontal: 12,
    gap: 4,
  },
  plateCol: {
    width: 82,
    gap: 14,
  },
  plateItem: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  plateOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    padding: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  plateInner: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateImg: {
    width: '100%',
    height: '100%',
  },
  plateLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#374151',
    marginTop: 6,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  nearbyScroll: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 12,
  },
  nearbyCard: {
    width: SCREEN_W * 0.84,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: 12,
  },
  nearbyCardClosed: {
    opacity: 0.65,
  },
  nearbyThumbWrap: {
    width: 112,
    height: 86,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1F2937',
    position: 'relative',
  },
  nearbyThumb: {
    width: '100%',
    height: '100%',
  },
  nearbyPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#374151',
  },
  heartBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(17,24,39,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedChip: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  closedChipText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  nearbyInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  nearbyName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  nearbyTime: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#4B5563',
    marginTop: 2,
  },
  nearbyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  nearbyRating: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  nearbyDot: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  nearbyZone: {
    fontSize: 11.5,
    color: '#6B7280',
    flex: 1,
  },
  nearbyOfferPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#FFF7ED',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  nearbyOfferText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  emptyText: {
    paddingHorizontal: 16,
    color: '#6B7280',
    fontSize: 13,
    paddingVertical: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  modalSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  servicesGrid: {
    gap: 10,
  },
  serviceTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    padding: 12,
    gap: 12,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  serviceDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  servicePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 6,
  },
  servicePillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  serviceThumb: {
    width: 58,
    height: 58,
    borderRadius: 12,
  },
  spinTile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 4,
  },
  spinTileText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#EA580C',
  },
});
