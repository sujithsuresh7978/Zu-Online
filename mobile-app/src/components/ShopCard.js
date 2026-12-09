import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, Lock, Star } from 'lucide-react-native';
import { getShopHeroPhoto, resolveImageSource } from '../utils/images';

export default function ShopCard({ shop, foodItems = [] }) {
  const router = useRouter();
  const heroPhoto = getShopHeroPhoto(shop, foodItems);
  const imgSource = resolveImageSource(heroPhoto);

  return (
    <TouchableOpacity
      activeOpacity={shop.isOpen ? 0.85 : 1}
      style={[styles.card, !shop.isOpen && styles.cardClosed]}
      onPress={() => {
        if (shop.isOpen) router.push(`/shop/${shop.id}`);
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
            <Text style={styles.closedText}>CURRENTLY CLOSED</Text>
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

        {(shop.offerBadge || shop.hasTopOffer || shop.isBranded || shop.specialMention) && (
          <View style={styles.specialRow}>
            {shop.isBranded && (
              <View style={styles.finestBadge}>
                <Text style={styles.finestText}>✦ zu's Finest</Text>
              </View>
            )}
            {shop.hasTopOffer && !!shop.offerBadge && (
              <View style={styles.offerPill}>
                <Text style={styles.offerText}>{shop.offerBadge}</Text>
              </View>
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
    backgroundColor: 'rgba(15,23,42,0.58)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  closedText: { color: '#fff', fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },
  body: { padding: 14 },
  name: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  freeText: { fontSize: 12, fontWeight: '800', color: '#16a34a' },
  feeText: { fontSize: 12, fontWeight: '700', color: '#0284c7' },
  dot: { color: '#cbd5e1', fontSize: 12 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  specialRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 },
  finestBadge: { backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  finestText: { color: '#0369a1', fontWeight: '800', fontSize: 11 },
  offerPill: { backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  offerText: { color: '#b45309', fontWeight: '800', fontSize: 11 },
  mention: { fontSize: 11, color: '#64748b', fontWeight: '600' },
});
