import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, ShoppingBag, Trash2, X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { haptic } from '../utils/haptics';

export default function BottomCartBar({ bottomOffset = 8 }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cart, updateCartQty, deleteCartItem, clearCart, isDark, showDialog } = useApp();
  const [expanded, setExpanded] = useState(false);

  // Prevent stale expanded sheet state from reopening automatically on next item add
  useEffect(() => {
    if (!cart || cart.length === 0) {
      setExpanded(false);
    }
  }, [cart]);

  if (!cart || cart.length === 0) return null;

  const totalCount = cart.reduce((s, it) => s + Number(it.qty || 0), 0);
  const subtotal = cart.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 0), 0);
  const shopName = cart[0]?.shopName || 'Shop Cart';

  const handleConfirmClear = () => {
    haptic.warning();
    if (showDialog) {
      showDialog({
        title: 'Clear Cart?',
        message: `Remove all ${totalCount} item${totalCount > 1 ? 's' : ''} from ${shopName}?`,
        tone: 'danger',
        cancelText: 'Keep Items',
        confirmText: 'Clear Cart',
        onConfirm: () => {
          setExpanded(false);
          clearCart();
        },
      });
    } else {
      setExpanded(false);
      clearCart();
    }
  };

  return (
    <>
      <View style={[styles.dock, { bottom: bottomOffset }]}>
        <View style={styles.pillBar}>
          <TouchableOpacity
            style={styles.summaryBtn}
            onPress={() => {
              haptic.light();
              setExpanded(true);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.summarySub} numberOfLines={1}>
              {totalCount} item{totalCount > 1 ? 's' : ''} • {shopName}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.summaryPrice}>€{subtotal.toFixed(2)}</Text>
              {expanded ? <ChevronDown size={15} color="#fff" /> : <ChevronUp size={15} color="#fff" />}
            </View>
          </TouchableOpacity>

          <View style={styles.rightActions}>
            <TouchableOpacity style={styles.clearIconBtn} onPress={handleConfirmClear} hitSlop={6}>
              <Trash2 size={15} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.viewCartBtn}
              onPress={() => {
                haptic.medium();
                setExpanded(false);
                router.push('/cart');
              }}
              activeOpacity={0.88}
            >
              <ShoppingBag size={14} color="#16A34A" />
              <Text style={styles.viewCartText}>View Cart →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Modal
        visible={expanded}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setExpanded(false)}
      >
        <View style={styles.modalBg}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setExpanded(false)}
          />
          <View
            style={[
              styles.sheet,
              isDark && { backgroundColor: '#151922', borderTopWidth: 1, borderColor: '#273042' },
              { paddingBottom: Math.max(insets.bottom, 12) + 10 },
            ]}
          >
            <View style={[styles.sheetHead, isDark && { borderBottomColor: '#273042' }]}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.sheetTitle, isDark && { color: '#F8FAFC' }]} numberOfLines={1}>
                  {shopName}
                </Text>
                <Text style={[styles.sheetSub, isDark && { color: '#94A3B8' }]}>
                  Single-shop order • {totalCount} item{totalCount > 1 ? 's' : ''}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.clearTextBtn, isDark && { backgroundColor: 'rgba(239, 68, 68, 0.16)' }]}
                  onPress={() => {
                    clearCart();
                    setExpanded(false);
                  }}
                >
                  <Trash2 size={13} color="#ef4444" />
                  <Text style={styles.clearText}>Clear</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setExpanded(false)} hitSlop={8}>
                  <X size={20} color={isDark ? '#94A3B8' : '#64748b'} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              {cart.map((item) => {
                const key = item.cartKey || item.id;
                const cap = Number(item.maxPurchaseLimit || 0);
                const atCap = cap > 0 && item.qty >= cap;
                return (
                  <View key={key} style={[styles.itemRow, isDark && { borderBottomColor: '#273042' }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, isDark && { color: '#F8FAFC' }]}>{item.name}</Text>
                      {!!item.addonsText && <Text style={styles.itemAddons}>{item.addonsText}</Text>}
                      <Text style={[styles.itemUnit, isDark && { color: '#94A3B8' }]}>
                        €{Number(item.price).toFixed(2)} each
                        {atCap ? ` • Max ${cap}` : ''}
                      </Text>
                    </View>
                    <View style={styles.qtyControl}>
                      <TouchableOpacity
                        style={[styles.qtyBtn, isDark && { backgroundColor: '#1E293B' }]}
                        onPress={() => updateCartQty(key, -1)}
                      >
                        <Text style={[styles.qtyBtnText, isDark && { color: '#38BDF8' }]}>-</Text>
                      </TouchableOpacity>
                      <Text style={[styles.qtyVal, isDark && { color: '#F8FAFC' }]}>{item.qty}</Text>
                      <TouchableOpacity
                        style={[
                          styles.qtyBtn,
                          isDark && { backgroundColor: '#1E293B' },
                          atCap && { opacity: 0.45 },
                        ]}
                        disabled={atCap}
                        onPress={() => updateCartQty(key, 1)}
                      >
                        <Text style={[styles.qtyBtnText, isDark && { color: '#38BDF8' }]}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.itemTotal, isDark && { color: '#F8FAFC' }]}>
                      €{(Number(item.price) * item.qty).toFixed(2)}
                    </Text>
                    <TouchableOpacity onPress={() => deleteCartItem(key)} style={{ padding: 4 }}>
                      <Trash2 size={15} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={styles.sheetCheckoutBtn}
              onPress={() => {
                setExpanded(false);
                router.push('/cart');
              }}
            >
              <ShoppingBag size={16} color="#fff" />
              <Text style={styles.sheetCheckoutText}>Go to Cart • €{subtotal.toFixed(2)} →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 40,
  },
  pillBar: {
    backgroundColor: 'rgba(22, 163, 74, 0.92)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.68)',
    borderColor: 'rgba(74, 222, 128, 0.45)',
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 10,
  },
  summaryBtn: { flex: 1 },
  summarySub: { color: '#DCFCE7', fontSize: 11, fontWeight: '700' },
  summaryPrice: { color: '#fff', fontSize: 16, fontWeight: '900' },
  rightActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clearIconBtn: {
    padding: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  viewCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(255,255,255,0.65)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  viewCartText: { color: '#15803D', fontWeight: '900', fontSize: 13 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sheetTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  sheetSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  clearTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fef2f2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  clearText: { color: '#dc2626', fontWeight: '800', fontSize: 12 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  itemName: { fontWeight: '800', fontSize: 13, color: '#0f172a' },
  itemAddons: { fontSize: 11, color: '#0284c7' },
  itemUnit: { fontSize: 11, color: '#64748b' },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontWeight: '900', color: '#0284c7', fontSize: 15 },
  qtyVal: { fontWeight: '800', fontSize: 13, minWidth: 16, textAlign: 'center' },
  itemTotal: { fontWeight: '800', fontSize: 13, minWidth: 48, textAlign: 'right', color: '#0f172a' },
  sheetCheckoutBtn: {
    marginTop: 14,
    backgroundColor: 'rgba(2, 132, 199, 0.90)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(56, 189, 248, 0.48)',
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sheetCheckoutText: { color: '#fff', fontWeight: '900', fontSize: 15 },
});
