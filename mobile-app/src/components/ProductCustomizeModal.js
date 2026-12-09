import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ProductCustomizeModal({ visible, item, onClose, onConfirm }) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);

  useEffect(() => {
    if (item) {
      setSelectedVariant(item.variants?.[0] || null);
      const defaults = [];
      (item.addonGroups || []).forEach((grp) => {
        if (grp.required && grp.options?.[0]) defaults.push(grp.options[0]);
      });
      setSelectedAddons(defaults);
    }
  }, [item]);

  if (!item) return null;

  const basePrice = Number(selectedVariant?.price ?? item.price);
  const addonsPrice = selectedAddons.reduce((s, a) => s + Number(a.price || 0), 0);
  const total = (basePrice + addonsPrice).toFixed(2);

  const toggleAddon = (grp, opt) => {
    setSelectedAddons((prev) => {
      const exists = prev.some((a) => a.id === opt.id);
      if (!grp.multiSelect) {
        const otherGroupOptIds = (grp.options || []).map((o) => o.id);
        const filtered = prev.filter((a) => !otherGroupOptIds.includes(a.id));
        return [...filtered, opt];
      }
      return exists ? prev.filter((a) => a.id !== opt.id) : [...prev, opt];
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {item.emoji} {item.name}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 380 }}>
            {item.variants?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.secTitle}>Choose Portion / Size</Text>
                {item.variants.map((v) => {
                  const active = selectedVariant?.label === v.label;
                  return (
                    <TouchableOpacity
                      key={v.label}
                      style={[styles.optionRow, active && styles.optionActive]}
                      onPress={() => setSelectedVariant(v)}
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
                <Text style={styles.secTitle}>
                  {grp.title} {grp.required ? '(Required)' : '(Optional)'}
                </Text>
                {(grp.options || []).map((opt) => {
                  const active = selectedAddons.some((a) => a.id === opt.id);
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.optionRow, active && styles.optionActive]}
                      onPress={() => toggleAddon(grp, opt)}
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
          </ScrollView>

          <TouchableOpacity
            style={styles.confirmBtn}
            onPress={() => {
              onConfirm({ variant: selectedVariant, addons: selectedAddons });
              onClose();
            }}
          >
            <Text style={styles.confirmText}>Add to Cart • €{total}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '900', color: '#0F172A', flex: 1 },
  close: { fontSize: 20, fontWeight: '800', color: '#64748B', paddingLeft: 12 },
  section: { marginBottom: 14 },
  secTitle: { fontSize: 14, fontWeight: '800', color: '#334155', marginBottom: 8 },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 6,
  },
  optionActive: { borderColor: '#0284c7', backgroundColor: '#f0f9ff' },
  optLabel: { fontWeight: '700', color: '#0F172A' },
  optPrice: { fontWeight: '800', color: '#0284c7' },
  confirmBtn: { backgroundColor: '#0284c7', padding: 15, borderRadius: 14, alignItems: 'center', marginTop: 8 },
  confirmText: { color: '#FFF', fontWeight: '900', fontSize: 15 },
});
