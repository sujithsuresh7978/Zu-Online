import React, { useEffect, useState } from 'react';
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
import { ChevronDown, Gamepad2, MapPin, Search, X } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { resolveImageSource } from '../../src/utils/images';
import BottomCartBar from '../../src/components/BottomCartBar';
import BottomOrderTracker from '../../src/components/BottomOrderTracker';

export default function HomeScreen() {
  const router = useRouter();
  const {
    location,
    setEditingLocation,
    categories,
    banners,
    appFeatures,
    cart,
    loading,
    refreshAll,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);

  const homeBanners = banners.filter((b) => b.placement === 'all' || b.placement === 'home');

  useEffect(() => {
    if (homeBanners.length <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % homeBanners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [homeBanners.length]);

  const currentBanner = homeBanners[bannerIndex % Math.max(1, homeBanners.length)] || {
    tag: 'FREE DELIVERY',
    title: 'Wake Up to Tasty Savings!!',
    subtitle: 'Enjoy 30% OFF (Up to €5) on Food orders',
    imageUrl: '/images/cat-food-cutout.jpg',
  };

  const visibleCategories = categories.filter((cat) => {
    if (cat.isVisible === false) return false;
    if (cat.id === 'super-zu' && appFeatures?.superZuEnabled === false) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      cat.name.toLowerCase().includes(q) ||
      (cat.description || '').toLowerCase().includes(q)
    );
  });

  const navigateCategory = (cat) => {
    if (!cat.isActive) return;
    if (cat.id === 'food' || cat.route === '/food') router.push('/(tabs)/food');
    else if (cat.id === 'zu-fresh' || cat.route === '/zu-fresh') router.push('/(tabs)/zufresh');
    else if (cat.id === 'super-zu' || cat.route === '/super-zu') router.push('/(tabs)/super-zu');
  };

  const bannerImg = resolveImageSource(
    currentBanner.imageUrl || '/images/cat-food-cutout.jpg',
    resolveImageSource('/images/cat-food-cutout.jpg')
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 150 : 90 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshAll} tintColor="#fff" />}
      >
        {/* Unified Sky-Blue Hero matching HomePage.jsx */}
        <View style={styles.hero}>
          <View style={styles.topBar}>
            <TouchableOpacity style={styles.locBtn} onPress={() => setEditingLocation(true)}>
              <MapPin size={20} color="#fff" />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.locTitle}>Home</Text>
                  <ChevronDown size={15} color="#fff" />
                </View>
                <Text style={styles.locSub} numberOfLines={1}>
                  {location.label || 'Tap to set delivery location'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.gamesPill} onPress={() => router.push('/games')}>
              <Gamepad2 size={15} color="#fff" />
              <Text style={styles.gamesPillText}>Spin & Win</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchWrap}>
            <Search size={17} color="rgba(255,255,255,0.85)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search food, zu fresh, Super Zu, pharmacy..."
              placeholderTextColor="rgba(255,255,255,0.78)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          {appFeatures?.heroBannerEnabled !== false && (
            <>
              <View style={styles.bannerGrid}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.bannerTitle}>{currentBanner.title}</Text>
                  <Text style={styles.bannerSubtitle}>{currentBanner.subtitle}</Text>
                  <View style={styles.bannerPill}>
                    <Text style={styles.bannerPillText}>{currentBanner.tag || 'FREE DELIVERY'}</Text>
                  </View>
                </View>
                {bannerImg && <Image source={bannerImg} style={styles.bannerImg} resizeMode="cover" />}
              </View>

              {homeBanners.length > 1 && (
                <View style={styles.dotsRow}>
                  {homeBanners.map((b, idx) => (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => setBannerIndex(idx)}
                      style={[
                        styles.dot,
                        idx === bannerIndex % homeBanners.length && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </View>

        {/* 2x2 Service Categories Grid matching HomePage.jsx */}
        <View style={styles.gridWrap}>
          <View style={styles.catGrid}>
            {visibleCategories.map((cat) => {
              const isBot = cat.id === 'super-zu';
              const catImg = resolveImageSource(cat.image);
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={cat.isActive ? 0.85 : 1}
                  style={[
                    styles.catCard,
                    !cat.isActive && styles.catLocked,
                    isBot && styles.catBotAccent,
                  ]}
                  onPress={() => navigateCategory(cat)}
                >
                  <View style={styles.catTop}>
                    <Text style={styles.catTitle}>{cat.name.toUpperCase()}</Text>
                    <Text style={styles.catDesc} numberOfLines={2}>
                      {(cat.description || '').toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.catPill,
                        cat.isActive ? (isBot ? styles.pillBot : styles.pillOpen) : styles.pillSoon,
                      ]}
                    >
                      <Text
                        style={[
                          styles.catPillText,
                          cat.isActive ? (isBot ? styles.pillBotText : styles.pillOpenText) : styles.pillSoonText,
                        ]}
                      >
                        {cat.badge || (cat.isActive ? 'OPEN NOW' : 'COMING SOON')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.catImgWrap}>
                    {catImg ? (
                      <Image source={catImg} style={styles.catImg} resizeMode="cover" />
                    ) : (
                      <Text style={{ fontSize: 40 }}>{cat.icon || '🛍️'}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <BottomOrderTracker bottomOffset={10} />
      <BottomCartBar bottomOffset={10} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0284c7' },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  hero: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  locBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, paddingRight: 10 },
  locTitle: { color: '#fff', fontWeight: '900', fontSize: 16 },
  locSub: { color: '#e0f2fe', fontSize: 12, fontWeight: '600' },
  gamesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  gamesPillText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    marginBottom: 16,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14, paddingVertical: 8, fontWeight: '600' },
  bannerGrid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bannerTitle: { color: '#fff', fontSize: 21, fontWeight: '900', lineHeight: 26 },
  bannerSubtitle: { color: '#e0f2fe', fontSize: 12, marginTop: 5, lineHeight: 17 },
  bannerPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 10,
  },
  bannerPillText: { color: '#0284c7', fontWeight: '900', fontSize: 10 },
  bannerImg: {
    width: 102,
    height: 102,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.35)' },
  dotActive: { width: 20, backgroundColor: '#fff' },
  gridWrap: { padding: 16 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  catCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 14,
    minHeight: 190,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0284c7',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  catLocked: { opacity: 0.68 },
  catBotAccent: { borderColor: '#7dd3fc', backgroundColor: '#f0f9ff' },
  catTop: {},
  catTitle: { fontSize: 14, fontWeight: '900', color: '#0f172a', letterSpacing: -0.2 },
  catDesc: { fontSize: 10, fontWeight: '700', color: '#64748b', marginTop: 3 },
  catPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, marginTop: 7 },
  pillOpen: { backgroundColor: '#dcfce7' },
  pillOpenText: { color: '#15803d' },
  pillBot: { backgroundColor: '#0284c7' },
  pillBotText: { color: '#fff' },
  pillSoon: { backgroundColor: '#f1f5f9' },
  pillSoonText: { color: '#64748b' },
  catPillText: { fontSize: 9, fontWeight: '900' },
  catImgWrap: { alignItems: 'flex-end', marginTop: 8 },
  catImg: { width: 82, height: 82, borderRadius: 16 },
});
