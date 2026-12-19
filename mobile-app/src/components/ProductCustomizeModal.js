import React, { useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Minus, Plus, Sparkles, X } from 'lucide-react-native';
import { resolveImageSource } from '../utils/images';
import { haptic } from '../utils/haptics';

function extractVariants(item) {
  if (!item) return [];
  if (Array.isArray(item.variants) && item.variants.length > 0) return item.variants;
  if (typeof item.variants === 'string' && item.variants.trim().startsWith('[')) {
    try {
      const p = JSON.parse(item.variants);
      if (Array.isArray(p) && p.length > 0) return p;
    } catch {
      // ignore
    }
  }
  if (Array.isArray(item.variationGroups) && item.variationGroups.length > 0) {
    const firstSingle = item.variationGroups.find((g) => !g.multiSelect && Array.isArray(g.options) && g.options.length > 0);
    if (firstSingle) return firstSingle.options;
  }
  return [];
}

export default function ProductCustomizeModal({
  visible,
  item,
  language = 'en',
  onClose,
  onConfirm,
}) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [qty, setQty] = useState(1);
  const [validationError, setValidationError] = useState('');

  const variantsList = extractVariants(item);

  useEffect(() => {
    if (item) {
      const list = extractVariants(item);
      setSelectedVariant(list[0] || null);
      const defaults = [];
      (item.addonGroups || []).forEach((grp) => {
        if (grp.required && !grp.multiSelect && grp.options?.[0]) {
          const noOpt = grp.options.find((o) => (o.label || '').toLowerCase() === 'no');
          defaults.push(noOpt || grp.options[0]);
        }
      });
      setSelectedAddons(defaults);
      setQty(1);
      setValidationError('');
    }
  }, [item]);

  if (!item) return null;

  const displayName =
    (language === 'ml' && item.translations?.ml?.name) ||
    (language === 'en' && item.translations?.en?.name) ||
    item.name;
  const displayDesc =
    (language === 'ml' && item.translations?.ml?.description) ||
    (language === 'en' && item.translations?.en?.description) ||
    item.description;
  const maxLimit = Number(item.maxPurchaseLimit) > 0 ? Number(item.maxPurchaseLimit) : 99;
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const isVegType = item.itemType === 'Veg' || item.itemType === 'Vegan' || item.itemType === 'Halal';
  const imgSrc = resolveImageSource(item.image);

  const offerBadge =
    (item.offerType === 'percentage' || item.offerType === 'percent') && Number(item.offerValue) > 0
      ? `${item.offerValue}% OFF`
      : item.offerType === 'amount' && Number(item.offerValue) > 0
      ? `€${Number(item.offerValue).toFixed(2)} OFF`
      : null;

  const basePrice = Number(selectedVariant?.price ?? item.price);
  const addonsPrice = selectedAddons.reduce((s, a) => s + Number(a.price || 0), 0);
  const total = ((basePrice + addonsPrice) * qty).toFixed(2);

  const toggleAddon = (grp, opt) => {
    setValidationError('');
    setSelectedAddons((prev) => {
      const exists = prev.some((a) => (a.id || a.label) === (opt.id || opt.label));
      if (!grp.multiSelect) {
        const otherGroupOptKeys = (grp.options || []).map((o) => o.id || o.label);
        const filtered = prev.filter((a) => !otherGroupOptKeys.includes(a.id || a.label));
        return [...filtered, opt];
      }
      return exists
        ? prev.filter((a) => (a.id || a.label) !== (opt.id || opt.label))
        : [...prev, opt];
    });
  };

  const handleConfirmPress = () => {
    const missingRequired = (item.addonGroups || []).find((grp) => {
      if (!grp.required) return false;
      const optKeys = new Set((grp.options || []).map((o) => o.id || o.label));
      return !selectedAddons.some((a) => optKeys.has(a.id || a.label));
    });
    if (missingRequired) {
      setValidationError(`Please select a required option under "${missingRequired.title}".`);
      return;
    }
    onConfirm({ variant: selectedVariant, addons: selectedAddons, qty });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Hero Dish Image */}
          <View style={styles.heroWrap}>
            {imgSrc ? (
              <Image source={imgSrc} style={styles.heroImg} resizeMode="cover" />
            ) : (
              <View style={styles.heroFallback}>
                <Text style={{ fontSize: 54 }}>{item.emoji || '🍽️'}</Text>
              </View>
            )}
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={18} color="#0f172a" />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ padding: 18 }}>
            {/* Badges */}
            <View style={styles.badgesRow}>
              {!!item.itemType && (
                <View
                  style={[
                    styles.typePill,
                    { backgroundColor: isVegType ? '#ecfdf5' : '#fef2f2', borderColor: isVegType ? '#a7f3d0' : '#fecaca' },
                  ]}
                >
                  <View style={[styles.typeDot, { backgroundColor: isVegType ? '#10b981' : '#ef4444' }]} />
                  <Text style={[styles.typeText, { color: isVegType ? '#059669' : '#dc2626' }]}>
                    {item.itemType}
                  </Text>
                </View>
              )}
              {(Boolean(item.isPopular) || Boolean(item.isTopOffer)) && (
                <View style={styles.popPill}>
                  <Text style={styles.popText}>Popular</Text>
                </View>
              )}
              {Boolean(item.isSignature) && (
                <View style={styles.sigPill}>
                  <Sparkles size={10} color="#b45309" />
                  <Text style={styles.sigText}>Signature</Text>
                </View>
              )}
              {!!offerBadge && (
                <View style={styles.offerPill}>
                  <Text style={styles.offerText}>{offerBadge}</Text>
                </View>
              )}
            </View>

            <Text style={styles.title}>{displayName}</Text>
            <Text style={styles.unitPrice}>€{basePrice.toFixed(2)}</Text>
            {!!displayDesc && <Text style={styles.desc}>{displayDesc}</Text>}

            {tags.length > 0 && (
              <View style={styles.tagsRow}>
                {tags.map((t) => (
                  <View key={t} style={styles.tagChip}>
                    <Text style={styles.tagChipText}>#{t}</Text>
                  </View>
                ))}
              </View>
            )}

            {variantsList.length > 0 && (
              <View style={styles.section}>
                <View style={styles.secHead}>
                  <Text style={styles.secTitle}>Choose Portion Size (Qtr / Half / Full)</Text>
                  <Text style={styles.reqBadge}>Required</Text>
                </View>
                {variantsList.map((v) => {
                  const active = selectedVariant?.label === v.label;
                  return (
                    <TouchableOpacity
                      key={v.label}
                      style={[styles.optionRow, active && styles.optionActive]}
                      onPress={() => {
                        haptic.selection();
                        setSelectedVariant(v);
                      }}
                    >
                      <Text style={styles.optLabel}>{v.label}</Text>
                      <Text style={styles.optPrice}>€{Number(v.price).toFixed(2)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {(item.addonGroups || []).map((grp) => (
              <View key={grp.id} style={styles.section}>
                <View style={styles.secHead}>
                  <Text style={styles.secTitle}>{grp.title}</Text>
                  <Text style={grp.required ? styles.reqBadge : styles.optBadge}>
                    {grp.required ? 'Required' : 'Optional'}
                  </Text>
                </View>
                {(grp.options || []).map((opt) => {
                  const active = selectedAddons.some((a) => (a.id || a.label) === (opt.id || opt.label));
                  return (
                    <TouchableOpacity
                      key={opt.id || opt.label}
                      style={[styles.optionRow, active && styles.optionActive]}
                      onPress={() => {
                        haptic.selection();
                        toggleAddon(grp, opt);
                      }}
                    >
                      <Text style={styles.optLabel}>{opt.label}</Text>
                      <Text style={styles.optPrice}>
                        {opt.price > 0 ? `+€${Number(opt.price).toFixed(2)}` : 'Free'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}

            {!!validationError && <Text style={styles.errText}>{validationError}</Text>}
          </ScrollView>

          {/* Footer Stepper (Enforces maxPurchaseLimit) + Add CTA */}
          <View style={styles.footer}>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => {
                  haptic.selection();
                  setQty((q) => Math.max(1, q - 1));
                }}
              >
                <Minus size={15} color="#0f172a" />
              </TouchableOpacity>
              <Text style={styles.qtyVal}>{qty}</Text>
              <TouchableOpacity
                style={[styles.stepBtn, qty >= maxLimit && { opacity: 0.35 }]}
                disabled={qty >= maxLimit}
                onPress={() => {
                  haptic.selection();
                  setQty((q) => Math.min(maxLimit, q + 1));
                }}
              >
                <Plus size={15} color="#0f172a" />
              </TouchableOpacity>
            </View>

            {Number(item.maxPurchaseLimit) > 0 && (
              <Text style={styles.maxHint}>Max {maxLimit}</Text>
            )}

            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmPress}>
              <Text style={styles.confirmText}>Add • €{total}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  heroWrap: { height: 165, backgroundColor: '#f1f5f9', position: 'relative' },
  heroImg: { width: '100%', height: '100%' },
  heroFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  typePill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  typeDot: { width: 7, height: 7, borderRadius: 4 },
  typeText: { fontSize: 11, fontWeight: '800' },
  popPill: { backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  popText: { color: '#b45309', fontSize: 11, fontWeight: '800' },
  sigPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  sigText: { color: '#b45309', fontSize: 11, fontWeight: '800' },
  offerPill: { backgroundColor: '#dcfce7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  offerText: { color: '#15803d', fontSize: 11, fontWeight: '800' },
  title: { fontSize: 19, fontWeight: '900', color: '#0F172A' },
  unitPrice: { fontSize: 15, fontWeight: '800', color: '#0284c7', marginTop: 2 },
  desc: { fontSize: 13, color: '#64748b', marginTop: 6, lineHeight: 18 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, marginBottom: 4 },
  tagChip: { backgroundColor: '#f1f5f9', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  tagChipText: { color: '#475569', fontSize: 11, fontWeight: '700' },
  section: { marginTop: 14 },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  secTitle: { fontSize: 14, fontWeight: '800', color: '#334155' },
  reqBadge: { backgroundColor: '#fee2e2', color: '#dc2626', fontSize: 10.5, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  optBadge: { backgroundColor: '#f1f5f9', color: '#64748b', fontSize: 10.5, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 6,
  },
  optionActive: { borderColor: '#16A34A', backgroundColor: '#F0FDF4' },
  optLabel: { fontWeight: '700', color: '#0F172A' },
  optPrice: { fontWeight: '800', color: '#16A34A' },
  errText: { color: '#dc2626', fontSize: 12, fontWeight: '700', marginTop: 8 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 4,
  },
  stepBtn: { padding: 10 },
  qtyVal: { fontWeight: '900', fontSize: 15, minWidth: 22, textAlign: 'center', color: '#0f172a' },
  maxHint: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  confirmBtn: {
    flex: 1,
    backgroundColor: 'rgba(22, 163, 74, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(74, 222, 128, 0.45)',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  confirmText: { color: '#FFF', fontWeight: '900', fontSize: 15 },
});
