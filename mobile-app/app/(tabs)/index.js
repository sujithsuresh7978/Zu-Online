import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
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
import { ChevronDown, LayoutGrid, MapPin, Search, Sparkles, X } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { resolveImageSource } from '../../src/utils/images';
import { haptic } from '../../src/utils/haptics';
import BottomCartBar from '../../src/components/BottomCartBar';
import BottomOrderTracker from '../../src/components/BottomOrderTracker';

const { width: SCREEN_W } = Dimensions.get('window');

function cleanHtmlText(str) {
  return String(str || '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .trim();
}

export default function CategoryHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    location,
    setEditingLocation,
    categories,
    banners,
    appFeatures,
    cart,
    loading,
    refreshAll,
    isDark,
    showDialog,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const bannerScrollRef = useRef(null);

  const hubBanners = useMemo(() => {
    const filtered = banners.filter(
      (b) => b.placement === 'home' || b.placement === 'all' || !b.placement
    );
    const mapped = filtered.map((b, idx) => ({
      id: b.id || `hub-ban-${idx}`,
      title: cleanHtmlText(b.title || 'Spend €399 & Get €125 OFF'),
      subtitle: cleanHtmlText(b.subtitle || ''),
      tag: cleanHtmlText(b.tag || 'FREE DELIVERY'),
      secondTag: b.offerSource ? cleanHtmlText(b.offerSource) : '10% CASHBACK',
      imageUrl: b.imageUrl || '/images/cat-food-cutout.jpg',
    }));
    return mapped.length > 0
      ? mapped
      : [
          {
            id: 'default-hub-1',
            title: 'Spend €25 & Get €5 OFF',
            subtitle: 'Hot meals, fresh groceries & more at your door.',
            tag: 'FREE DELIVERY',
            secondTag: '10% CASHBACK',
            imageUrl: '/images/cat-food-cutout.jpg',
          },
        ];
  }, [banners]);

  useEffect(() => {
    if (hubBanners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => {
        const next = (prev + 1) % hubBanners.length;
        bannerScrollRef.current?.scrollTo({ x: next * SCREEN_W, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [hubBanners.length]);

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((cat) => {
      if (cat.isVisible === false) return false;
      if (cat.id === 'super-zu' && appFeatures?.superZuEnabled === false) return false;
      if (!q) return true;
      return (
        cleanHtmlText(cat.name).toLowerCase().includes(q) ||
        cleanHtmlText(cat.description).toLowerCase().includes(q) ||
        cleanHtmlText(cat.badge).toLowerCase().includes(q)
      );
    });
  }, [categories, appFeatures, searchQuery]);

  const handleOpenCategory = (cat) => {
    haptic.medium();
    const id = String(cat.id || '').toLowerCase();
    const route = String(cat.route || '').toLowerCase();
    const name = cleanHtmlText(cat.name).toLowerCase();

    if (id === 'food' || route === '/food' || name.includes('food')) {
      router.push('/(tabs)/food');
      return;
    }
    if (id === 'zu-fresh' || route === '/zu-fresh' || name.includes('fresh')) {
      router.push('/(tabs)/zufresh');
      return;
    }
    if (id === 'super-zu' || route === '/super-zu' || name.includes('super')) {
      router.push('/(tabs)/super-zu');
      return;
    }
    if (cat.isActive === false) {
      showDialog({
        title: cleanHtmlText(cat.name) || 'Coming Soon',
        message: `${cleanHtmlText(cat.name)} is launching soon in your area!`,
        tone: 'warning',
        confirmText: 'Got It',
      });
      return;
    }
    router.push('/(tabs)/food');
  };

  const handleManualRefresh = async () => {
    setManualRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setManualRefreshing(false);
    }
  };

  return (
    <View style={[styles.safe, { backgroundColor: isDark ? '#0B1120' : '#F1F7FE' }]}>
      <StatusBar style="light" translucent backgroundColor="transparent" />

      <ScrollView
        style={[styles.scroll, !isDark && { backgroundColor: '#F1F7FE' }]}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 150 : 95 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={manualRefreshing}
            onRefresh={handleManualRefresh}
            tintColor="#FFFFFF"
            progressViewOffset={insets.top + 10}
          />
        }
      >
        {/* ===== Modern Sky-Blue Hero Banner Area ===== */}
        <View style={[styles.skyHero, { paddingTop: insets.top + 8 }]}>
          {/* Top Location Row */}
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.locBtn}
              onPress={() => {
                haptic.light();
                setEditingLocation(true);
              }}
              activeOpacity={0.85}
            >
              <MapPin size={20} color="#FFFFFF" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <View style={styles.locTitleRow}>
                  <Text style={styles.locTitle}>Home</Text>
                  <ChevronDown size={14} color="#FFFFFF" />
                </View>
                <Text style={styles.locSub} numberOfLines={1}>
                  {location?.label || location?.address || 'Tap to set delivery location'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.foodShortcutBtn}
              onPress={() => {
                haptic.light();
                router.push('/(tabs)/food');
              }}
              activeOpacity={0.85}
            >
              <LayoutGrid size={17} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Translucent Search Input */}
          <View style={styles.searchPill}>
            <Search size={17} color="rgba(255,255,255,0.88)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search services or jump to Food..."
              placeholderTextColor="rgba(255,255,255,0.82)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              onSubmitEditing={() => {
                if (visibleCategories.length === 0 && searchQuery.trim()) {
                  router.push('/(tabs)/food');
                }
              }}
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>

          {/* Hero Promo Carousel */}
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
            {hubBanners.map((slide) => {
              const bannerImg = resolveImageSource(slide.imageUrl);
              return (
                <TouchableOpacity
                  key={slide.id}
                  style={styles.bannerSlide}
                  activeOpacity={0.92}
                  onPress={() => {
                    haptic.light();
                    router.push('/(tabs)/food');
                  }}
                >
                  <View style={styles.bannerArtWrap}>
                    {bannerImg ? (
                      <Image source={bannerImg} style={styles.bannerArtImg} resizeMode="cover" />
                    ) : (
                      <Text style={{ fontSize: 54 }}>🍲</Text>
                    )}
                  </View>
                  <View style={styles.bannerCopy}>
                    <View style={styles.sparkleBadge}>
                      <Sparkles size={11} color="#E0F2FE" />
                      <Text style={styles.sparkleBadgeText}>LIMITED OFFER</Text>
                    </View>
                    <Text style={styles.bannerTitle} numberOfLines={2}>
                      {slide.title}
                    </Text>
                    {!!slide.subtitle && (
                      <Text style={styles.bannerSub} numberOfLines={2}>
                        {slide.subtitle}
                      </Text>
                    )}
                    <View style={styles.bannerChipsRow}>
                      <View style={styles.chipFilledSky}>
                        <Text style={styles.chipFilledText}>
                          {(slide.tag || 'FREE DELIVERY').toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.chipOutline}>
                        <Text style={styles.chipOutlineText}>
                          {(slide.secondTag || '10% CASHBACK').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {hubBanners.length > 1 && (
            <View style={styles.dotsRow}>
              {hubBanners.map((b, idx) => (
                <View
                  key={b.id}
                  style={[
                    styles.dot,
                    idx === bannerIndex % hubBanners.length && styles.dotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* ===== 2x2 Service Category Hub Grid (Sky-Blue Mixed Theme) ===== */}
        <View style={[styles.darkBody, !isDark && { backgroundColor: '#F1F7FE' }]}>
          {visibleCategories.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No matching category found.</Text>
              <TouchableOpacity
                style={styles.searchFoodBtn}
                onPress={() => {
                  haptic.medium();
                  router.push('/(tabs)/food');
                }}
              >
                <Text style={styles.searchFoodBtnText}>Search in Food Delivery →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.grid}>
              {visibleCategories.map((cat) => {
                const catImg = resolveImageSource(cat.image);
                const title = cleanHtmlText(cat.name).toUpperCase();
                const subtitle = cleanHtmlText(cat.description).toUpperCase();
                const badgeText = cleanHtmlText(
                  cat.badge || (cat.isActive === false ? 'COMING SOON' : 'EXPLORE')
                ).toUpperCase();
                const isInactive = cat.isActive === false;

                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.catCard,
                      !isDark && { backgroundColor: '#FFFFFF', borderColor: '#DBEAFE' },
                      isInactive && styles.catCardMuted,
                    ]}
                    activeOpacity={0.86}
                    onPress={() => handleOpenCategory(cat)}
                  >
                    <View style={styles.catTopText}>
                      <Text style={[styles.catTitle, !isDark && { color: '#0F172A' }]} numberOfLines={2}>
                        {title}
                      </Text>
                      {!!subtitle && (
                        <Text style={[styles.catSub, !isDark && { color: '#64748B' }]} numberOfLines={2}>
                          {subtitle}
                        </Text>
                      )}
                    </View>

                    <View
                      style={[
                        styles.offerPill,
                        isInactive ? styles.offerPillMuted : styles.offerPillSky,
                      ]}
                    >
                      <Text
                        style={[
                          styles.offerPillText,
                          isInactive && { color: '#94A3B8' },
                        ]}
                        numberOfLines={1}
                      >
                        {badgeText}
                      </Text>
                    </View>

                    {/* White rounded bottom-right photo cutout matching screenshot */}
                    <View style={styles.cutoutBox}>
                      {catImg ? (
                        <Image source={catImg} style={styles.cutoutImg} resizeMode="cover" />
                      ) : (
                        <Text style={{ fontSize: 38 }}>{cat.icon || '🛍️'}</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </View>
  );
}

const CARD_W = (SCREEN_W - 32 - 12) / 2;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284C7' },
  scroll: { flex: 1, backgroundColor: '#0B1120' },

  skyHero: {
    backgroundColor: '#0284C7',
    paddingTop: 10,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  locBtn: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  locTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  locSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600' },
  foodShortcutBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },

  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13.5,
    paddingVertical: 8,
    fontWeight: '600',
  },

  bannerSlide: {
    width: SCREEN_W,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 148,
  },
  bannerArtWrap: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: '#0369A1',
    borderWidth: 2,
    borderColor: 'rgba(186, 230, 253, 0.75)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerArtImg: { width: '100%', height: '100%' },
  bannerCopy: { flex: 1 },
  sparkleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  sparkleBadgeText: {
    color: '#E0F2FE',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 26,
  },
  bannerSub: {
    color: '#E0F2FE',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 4,
  },
  bannerChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  chipFilledSky: {
    borderWidth: 1,
    borderColor: '#7DD3FC',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipFilledText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '900' },
  chipOutline: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  chipOutlineText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { width: 14, backgroundColor: '#FFFFFF' },

  darkBody: {
    backgroundColor: '#0B1120',
    paddingHorizontal: 16,
    paddingTop: 18,
    minHeight: 460,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  catCard: {
    width: CARD_W,
    height: 196,
    backgroundColor: '#141C2E',
    borderRadius: 20,
    padding: 13,
    borderWidth: 1,
    borderColor: '#23304A',
    overflow: 'hidden',
    position: 'relative',
  },
  catCardMuted: {
    opacity: 0.85,
  },
  catTopText: {
    zIndex: 2,
  },
  catTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  catSub: {
    color: '#9CA3AF',
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
  },
  offerPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 8,
    zIndex: 3,
  },
  offerPillSky: {
    backgroundColor: 'rgba(0, 122, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.48)',
  },
  offerPillMuted: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.35)',
  },
  offerPillText: {
    color: '#0284C7',
    fontSize: 9.5,
    fontWeight: '900',
  },
  cutoutBox: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: CARD_W * 0.72,
    height: 104,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  cutoutImg: {
    width: '100%',
    height: '100%',
  },

  emptyBox: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  emptyText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 14,
  },
  searchFoodBtn: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.7)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  searchFoodBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
});
