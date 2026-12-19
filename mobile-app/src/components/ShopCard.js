import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, Lock, Star } from 'lucide-react-native';
import { getShopHeroPhoto, resolveImageSource } from '../utils/images';
import { haptic } from '../utils/haptics';

export default function ShopCard({ shop, foodItems = [] }) {
  const router = useRouter();
  const heroPhoto = getShopHeroPhoto(shop, foodItems);
  const imgSource = resolveImageSource(heroPhoto);
  const isPureVeg = shop.servesVeg !== false && shop.servesNonVeg === false;
  const closedTitle =
    shop.tempClosed && shop.tempClosedTitle
      ? shop.tempClosedTitle
      : 'CURRENTLY CLOSED';

  return (
    <TouchableOpacity
      activeOpacity={shop.isOpen ? 0.85 : 1}
      style={[styles.card, !shop.isOpen && styles.cardClosed]}
      onPress={() => {
        if (shop.isOpen) {
          haptic.light();
          router.push(`/shop/${shop.id}`);
        }
      }}
    >
      <View style={styles.media}>
        {imgSource ? (
          <Image source={imgSource} style={styles.img} resizeMode="cover" />
        ) : (
          <Text style={styles.emoji}>{shop.emoji || '🍽️'}</Text>
        )}

        <View style={styles.ratingBadge}>
          <Star size={11} fill="#fff" color="#fff" />
          <Text style={styles.ratingText}>{shop.rating}</Text>
        </View>

        {!shop.isOpen && (
          <View style={styles.closedOverlay}>
            <Lock size={14} color="#fff" />
            <Text style={styles.closedText}>{closedTitle}</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {shop.name}
        </Text>

        <View style={styles.metaRow}>
          {shop.freeDelivery ? (
            <Text style={styles.freeText}>Free Delivery</Text>
          ) : (
            <Text style={styles.feeText}>
              {shop.distanceKm ? `€${shop.distanceKm}` : '€1.50'} delivery
            </Text>
          )}
          <Text style={styles.dot}>•</Text>
          <View style={styles.timeRow}>
            <Clock size={11} color="#64748b" />
            <Text style={styles.timeText}>{shop.time}</Text>
          </View>
        </View>

        {(Boolean(shop.offerBadge) ||
          Boolean(shop.hasTopOffer) ||
          Boolean(shop.isBranded) ||
          Boolean(shop.specialMention) ||
          Boolean(isPureVeg) ||
          Boolean(shop.allowTakeAway) ||
          Number(shop.minOrderAmount || 0) > 0) && (
          <View style={styles.specialRow}>
            {Boolean(shop.isBranded) && (
              <View style={styles.finestBadge}>
                <Text style={styles.finestText}>✦ zu's Finest</Text>
              </View>
            )}
            {Boolean(shop.hasTopOffer) && Boolean(shop.offerBadge) && (
              <View style={styles.offerPill}>
                <Text style={styles.offerText}>{shop.offerBadge}</Text>
              </View>
            )}
            {Boolean(isPureVeg) && (
              <View style={[styles.tagPill, { backgroundColor: '#ecfdf5' }]}>
                <Text style={[styles.tagText, { color: '#059669' }]}>Pure Veg</Text>
              </View>
            )}
            {Boolean(shop.allowTakeAway) && (
              <View style={[styles.tagPill, { backgroundColor: '#ecfeff' }]}>
                <Text style={[styles.tagText, { color: '#0e7490' }]}>Take Away</Text>
              </View>
            )}
            {Number(shop.minOrderAmount || 0) > 0 && (
              <Text style={styles.mention}>Min €{Number(shop.minOrderAmount).toFixed(0)}</Text>
            )}
            {!!shop.specialMention && (
              <Text style={styles.mention} numberOfLines={1}>
                {shop.specialMention}
              </Text>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardClosed: { opacity: 0.72 },
  media: {
    height: 155,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  img: { width: '100%', height: '100%' },
  emoji: { fontSize: 46 },
  ratingBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: '#16a34a',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  closedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
  },
  closedText: { color: '#fff', fontWeight: '900', fontSize: 12, letterSpacing: 0.6, textAlign: 'center' },
  body: { padding: 13 },
  name: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  freeText: { fontSize: 12.5, fontWeight: '800', color: '#16a34a' },
  feeText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  dot: { color: '#94a3b8' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  specialRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 },
  finestBadge: { backgroundColor: '#e0f2fe', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  finestText: { color: '#0369a1', fontWeight: '800', fontSize: 11 },
  offerPill: { backgroundColor: '#dcfce7', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  offerText: { color: '#15803d', fontWeight: '800', fontSize: 11 },
  tagPill: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  tagText: { fontWeight: '800', fontSize: 10.5 },
  mention: { fontSize: 11.5, color: '#64748b', flex: 1 },
});
