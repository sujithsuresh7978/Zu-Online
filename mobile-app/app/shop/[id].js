import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  Share,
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
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  MapPin,
  Search,
  Share2,
  Star,
  Tag,
  X,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { isTimeWindowActive } from '../../src/utils/timeSort';
import { resolveImageSource } from '../../src/utils/images';
import ProductCustomizeModal from '../../src/components/ProductCustomizeModal';
import BottomCartBar from '../../src/components/BottomCartBar';
import { haptic } from '../../src/utils/haptics';

function parseArrayField(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function getItemVariants(item) {
  const direct = parseArrayField(item?.variants);
  if (direct.length > 0) return direct;
  const groups = parseArrayField(item?.variationGroups);
  if (groups.length > 0) {
    const firstSingle = groups.find(
      (g) => !g.multiSelect && Array.isArray(g.options) && g.options.length > 0
    );
    if (firstSingle) return firstSingle.options;
  }
  return [];
}

function isVegItem(item) {
  const t = String(item?.itemType || item?.dietaryNote || '').toLowerCase();
  return t === 'veg' || t === 'vegan';
}

function VegNonVegIcon({ veg }) {
  const color = veg ? '#16A34A' : '#DC2626';
  return (
    <View style={[styles.dietSquare, { borderColor: color }]}>
      {veg ? (
        <View style={[styles.dietCircle, { backgroundColor: color }]} />
      ) : (
        <View style={[styles.dietTriangle, { borderBottomColor: color }]} />
      )}
    </View>
  );
}

export default function ShopDetailPage() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const {
    shops,
    foodItems,
    coupons,
    cart,
    favShopIds,
    toggleFavShop,
    addToCart,
    updateCartQty,
    getItemQty,
  } = useApp();

  const scrollRef = useRef(null);
  const sectionOffsets = useRef({});

  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState('all'); // 'all' | 'veg' | 'nonveg'
  const [ratingFilter, setRatingFilter] = useState(false);
  const [offersExpanded, setOffersExpanded] = useState(true);
  const [expandedDescs, setExpandedDescs] = useState({});
  const [favDishes, setFavDishes] = useState({});
  const [customizeItem, setCustomizeItem] = useState(null);
  const [menuPopupOpen, setMenuPopupOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [offerIdx, setOfferIdx] = useState(0);

  const shop = useMemo(() => shops.find((s) => s.id === id), [shops, id]);

  const shopMenu = useMemo(() => {
    if (!shop) return [];
    return foodItems.filter((item) => {
      if (item.shopId !== shop.id || item.isAvailable === false) return false;
      if (item.availableStart && item.availableEnd) {
        return isTimeWindowActive(item.availableStart, item.availableEnd);
      }
      return true;
    });
  }, [foodItems, shop]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shopMenu.filter((item) => {
      if (dietFilter === 'veg' && !isVegItem(item)) return false;
      if (dietFilter === 'nonveg' && isVegItem(item)) return false;
      if (ratingFilter && Number(item.rating || 0) < 4.0) return false;
      if (q) {
        return (
          (item.name || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [shopMenu, searchQuery, dietFilter, ratingFilter]);

  const recommendedItems = useMemo(
    () => filteredItems.filter((item) => Boolean(item.isRecommended)),
    [filteredItems]
  );

  const specialOfferItems = useMemo(
    () =>
      filteredItems.filter(
        (item) =>
          Boolean(item.isSpecialOffer) ||
          Boolean(item.isTopOffer) ||
          (item.originalPrice && Number(item.originalPrice) > Number(item.price))
      ),
    [filteredItems]
  );

  const menuSections = useMemo(() => {
    const map = new Map();
    filteredItems.forEach((item) => {
      const cat = (item.category || 'Menu').trim();
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    });
    return Array.from(map.entries()).map(([label, items]) => ({
      id: `sec-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      label,
      items,
    }));
  }, [filteredItems]);

  const promoOffers = useMemo(() => {
    const list = [];
    if (shop?.offerBadge) {
      list.push({
        title: shop.offerBadge.toUpperCase(),
        sub: shop.specialMention || `Valid on orders from ${shop.name}`,
      });
    }
    (coupons || []).slice(0, 2).forEach((c) => {
      list.push({
        title:
          c.type === 'percent'
            ? `${c.value}% OFF | UPTO €${c.maxDiscount || 5}`
            : c.type === 'flat'
            ? `FLAT €${Number(c.value).toFixed(2)} OFF`
            : 'FREE DELIVERY',
        sub: `Use code ${c.code} • Min order €${Number(c.minOrder || 0).toFixed(0)}`,
      });
    });
    return list;
  }, [shop, coupons]);

  if (!shop) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>Shop not found</Text>
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={{ color: '#0284c7', fontWeight: '800' }}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isFav = favShopIds.includes(shop.id);
  const currentOffer = promoOffers[offerIdx % Math.max(1, promoOffers.length)];

  const handleAddPress = (item) => {
    const variants = getItemVariants(item);
    const addons = parseArrayField(item.addonGroups);
    const hasCustomization = variants.length > 0 || addons.length > 0;
    const normalized = { ...item, variants, addonGroups: addons };

    if (hasCustomization) {
      setCustomizeItem(normalized);
    } else {
      addToCart(normalized, shop);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${shop.name} on zu online! ${shop.cuisine || ''}`,
      });
    } catch {
      // ignore cancel
    }
  };

  const scrollToSection = (secId) => {
    setMenuPopupOpen(false);
    const y = sectionOffsets.current[secId];
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    }
  };

  const hasCart = cart.length > 0;
  const floatingBottom = hasCart ? 86 : 22;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#FFFFFF" />

      {/* Top Navigation Row */}
      <View style={styles.topActionsBar}>
        <TouchableOpacity style={styles.circleAction} onPress={() => router.back()}>
          <ArrowLeft size={20} color="#111827" />
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={styles.circleAction} onPress={() => toggleFavShop(shop.id)}>
            <Heart
              size={19}
              color={isFav ? '#EF4444' : '#111827'}
              fill={isFav ? '#EF4444' : 'transparent'}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleAction} onPress={handleShare}>
            <Share2 size={18} color="#111827" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: hasCart ? 155 : 100 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          setShowBackToTop(e.nativeEvent.contentOffset.y > 220);
        }}
      >
        {/* Shop Info Header matching Screenshot 1 */}
        <View style={styles.shopHeadCard}>
          <View style={styles.shopTitleRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.shopName}>{shop.name}</Text>
              <View style={styles.shopMetaRow}>
                <MapPin size={13} color="#9CA3AF" />
                <Text style={styles.shopMetaText}>
                  {' '}
                  {shop.distanceKm || '1.5'} km · {shop.zone || 'Malta'}
                </Text>
              </View>
              <View style={styles.shopMetaRow}>
                <Clock size={13} color="#9CA3AF" />
                <Text style={styles.shopMetaText}> {shop.time || '15-25 min'}</Text>
              </View>
            </View>

            <View style={styles.ratingColumn}>
              <View style={styles.greenRatingPill}>
                <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
                <Text style={styles.greenRatingText}>{shop.rating || '4.5'}</Text>
              </View>
              <Text style={styles.ratingCount}>{shop.reviewCount || '100+'} ratings</Text>
            </View>
          </View>

          {!shop.isOpen && (
            <View style={styles.closedBanner}>
              <Text style={styles.closedBannerText}>
                This store is currently closed and not accepting orders right now.
              </Text>
            </View>
          )}

          {/* Free delivery pill */}
          <View style={styles.deliveryInfoBox}>
            <Tag size={14} color="#0284c7" />
            <Text style={styles.deliveryInfoText}>
              {shop.freeDelivery
                ? 'Free delivery with zu online on orders from this store'
                : `Fast delivery available in ${shop.zone || 'your area'}`}
            </Text>
          </View>

          {/* Offer Carousel Card */}
          {currentOffer && (
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.offerCard}
              onPress={() => setOfferIdx((i) => i + 1)}
            >
              <View style={styles.offerBadgeIcon}>
                <Text style={styles.offerBadgePercent}>%</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.offerTitle}>{currentOffer.title}</Text>
                <Text style={styles.offerSub} numberOfLines={1}>
                  {currentOffer.sub}
                </Text>
              </View>
              {promoOffers.length > 1 && (
                <Text style={styles.offerCounter}>
                  {(offerIdx % promoOffers.length) + 1}/{promoOffers.length}
                </Text>
              )}
            </TouchableOpacity>
          )}

          {/* Search for dishes */}
          <View style={styles.searchBox}>
            <Search size={17} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for dishes"
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Pills: Veg | Non-Veg | Ratings 4.0+ */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterChip, dietFilter === 'veg' && styles.filterChipActive]}
              onPress={() => setDietFilter(dietFilter === 'veg' ? 'all' : 'veg')}
            >
              <VegNonVegIcon veg />
              <Text style={[styles.filterChipText, dietFilter === 'veg' && styles.filterChipTextActive]}>
                Veg
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterChip, dietFilter === 'nonveg' && styles.filterChipActive]}
              onPress={() => setDietFilter(dietFilter === 'nonveg' ? 'all' : 'nonveg')}
            >
              <VegNonVegIcon veg={false} />
              <Text
                style={[styles.filterChipText, dietFilter === 'nonveg' && styles.filterChipTextActive]}
              >
                Non-Veg
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterChip, ratingFilter && styles.filterChipActive]}
              onPress={() => setRatingFilter((r) => !r)}
            >
              <Star
                size={13}
                color={ratingFilter ? '#16A34A' : '#9CA3AF'}
                fill={ratingFilter ? '#16A34A' : '#9CA34A'}
              />
              <Text style={[styles.filterChipText, ratingFilter && styles.filterChipTextActive]}>
                Ratings 4.0+
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* —o— MENU —o— Divider */}
        <View style={styles.menuDividerRow}>
          <View style={styles.dividerLine} />
          <View style={styles.dividerDot} />
          <Text style={styles.menuDividerText}>MENU</Text>
          <View style={styles.dividerDot} />
          <View style={styles.dividerLine} />
        </View>

        {/* 1. Recommended for you (Hidden automatically if empty) */}
        {recommendedItems.length > 0 && (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>Recommended for you</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12 }}
            >
              {recommendedItems.map((item) => {
                const img = resolveImageSource(item.image);
                const variants = getItemVariants(item);
                const hasCustom = variants.length > 0 || parseArrayField(item.addonGroups).length > 0;
                const qty = getItemQty(item.id);
                const displayPrice =
                  variants.length > 0
                    ? Math.min(...variants.map((v) => Number(v.price || 0)))
                    : Number(item.price || 0);

                return (
                  <View key={`rec-${item.id}`} style={styles.recCard}>
                    {img ? (
                      <Image source={img} style={styles.recImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.recEmojiFallback}>
                        <Text style={{ fontSize: 44 }}>{item.emoji || '🍽️'}</Text>
                      </View>
                    )}
                    <View style={styles.recGradient} />

                    <View style={styles.recContent}>
                      <VegNonVegIcon veg={isVegItem(item)} />
                      <Text style={styles.recName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <View style={styles.recBottomRow}>
                        <Text style={styles.recPrice}>
                          {variants.length > 0 ? `From €${displayPrice.toFixed(0)}` : `€${displayPrice.toFixed(2)}`}
                        </Text>
                        {!hasCustom && qty > 0 ? (
                          <View style={styles.recStepper}>
                            <TouchableOpacity
                              onPress={() => updateCartQty(`${item.id}::::`, -1)}
                              style={styles.recStepBtn}
                            >
                              <Text style={styles.recStepText}>-</Text>
                            </TouchableOpacity>
                            <Text style={styles.recStepVal}>{qty}</Text>
                            <TouchableOpacity
                              onPress={() => handleAddPress(item)}
                              style={styles.recStepBtn}
                            >
                              <Text style={styles.recStepText}>+</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.recAddBtn}
                            onPress={() => handleAddPress(item)}
                          >
                            <Text style={styles.recAddText}>
                              {qty > 0 ? `ADD (${qty})` : 'ADD'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 2. Special Offers (Hidden automatically if empty) */}
        {specialOfferItems.length > 0 && (
          <View style={styles.sectionBlock}>
            <TouchableOpacity
              style={styles.offersHeader}
              onPress={() => {
                haptic.selection();
                setOffersExpanded((e) => !e);
              }}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Tag size={15} color="#007AFF" />
                <Text style={styles.offersHeading}>Special Offers</Text>
              </View>
              {offersExpanded ? (
                <ChevronUp size={18} color="#4B5563" />
              ) : (
                <ChevronDown size={18} color="#4B5563" />
              )}
            </TouchableOpacity>

            {offersExpanded && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, marginTop: 10 }}
              >
                {specialOfferItems.map((item) => {
                  const variants = getItemVariants(item);
                  const addons = parseArrayField(item.addonGroups);
                  const hasCustom = variants.length > 0 || addons.length > 0;
                  const qty = getItemQty(item.id);
                  const img = resolveImageSource(item.image);
                  const orig = Number(item.originalPrice || 0);
                  const curr = Number(item.price || 0);
                  const saved = orig > curr ? orig - curr : 0;
                  const offerTag =
                    (item.offerType === 'percentage' || item.offerType === 'percent') &&
                    Number(item.offerValue) > 0
                      ? `${item.offerValue}% OFF`
                      : saved > 0
                      ? `€${saved.toFixed(0)} OFF`
                      : 'OFFER';
                  const isDishFav = Boolean(favDishes[item.id]);

                  return (
                    <View key={`off-${item.id}`} style={styles.offerDishCard}>
                      <View style={styles.offerDishMedia}>
                        {img ? (
                          <Image source={img} style={styles.offerDishImg} resizeMode="cover" />
                        ) : (
                          <View style={styles.offerDishFallback}>
                            <Text style={{ fontSize: 38 }}>{item.emoji || '🏷️'}</Text>
                          </View>
                        )}
                        <View style={styles.offPill}>
                          <Text style={styles.offPillText}>{offerTag}</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.dishHeartBtn}
                          onPress={() => {
                            haptic.light();
                            setFavDishes((p) => ({ ...p, [item.id]: !p[item.id] }));
                          }}
                        >
                          <Heart
                            size={14}
                            color={isDishFav ? '#EF4444' : '#FFFFFF'}
                            fill={isDishFav ? '#EF4444' : 'rgba(0,0,0,0.35)'}
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={{ padding: 10 }}>
                        <Text style={styles.offerDishName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <View style={styles.offerDishFooter}>
                          <View>
                            <Text style={styles.offerDishPrice}>€{curr.toFixed(2)}</Text>
                            {orig > curr && (
                              <Text style={styles.offerDishOrig}>€{orig.toFixed(2)}</Text>
                            )}
                          </View>
                          {!hasCustom && qty > 0 ? (
                            <View style={styles.recStepper}>
                              <TouchableOpacity
                                onPress={() => updateCartQty(`${item.id}::::`, -1)}
                                style={styles.recStepBtn}
                              >
                                <Text style={styles.recStepText}>-</Text>
                              </TouchableOpacity>
                              <Text style={styles.recStepVal}>{qty}</Text>
                              <TouchableOpacity
                                onPress={() => handleAddPress(item)}
                                style={styles.recStepBtn}
                              >
                                <Text style={styles.recStepText}>+</Text>
                              </TouchableOpacity>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.miniAddBtn}
                              onPress={() => handleAddPress(item)}
                            >
                              <Text style={styles.miniAddText}>
                                {qty > 0 ? `ADD (${qty})` : 'ADD'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        )}

        {/* 3. Categorized Menu Sections (Screenshots 2 & 3) */}
        {menuSections.length === 0 ? (
          <View style={styles.emptyMenuBox}>
            <Text style={styles.emptyMenuText}>No dishes match your filter or search.</Text>
          </View>
        ) : (
          menuSections.map((sec) => (
            <View
              key={sec.id}
              onLayout={(e) => {
                sectionOffsets.current[sec.id] = e.nativeEvent.layout.y;
              }}
              style={styles.menuSection}
            >
              <Text style={styles.menuCatTitle}>
                {sec.label} ({sec.items.length})
              </Text>

              {sec.items.map((item) => {
                const variants = getItemVariants(item);
                const addons = parseArrayField(item.addonGroups);
                const hasCustom = variants.length > 0 || addons.length > 0;
                const qty = getItemQty(item.id);
                const img = resolveImageSource(item.image);
                const isExpanded = Boolean(expandedDescs[item.id]);
                const isDishFav = Boolean(favDishes[item.id]);
                const minPrice =
                  variants.length > 0
                    ? Math.min(...variants.map((v) => Number(v.price || 0)))
                    : Number(item.price || 0);

                return (
                  <View key={item.id} style={styles.dishRow}>
                    <View style={styles.dishLeft}>
                      <VegNonVegIcon veg={isVegItem(item)} />
                      <Text style={styles.dishName}>{item.name}</Text>

                      {!!item.description && (
                        <>
                          <Text
                            style={styles.dishDesc}
                            numberOfLines={isExpanded ? undefined : 2}
                          >
                            {item.description}
                          </Text>
                          {item.description.length > 65 && (
                            <TouchableOpacity
                              onPress={() =>
                                setExpandedDescs((p) => ({ ...p, [item.id]: !p[item.id] }))
                              }
                            >
                              <Text style={styles.readMoreText}>
                                {isExpanded ? 'Show less' : 'Read more'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </>
                      )}

                      <View style={styles.dishPriceRow}>
                        <Text style={styles.dishPrice}>
                          {variants.length > 0
                            ? `From €${minPrice.toFixed(2)}`
                            : `€${Number(item.price || 0).toFixed(2)}`}
                        </Text>
                        {item.originalPrice &&
                          Number(item.originalPrice) > Number(item.price) &&
                          variants.length === 0 && (
                            <Text style={styles.dishOrigPrice}>
                              €{Number(item.originalPrice).toFixed(2)}
                            </Text>
                          )}
                      </View>

                      {variants.length > 0 && (
                        <Text style={styles.portionHint}>
                          {variants.map((v) => v.label).join(' / ')}
                        </Text>
                      )}

                      {!!item.rating && (
                        <View style={styles.dishRatingPill}>
                          <Star size={10} color="#16A34A" fill="#16A34A" />
                          <Text style={styles.dishRatingText}>
                            {' '}
                            {item.rating} ({item.reviewCount || '10'})
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.dishRight}>
                      <View style={styles.dishImgBox}>
                        {img ? (
                          <Image source={img} style={styles.dishImg} resizeMode="cover" />
                        ) : (
                          <Text style={{ fontSize: 36 }}>{item.emoji || '🍽️'}</Text>
                        )}
                        <TouchableOpacity
                          style={styles.dishHeartBtn}
                          onPress={() =>
                            setFavDishes((p) => ({ ...p, [item.id]: !p[item.id] }))
                          }
                        >
                          <Heart
                            size={14}
                            color={isDishFav ? '#EF4444' : '#FFFFFF'}
                            fill={isDishFav ? '#EF4444' : 'rgba(0,0,0,0.35)'}
                          />
                        </TouchableOpacity>
                      </View>

                      {!hasCustom && qty > 0 ? (
                        <View style={styles.floatingStepper}>
                          <TouchableOpacity
                            style={styles.floatingStepBtn}
                            onPress={() => updateCartQty(`${item.id}::::`, -1)}
                          >
                            <Text style={styles.floatingStepText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.floatingStepVal}>{qty}</Text>
                          <TouchableOpacity
                            style={styles.floatingStepBtn}
                            onPress={() => handleAddPress(item)}
                          >
                            <Text style={styles.floatingStepText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.floatingAddBtn}
                          onPress={() => handleAddPress(item)}
                          activeOpacity={0.88}
                        >
                          <Text style={styles.floatingAddText}>
                            {qty > 0 ? `ADD (${qty})` : 'ADD'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {/* Transparent Floating "↑ Back to top" Pill (Screenshot 3) */}
      {Boolean(showBackToTop) && (
        <TouchableOpacity
          style={[styles.backToTopBtn, { bottom: floatingBottom + 6 }]}
          onPress={() => {
            haptic.light();
            scrollRef.current?.scrollTo({ y: 0, animated: true });
          }}
          activeOpacity={0.82}
        >
          <View style={styles.backToTopArrow}>
            <ArrowUp size={13} color="#111827" />
          </View>
          <Text style={styles.backToTopText}>Back to top</Text>
        </TouchableOpacity>
      )}

      {/* Floating Black "MENU" FAB (Screenshots 1 & 3) */}
      {menuSections.length > 0 && (
        <TouchableOpacity
          style={[styles.menuFab, { bottom: floatingBottom }]}
          onPress={() => {
            haptic.medium();
            setMenuPopupOpen(true);
          }}
          activeOpacity={0.88}
        >
          <BookOpen size={18} color="#FFFFFF" />
          <Text style={styles.menuFabText}>MENU</Text>
        </TouchableOpacity>
      )}

      {/* Dark Floating Category Jump Menu Popup (Screenshot 2) */}
      <Modal
        visible={menuPopupOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuPopupOpen(false)}
      >
        <TouchableOpacity
          style={styles.menuModalBg}
          activeOpacity={1}
          onPress={() => setMenuPopupOpen(false)}
        >
          <View style={[styles.menuDarkCard, { marginBottom: floatingBottom + 68 }]}>
            <ScrollView style={{ maxHeight: 380 }}>
              {menuSections.map((sec) => (
                <TouchableOpacity
                  key={sec.id}
                  style={styles.menuDarkRow}
                  onPress={() => scrollToSection(sec.id)}
                >
                  <Text style={styles.menuDarkLabel}>{sec.label}</Text>
                  <Text style={styles.menuDarkCount}>{sec.items.length}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Portion (Qtr / Half / Full) & Addons Modal */}
      <ProductCustomizeModal
        item={customizeItem}
        visible={!!customizeItem}
        onClose={() => setCustomizeItem(null)}
        onConfirm={(customization) => addToCart(customizeItem, shop, customization)}
      />

      {/* Green Bottom Cart Popup Bar */}
      <BottomCartBar bottomOffset={12} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  errorWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: '#6B7280', fontSize: 16 },
  topActionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  circleAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1, backgroundColor: '#FFFFFF' },
  shopHeadCard: { paddingHorizontal: 16, paddingBottom: 8 },
  shopTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  shopName: { fontSize: 22, fontWeight: '900', color: '#111827', letterSpacing: -0.3 },
  shopMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  shopMetaText: { fontSize: 12.5, color: '#6B7280', fontWeight: '600' },
  ratingColumn: { alignItems: 'flex-end' },
  greenRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#16A34A',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  greenRatingText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  ratingCount: { fontSize: 10.5, color: '#6B7280', marginTop: 3, fontWeight: '600' },
  closedBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  closedBannerText: { color: '#B91C1C', fontSize: 12, fontWeight: '700' },
  deliveryInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  deliveryInfoText: { flex: 1, fontSize: 12.5, color: '#374151', fontWeight: '600' },
  offerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
    backgroundColor: '#FFFFFF',
  },
  offerBadgeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerBadgePercent: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  offerTitle: { fontSize: 14, fontWeight: '900', color: '#111827' },
  offerSub: { fontSize: 11.5, color: '#6B7280', marginTop: 1 },
  offerCounter: { fontSize: 12, fontWeight: '800', color: '#007AFF' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 12,
    backgroundColor: '#FFFFFF',
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: '#111827' },
  filterRow: { gap: 8, paddingTop: 12, paddingBottom: 4 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  filterChipActive: { borderColor: '#16A34A', backgroundColor: '#F0FDF4' },
  filterChipText: { fontSize: 12.5, fontWeight: '700', color: '#374151' },
  filterChipTextActive: { color: '#15803D' },
  dietSquare: {
    width: 15,
    height: 15,
    borderWidth: 1.5,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietCircle: { width: 7, height: 7, borderRadius: 4 },
  dietTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderBottomWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  menuDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginVertical: 14,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerDot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: '#9CA3AF', marginHorizontal: 6 },
  menuDividerText: { fontSize: 12, fontWeight: '800', color: '#374151', letterSpacing: 2, marginHorizontal: 6 },
  sectionBlock: { paddingHorizontal: 16, marginBottom: 18 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: '#111827', marginBottom: 12 },
  recCard: {
    width: 176,
    height: 188,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1F2937',
  },
  recImg: { ...StyleSheet.absoluteFillObject },
  recEmojiFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151' },
  recGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 98,
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  recContent: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
  },
  recName: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5, marginTop: 4 },
  recBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  recPrice: { color: '#FBBF24', fontWeight: '900', fontSize: 14 },
  recAddBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 8,
  },
  recAddText: { color: '#16A34A', fontWeight: '900', fontSize: 12 },
  recStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  recStepBtn: { paddingHorizontal: 6, paddingVertical: 3 },
  recStepText: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
  recStepVal: { color: '#FFFFFF', fontWeight: '900', fontSize: 12, minWidth: 14, textAlign: 'center' },
  offersHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  offersHeading: { fontSize: 16, fontWeight: '900', color: '#007AFF' },
  offerDishCard: {
    width: 164,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  offerDishMedia: { height: 112, backgroundColor: '#F3F4F6' },
  offerDishImg: { width: '100%', height: '100%' },
  offerDishFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  offPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#007AFF',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  offPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  dishHeartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerDishName: { fontSize: 13.5, fontWeight: '800', color: '#111827' },
  offerDishFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  offerDishPrice: { fontSize: 14, fontWeight: '900', color: '#111827' },
  offerDishOrig: { fontSize: 11, color: '#9CA3AF', textDecorationLine: 'line-through' },
  miniAddBtn: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#16A34A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
  },
  miniAddText: { color: '#16A34A', fontWeight: '900', fontSize: 11 },
  menuSection: { paddingHorizontal: 16, marginBottom: 18 },
  menuCatTitle: { fontSize: 17, fontWeight: '900', color: '#111827', marginBottom: 12 },
  dishRow: {
    flexDirection: 'row',
    gap: 14,
    paddingBottom: 22,
    marginBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dishLeft: { flex: 1 },
  dishName: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 6 },
  dishDesc: { fontSize: 12.5, color: '#6B7280', marginTop: 4, lineHeight: 17 },
  readMoreText: { fontSize: 12, fontWeight: '700', color: '#6B7280', marginTop: 2 },
  dishPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  dishPrice: { fontSize: 15.5, fontWeight: '900', color: '#111827' },
  dishOrigPrice: { fontSize: 12.5, color: '#9CA3AF', textDecorationLine: 'line-through' },
  portionHint: { fontSize: 11, color: '#0284c7', fontWeight: '700', marginTop: 2 },
  dishRatingPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 7,
  },
  dishRatingText: { fontSize: 11, fontWeight: '800', color: '#15803D' },
  dishRight: { width: 124, alignItems: 'center' },
  dishImgBox: {
    width: 124,
    height: 118,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dishImg: { width: '100%', height: '100%' },
  floatingAddBtn: {
    marginTop: -18,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1.2,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(203, 213, 225, 0.75)',
    paddingHorizontal: 26,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  floatingAddText: { color: '#16A34A', fontWeight: '900', fontSize: 13.5 },
  floatingStepper: {
    marginTop: -18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(22, 163, 74, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(74, 222, 128, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 5,
    elevation: 4,
  },
  floatingStepBtn: { paddingHorizontal: 10, paddingVertical: 2 },
  floatingStepText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  floatingStepVal: { color: '#FFFFFF', fontWeight: '900', fontSize: 13.5, minWidth: 18, textAlign: 'center' },
  emptyMenuBox: { padding: 36, alignItems: 'center' },
  emptyMenuText: { color: '#6B7280', fontWeight: '700' },
  backToTopBtn: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(17, 24, 39, 0.12)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 30,
  },
  backToTopArrow: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.4,
    borderColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backToTopText: { fontSize: 13, fontWeight: '800', color: '#111827' },
  menuFab: {
    position: 'absolute',
    right: 16,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(17, 24, 39, 0.86)',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.48)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 32,
  },
  menuFabText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', marginTop: 2 },
  menuModalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingRight: 16,
  },
  menuDarkCard: {
    width: 256,
    backgroundColor: '#0F0F0F',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  menuDarkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
  },
  menuDarkLabel: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  menuDarkCount: { color: '#E5E7EB', fontSize: 14, fontWeight: '700' },
});
