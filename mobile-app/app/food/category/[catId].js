import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowUpDown,
  Bike,
  ChevronDown,
  Clock,
  Info,
  Plus,
  SlidersHorizontal,
  Star,
  Tag,
  X,
} from 'lucide-react-native';
import { useApp } from '../../../src/context/AppContext';
import { isTimeWindowActive } from '../../../src/utils/timeSort';
import { getShopHeroPhoto, resolveImageSource } from '../../../src/utils/images';
import ProductCustomizeModal from '../../../src/components/ProductCustomizeModal';
import BottomCartBar from '../../../src/components/BottomCartBar';
import { haptic } from '../../../src/utils/haptics';

const SORT_MODES = ['recommended', 'rating', 'fast', 'price_low'];
const SORT_LABELS = {
  recommended: 'Sort',
  rating: 'Top Rated',
  fast: 'Fastest',
  price_low: 'Price: Low',
};

export default function CategoryProductsScreen() {
  const { catId } = useLocalSearchParams();
  const router = useRouter();
  const {
    foodCategories,
    foodItems,
    shops,
    zones,
    addToCart,
    getItemQty,
    updateCartQty,
    cart,
    language,
    showDialog,
    isDark,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All'); // 'All' | 'Restaurants' | 'Stores'
  const [sortIdx, setSortIdx] = useState(0);
  const [offersOnly, setOffersOnly] = useState(false);
  const [minRating, setMinRating] = useState(0); // 0 | 4.0 | 4.5
  const [freeDelOnly, setFreeDelOnly] = useState(false);
  const [catFilterActive, setCatFilterActive] = useState(true);
  const [customItem, setCustomItem] = useState(null);

  const category = useMemo(
    () => foodCategories.find((c) => c.id === catId) || null,
    [foodCategories, catId]
  );

  const defaultZoneFee = useMemo(() => Number(zones?.[0]?.deliveryCharge ?? 2.5), [zones]);
  const sortMode = SORT_MODES[sortIdx % SORT_MODES.length];

  const storeGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const catLower = (category?.name || '').toLowerCase();

    const groups = [];
    for (const shop of shops) {
      if (!shop || shop.isOpen === false) continue;

      if (activeTab === 'Stores' && shop.vertical === 'food') {
        // 'Stores' shows grocery/fresh/store or non-single-cuisine stores when available; keep flexible if all are food
      }
      if (freeDelOnly && !shop.freeDelivery) continue;
      if (minRating > 0 && Number(shop.rating || 0) < minRating) continue;

      const shopItems = foodItems.filter((item) => {
        if (item.shopId !== shop.id) return false;
        if (item.isAvailable === false) return false;
        if (
          item.availableStart &&
          item.availableEnd &&
          !isTimeWindowActive(item.availableStart, item.availableEnd)
        ) {
          return false;
        }
        if (catFilterActive && category) {
          const matchCat =
            item.foodCategoryId === category.id ||
            (item.category || '').toLowerCase() === catLower ||
            (item.subCategory || '').toLowerCase().includes(catLower) ||
            (item.name || '').toLowerCase().includes(catLower);
          if (!matchCat) return false;
        }
        if (offersOnly) {
          const hasDisc = Number(item.originalPrice || 0) > Number(item.price || 0);
          if (!hasDisc && !shop.hasTopOffer && !shop.offerBadge) return false;
        }
        if (q) {
          const hitItem =
            (item.name || '').toLowerCase().includes(q) ||
            (item.description || '').toLowerCase().includes(q) ||
            (shop.name || '').toLowerCase().includes(q);
          if (!hitItem) return false;
        }
        return true;
      });

      const shopNameMatch =
        !catFilterActive &&
        (!q ||
          (shop.name || '').toLowerCase().includes(q) ||
          (shop.cuisine || '').toLowerCase().includes(q));

      if (shopItems.length === 0 && !shopNameMatch) continue;

      const sortedItems = [...shopItems].sort((a, b) => {
        if (sortMode === 'price_low') return Number(a.price || 0) - Number(b.price || 0);
        if (sortMode === 'rating') return Number(b.rating || 0) - Number(a.rating || 0);
        return (b.isSignature ? 1 : 0) - (a.isSignature ? 1 : 0);
      });

      groups.push({ shop, items: sortedItems });
    }

    groups.sort((a, b) => {
      if (sortMode === 'rating') return Number(b.shop.rating || 0) - Number(a.shop.rating || 0);
      if (sortMode === 'fast') {
        const ta = parseInt(String(a.shop.time || '25'), 10) || 25;
        const tb = parseInt(String(b.shop.time || '25'), 10) || 25;
        return ta - tb;
      }
      if (sortMode === 'price_low') {
        const pa = Math.min(...(a.items.length ? a.items.map((x) => Number(x.price || 99)) : [99]));
        const pb = Math.min(...(b.items.length ? b.items.map((x) => Number(x.price || 99)) : [99]));
        return pa - pb;
      }
      return (b.shop.isBranded ? 1 : 0) - (a.shop.isBranded ? 1 : 0);
    });

    if (activeTab === 'Restaurants') {
      return groups.filter((g) => (g.shop.vertical || 'food') === 'food');
    }
    if (activeTab === 'Stores') {
      const nonFood = groups.filter((g) => g.shop.vertical && g.shop.vertical !== 'food');
      return nonFood.length > 0 ? nonFood : groups;
    }
    return groups;
  }, [
    shops,
    foodItems,
    category,
    catFilterActive,
    offersOnly,
    minRating,
    freeDelOnly,
    searchQuery,
    sortMode,
    activeTab,
  ]);

  const activeFilterCount =
    (catFilterActive && category ? 1 : 0) +
    (offersOnly ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (freeDelOnly ? 1 : 0) +
    (sortIdx > 0 ? 1 : 0);

  const resetAll = () => {
    haptic.selection();
    setSearchQuery('');
    setOffersOnly(false);
    setMinRating(0);
    setFreeDelOnly(false);
    setSortIdx(0);
    setActiveTab('All');
    setCatFilterActive(true);
  };

  const handleAddPress = (item, shop) => {
    const hasVar =
      (Array.isArray(item.variants) && item.variants.length > 0) ||
      (Array.isArray(item.variationGroups) &&
        item.variationGroups.some((g) => g.options?.length > 0));
    if (hasVar || item.addonGroups?.length > 0) {
      haptic.light();
      setCustomItem(item);
    } else {
      addToCart(item, shop);
    }
  };

  // Palette adapting seamlessly between the Wolt-style Dark screenshot and Light mode
  const bg = isDark ? '#0D0F11' : '#F8FAFC';
  const surface = isDark ? '#1A1D21' : '#FFFFFF';
  const border = isDark ? '#272B33' : '#E2E8F0';
  const txt = isDark ? '#F8FAFC' : '#0F172A';
  const muted = isDark ? '#9CA3AF' : '#64748B';

  const renderDishCard = (item, shop) => {
    const img = resolveImageSource(item.image);
    const price = Number(item.price || 0);
    const orig = Number(item.originalPrice || 0);
    const discountPct = orig > price && orig > 0 ? Math.round(((orig - price) / orig) * 100) : 0;
    const isPopular = Boolean(item.isSignature || Number(item.rating || 0) >= 4.4);
    const qty = getItemQty(item.id);
    const displayName =
      (language === 'ml' && item.translations?.ml?.name) ||
      (language === 'en' && item.translations?.en?.name) ||
      item.name;
    const hasCustom =
      (Array.isArray(item.variants) && item.variants.length > 0) ||
      (Array.isArray(item.variationGroups) &&
        item.variationGroups.some((g) => g.options?.length > 0)) ||
      item.addonGroups?.length > 0;

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.dishCard}
        activeOpacity={0.86}
        onPress={() => handleAddPress(item, shop)}
      >
        <View style={[styles.dishMediaBox, { backgroundColor: surface }]}>
          {img ? (
            <Image source={img} style={styles.dishImg} resizeMode="cover" fadeDuration={0} />
          ) : (
            <View style={styles.dishEmojiBox}>
              <Text style={{ fontSize: 34 }}>{item.emoji || '🍽️'}</Text>
            </View>
          )}

          {/* Top-left overlaid badges (Yellow Popular + Red -% OFF) */}
          <View style={styles.badgeStack}>
            {Boolean(isPopular) && (
              <View style={styles.popularBadge}>
                <Text style={styles.popularText}>Popular</Text>
              </View>
            )}
            {discountPct > 0 && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>-{discountPct}%</Text>
              </View>
            )}
          </View>

          {/* Subtle quick add / qty indicator bottom-right */}
          {!hasCustom && qty > 0 ? (
            <View style={styles.qtyOverlayPill}>
              <TouchableOpacity
                onPress={() => updateCartQty(`${item.id}::::`, -1)}
                hitSlop={6}
              >
                <Text style={styles.qtyOverlaySign}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyOverlayNum}>{qty}</Text>
              <TouchableOpacity onPress={() => handleAddPress(item, shop)} hitSlop={6}>
                <Text style={styles.qtyOverlaySign}>+</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.quickPlusCircle}>
              <Plus size={14} color="#FFFFFF" strokeWidth={2.8} />
            </View>
          )}
        </View>

        <Text style={styles.dishPrice}>€{price.toFixed(2)}</Text>
        {orig > price && (
          <Text style={[styles.dishOrigPrice, { color: muted }]}>€{orig.toFixed(2)}</Text>
        )}
        <Text style={[styles.dishTitle, { color: txt }]} numberOfLines={1}>
          {displayName}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderStoreGroup = ({ item: group }) => {
    const { shop, items } = group;
    const shopLogo = resolveImageSource(getShopHeroPhoto(shop, foodItems));
    const deliveryFee = shop.freeDelivery ? 0 : Number(shop.deliveryFee ?? defaultZoneFee);

    return (
      <View style={styles.storeBlock}>
        {/* Store Header Row */}
        <TouchableOpacity
          style={styles.storeHeadRow}
          activeOpacity={0.85}
          onPress={() => {
            haptic.light();
            router.push(`/shop/${shop.id}`);
          }}
        >
          <View style={[styles.storeLogoWrap, { backgroundColor: surface, borderColor: border }]}>
            {shopLogo ? (
              <Image source={shopLogo} style={styles.storeLogoImg} resizeMode="cover" fadeDuration={0} />
            ) : (
              <Text style={{ fontSize: 20 }}>{shop.emoji || '🏪'}</Text>
            )}
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.storeTitleRow}>
              <Text style={[styles.storeName, { color: txt }]} numberOfLines={1}>
                {shop.name}
              </Text>
              <TouchableOpacity
                style={styles.storeGreenPlus}
                onPress={() => router.push(`/shop/${shop.id}`)}
              >
                <Plus size={12} color="#0D0F11" strokeWidth={3} />
              </TouchableOpacity>
            </View>

            <View style={styles.storeMetaRow}>
              {Boolean(shop.isBranded) && (
                <Text style={[styles.metaMuted, { color: muted }]}>Sponsored • </Text>
              )}
              <Bike size={12} color="#F87171" />
              <Text style={styles.metaFee}> €{deliveryFee.toFixed(2)}</Text>
              <Text style={[styles.metaMuted, { color: muted }]}> • </Text>
              <Clock size={11} color={muted} />
              <Text style={[styles.metaMuted, { color: muted }]}> {shop.time || '15-30 min'} • </Text>
              <Star size={11} color="#F59E0B" fill="#F59E0B" />
              <Text style={[styles.metaRating, { color: txt }]}>
                {' '}
                {shop.rating || '4.6'} ({shop.reviewCount || '100+'})
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Horizontal Dish Cards Row */}
        {items.length > 0 && (
          <FlatList
            horizontal
            data={items}
            keyExtractor={(it) => it.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dishesRow}
            initialNumToRender={4}
            maxToRenderPerBatch={5}
            renderItem={({ item }) => renderDishCard(item, shop)}
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bg }]} edges={['top']}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={bg} />

      {/* Top Search Pill */}
      <View style={styles.topSearchArea}>
        <View style={[styles.searchBar, { backgroundColor: surface, borderColor: border }]}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8} style={{ padding: 2 }}>
            <ArrowLeft size={20} color={txt} />
          </TouchableOpacity>

          <TextInput
            style={[styles.searchInput, { color: txt }]}
            placeholder={`Search ${category?.name || 'food items'}...`}
            placeholderTextColor={muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />

          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={6}>
              <X size={16} color={muted} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.filterTrigger}
            onPress={() => setSortIdx((i) => (i + 1) % SORT_MODES.length)}
          >
            <SlidersHorizontal size={18} color={txt} />
            {activeFilterCount > 0 && (
              <View style={styles.filterCountBadge}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Tabs: All | Restaurants | Stores */}
        <View style={[styles.tabsRow, { borderBottomColor: border }]}>
          {['All', 'Restaurants', 'Stores'].map((tab) => {
            const active = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabBtn,
                  active && { borderBottomColor: txt, borderBottomWidth: 2 },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[styles.tabLabel, { color: active ? txt : muted }]}>{tab}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Filter Pills Row: Sort v | Offers | Rating v | Free Delivery */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <TouchableOpacity
            style={[
              styles.chipBtn,
              { backgroundColor: surface, borderColor: border },
              sortIdx > 0 && styles.chipBtnActive,
            ]}
            onPress={() => setSortIdx((i) => (i + 1) % SORT_MODES.length)}
          >
            <ArrowUpDown size={13} color={sortIdx > 0 ? '#FFFFFF' : txt} />
            <Text style={[styles.chipText, { color: sortIdx > 0 ? '#FFFFFF' : txt }]}>
              {SORT_LABELS[sortMode]}
            </Text>
            <ChevronDown size={13} color={sortIdx > 0 ? '#FFFFFF' : muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chipBtn,
              { backgroundColor: surface, borderColor: border },
              offersOnly && styles.chipBtnActive,
            ]}
            onPress={() => setOffersOnly((v) => !v)}
          >
            <Tag size={13} color={offersOnly ? '#FFFFFF' : txt} />
            <Text style={[styles.chipText, { color: offersOnly ? '#FFFFFF' : txt }]}>Offers</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chipBtn,
              { backgroundColor: surface, borderColor: border },
              minRating > 0 && styles.chipBtnActive,
            ]}
            onPress={() => setMinRating((r) => (r === 0 ? 4.0 : r === 4.0 ? 4.5 : 0))}
          >
            <Star size={13} color={minRating > 0 ? '#FFFFFF' : txt} />
            <Text style={[styles.chipText, { color: minRating > 0 ? '#FFFFFF' : txt }]}>
              {minRating > 0 ? `Rating ${minRating}+` : 'Rating'}
            </Text>
            <ChevronDown size={13} color={minRating > 0 ? '#FFFFFF' : muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.chipBtn,
              { backgroundColor: surface, borderColor: border },
              freeDelOnly && styles.chipBtnActive,
            ]}
            onPress={() => setFreeDelOnly((v) => !v)}
          >
            <Bike size={14} color={freeDelOnly ? '#FFFFFF' : txt} />
            <Text style={[styles.chipText, { color: freeDelOnly ? '#FFFFFF' : txt }]}>
              Free Delivery
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Active Removable Category Chip (e.g. 🍕 Pizza ×) */}
        {catFilterActive && category && (
          <View style={styles.selectedCatRow}>
            <TouchableOpacity
              style={[styles.selectedCatChip, { backgroundColor: surface, borderColor: border }]}
              onPress={() => setCatFilterActive(false)}
            >
              <Text style={styles.selectedCatEmoji}>{category.icon || '🍽️'}</Text>
              <Text style={[styles.selectedCatText, { color: txt }]}>{category.name}</Text>
              <X size={13} color={muted} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Main Virtualized Store + Dish List */}
      <FlatList
        data={storeGroups}
        keyExtractor={(g) => g.shop.id}
        renderItem={renderStoreGroup}
        initialNumToRender={5}
        maxToRenderPerBatch={6}
        windowSize={5}
        contentContainerStyle={{ paddingBottom: cart.length > 0 ? 110 : 34 }}
        ListHeaderComponent={
          <View style={styles.resultsBar}>
            <View>
              <Text style={[styles.resultsTitle, { color: txt }]}>
                {storeGroups.length} {storeGroups.length === 1 ? 'result' : 'results'}
              </Text>
              <TouchableOpacity
                style={styles.howRow}
                onPress={() =>
                  showDialog({
                    title: 'Search & Ranking',
                    message:
                      'Open stores matching your category and filters are ranked by popularity, active offers, and delivery speed.',
                    tone: 'info',
                    confirmText: 'Got It',
                  })
                }
              >
                <Text style={[styles.howText, { color: muted }]}>How does the search work?</Text>
                <Info size={12} color={muted} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={resetAll}>
              <Text style={styles.resetLink}>Reset</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyTitle, { color: txt }]}>No matching restaurants or dishes</Text>
            <Text style={[styles.emptySub, { color: muted }]}>
              Try clearing active filters or searching another dish.
            </Text>
            <TouchableOpacity style={styles.resetBtn} onPress={resetAll}>
              <Text style={styles.resetBtnText}>Reset All Filters</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <BottomCartBar bottomOffset={14} />

      <ProductCustomizeModal
        visible={!!customItem}
        item={customItem}
        language={language}
        onClose={() => setCustomItem(null)}
        onConfirm={(customization) => {
          const shop = shops.find((s) => s.id === customItem?.shopId);
          addToCart(customItem, shop, customization);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topSearchArea: { paddingTop: 6 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 14,
    paddingHorizontal: 12,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14.5, fontWeight: '600', paddingVertical: 6 },
  filterTrigger: { position: 'relative', padding: 4 },
  filterCountBadge: {
    position: 'absolute',
    top: -3,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterCountText: { color: '#0D0F11', fontSize: 10, fontWeight: '900' },

  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    marginTop: 10,
    borderBottomWidth: 1,
    gap: 22,
  },
  tabBtn: { paddingVertical: 10 },
  tabLabel: { fontSize: 13.5, fontWeight: '800' },

  chipsRow: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4, gap: 8 },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chipBtnActive: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  chipText: { fontSize: 12.5, fontWeight: '700' },

  selectedCatRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
  },
  selectedCatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  selectedCatEmoji: { fontSize: 14 },
  selectedCatText: { fontSize: 12.5, fontWeight: '700' },

  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
  },
  resultsTitle: { fontSize: 17, fontWeight: '900' },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  howText: { fontSize: 11.5, fontWeight: '600' },
  resetLink: { color: '#22C55E', fontSize: 13.5, fontWeight: '800' },

  storeBlock: { marginBottom: 22 },
  storeHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  storeLogoWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeLogoImg: { width: '100%', height: '100%' },
  storeTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  storeName: { fontSize: 14.5, fontWeight: '800', flexShrink: 1 },
  storeGreenPlus: {
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3, flexWrap: 'wrap' },
  metaMuted: { fontSize: 11.5, fontWeight: '600' },
  metaFee: { fontSize: 11.5, fontWeight: '800', color: '#F87171' },
  metaRating: { fontSize: 11.5, fontWeight: '800' },

  dishesRow: { paddingLeft: 16, paddingRight: 8, gap: 10 },
  dishCard: { width: 144 },
  dishMediaBox: {
    width: 144,
    height: 116,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 6,
    position: 'relative',
  },
  dishImg: { width: '100%', height: '100%' },
  dishEmojiBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badgeStack: { position: 'absolute', top: 7, left: 7, gap: 4, alignItems: 'flex-start' },
  popularBadge: {
    backgroundColor: '#FACC15',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  popularText: { color: '#111827', fontSize: 9.5, fontWeight: '900' },
  discountBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  discountText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '900' },

  quickPlusCircle: {
    position: 'absolute',
    bottom: 7,
    right: 7,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyOverlayPill: {
    position: 'absolute',
    bottom: 7,
    right: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  qtyOverlaySign: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  qtyOverlayNum: { color: '#FFFFFF', fontWeight: '900', fontSize: 11.5 },

  dishPrice: { fontSize: 13.5, fontWeight: '900', color: '#F87171' },
  dishOrigPrice: { fontSize: 11, textDecorationLine: 'line-through', marginTop: 1 },
  dishTitle: { fontSize: 12.5, fontWeight: '700', marginTop: 2 },

  emptyWrap: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', marginBottom: 16 },
  resetBtn: {
    backgroundColor: 'rgba(34, 197, 94, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(134, 239, 172, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  resetBtnText: { color: '#052E16', fontWeight: '900', fontSize: 13.5 },
});
