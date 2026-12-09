import React, { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Search, Sparkles, Star, X } from 'lucide-react-native';
import { useApp } from '../../../src/context/AppContext';
import { isTimeWindowActive } from '../../../src/utils/timeSort';
import { resolveImageSource } from '../../../src/utils/images';
import ProductCustomizeModal from '../../../src/components/ProductCustomizeModal';
import ShopCard from '../../../src/components/ShopCard';
import BottomCartBar from '../../../src/components/BottomCartBar';

export default function CategoryProductsScreen() {
  const { catId } = useLocalSearchParams();
  const router = useRouter();
  const { foodCategories, foodItems, shops, addToCart, getItemQty, updateCartQty, cart, language } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubCat, setSelectedSubCat] = useState('ALL');
  const [customItem, setCustomItem] = useState(null);

  const category = foodCategories.find((c) => c.id === catId) || null;
  const openShopIds = useMemo(() => new Set(shops.filter((s) => s.isOpen).map((s) => s.id)), [shops]);

  const matchedItems = useMemo(() => {
    if (!category) return [];
    const catLower = category.name.toLowerCase();
    const q = searchQuery.trim().toLowerCase();

    return foodItems
      .filter((item) => {
        if (!openShopIds.has(item.shopId)) return false;
        if (item.isAvailable === false) return false;
        if (item.availableStart && item.availableEnd && !isTimeWindowActive(item.availableStart, item.availableEnd)) {
          return false;
        }
        const matchesCat =
          item.foodCategoryId === category.id ||
          (item.category || '').toLowerCase() === catLower ||
          (item.subCategory || '').toLowerCase().includes(catLower) ||
          item.name.toLowerCase().includes(catLower);
        if (!matchesCat) return false;

        if (selectedSubCat !== 'ALL' && (item.subCategory || '').toLowerCase() !== selectedSubCat.toLowerCase()) {
          return false;
        }
        if (q) {
          return (
            item.name.toLowerCase().includes(q) ||
            (item.description || '').toLowerCase().includes(q) ||
            (item.restaurant || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.isSignature ? 1 : 0) - (a.isSignature ? 1 : 0));
  }, [category, foodItems, openShopIds, selectedSubCat, searchQuery]);

  const subCategories = useMemo(() => {
    const set = new Set();
    matchedItems.forEach((it) => {
      if (it.subCategory) set.add(it.subCategory);
    });
    return ['ALL', ...Array.from(set)];
  }, [matchedItems]);

  const matchedShops = useMemo(() => {
    const ids = new Set(matchedItems.map((i) => i.shopId));
    return shops.filter((s) => ids.has(s.id));
  }, [matchedItems, shops]);

  const handleAddPress = (item) => {
    const shop = shops.find((s) => s.id === item.shopId);
    if (item.variants?.length > 0 || item.addonGroups?.length > 0) {
      setCustomItem(item);
    } else {
      addToCart(item, shop);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{category?.name || 'Category'}</Text>
          <Text style={styles.headerSub}>{matchedItems.length} dishes available</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: 16, paddingBottom: cart.length > 0 ? 110 : 30 }}
      >
        <View style={styles.searchWrap}>
          <Search size={16} color="#64748b" />
          <TextInput
            style={styles.searchInput}
            placeholder={`Search in ${category?.name || 'dishes'}...`}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>

        {subCategories.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {subCategories.map((sc) => (
              <TouchableOpacity
                key={sc}
                style={[styles.subChip, selectedSubCat === sc && styles.subChipActive]}
                onPress={() => setSelectedSubCat(sc)}
              >
                <Text style={[styles.subChipText, selectedSubCat === sc && { color: '#fff' }]}>{sc}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {matchedItems.map((item) => {
          const img = resolveImageSource(item.image);
          const hasCustom = item.variants?.length > 0 || item.addonGroups?.length > 0;
          const qty = getItemQty(item.id);
          const displayName =
            (language === 'ml' && item.translations?.ml?.name) ||
            (language === 'en' && item.translations?.en?.name) ||
            item.name;
          const isVegType = item.itemType === 'Veg' || item.itemType === 'Vegan' || item.itemType === 'Halal';

          return (
            <View key={item.id} style={styles.itemCard}>
              {img ? (
                <Image source={img} style={styles.itemImg} />
              ) : (
                <View style={styles.emojiBox}>
                  <Text style={{ fontSize: 28 }}>{item.emoji || '🍽️'}</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', gap: 5, flexWrap: 'wrap', marginBottom: 3 }}>
                  {!!item.itemType && (
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '800',
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 999,
                        backgroundColor: isVegType ? '#ecfdf5' : '#fef2f2',
                        color: isVegType ? '#059669' : '#dc2626',
                      }}
                    >
                      {item.itemType}
                    </Text>
                  )}
                  {item.isSignature && (
                    <View style={styles.sigBadge}>
                      <Sparkles size={10} color="#b45309" />
                      <Text style={styles.sigText}>Signature</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.itemName}>{displayName}</Text>
                <TouchableOpacity onPress={() => router.push(`/shop/${item.shopId}`)}>
                  <Text style={styles.itemShop}>
                    {item.restaurant} • <Star size={11} color="#f59e0b" fill="#f59e0b" /> {item.rating}
                  </Text>
                </TouchableOpacity>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>€{Number(item.price).toFixed(2)}</Text>
                  {!!item.originalPrice && (
                    <Text style={styles.origPrice}>€{Number(item.originalPrice).toFixed(2)}</Text>
                  )}
                </View>
              </View>

              {!hasCustom && qty > 0 ? (
                <View style={styles.qtyControl}>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => updateCartQty(`${item.id}::::`, -1)}
                  >
                    <Text style={styles.qtyBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyVal}>{qty}</Text>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => handleAddPress(item)}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.addBtn} onPress={() => handleAddPress(item)}>
                  <Text style={styles.addBtnText}>{hasCustom ? 'CUSTOMIZE' : '+ ADD'}</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}

        {matchedShops.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <Text style={styles.secTitle}>Restaurants Serving {category?.name}</Text>
            {matchedShops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} foodItems={foodItems} />
            ))}
          </View>
        )}
      </ScrollView>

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
  safe: { flex: 1, backgroundColor: '#0284c7' },
  header: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: '#fff', fontSize: 19, fontWeight: '900' },
  headerSub: { color: '#e0f2fe', fontSize: 12 },
  scroll: { flex: 1, backgroundColor: '#f8fafc' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
  subChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    marginRight: 8,
  },
  subChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  subChipText: { fontWeight: '700', fontSize: 12, color: '#334155' },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  itemImg: { width: 72, height: 72, borderRadius: 12 },
  emojiBox: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#f0f9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sigBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#fef3c7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 3,
  },
  sigText: { color: '#b45309', fontSize: 10, fontWeight: '800' },
  itemName: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  itemShop: { fontSize: 12, color: '#0284c7', fontWeight: '700', marginTop: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  price: { fontSize: 15, fontWeight: '900', color: '#0f172a' },
  origPrice: { fontSize: 12, color: '#94a3b8', textDecorationLine: 'line-through' },
  addBtn: { backgroundColor: '#0284c7', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 26, height: 26, borderRadius: 7, backgroundColor: '#e0f2fe', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { color: '#0284c7', fontWeight: '900', fontSize: 15 },
  qtyVal: { fontWeight: '800', fontSize: 13 },
  secTitle: { fontSize: 17, fontWeight: '900', color: '#0f172a', marginBottom: 12 },
});
