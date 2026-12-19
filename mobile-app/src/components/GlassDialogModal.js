import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { haptic } from '../utils/haptics';

export default function GlassDialogModal() {
  const { dialogState, hideDialog, isDark } = useApp();
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (dialogState?.visible) {
      if (dialogState.tone === 'danger' || dialogState.tone === 'warning') {
        haptic.warning();
      } else if (dialogState.tone === 'success') {
        haptic.success();
      } else {
        haptic.light();
      }
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 110,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [dialogState?.visible, scaleAnim, opacityAnim]);

  if (!dialogState?.visible) return null;

  const {
    title,
    message,
    highlightNote,
    tone = 'info', // 'danger' | 'success' | 'warning' | 'info'
    confirmText = 'OK',
    cancelText,
    onConfirm,
    onCancel,
  } = dialogState;

  const isDanger = tone === 'danger';
  const isSuccess = tone === 'success';
  const isWarning = tone === 'warning';

  const iconBg = isDanger
    ? isDark
      ? 'rgba(239, 68, 68, 0.20)'
      : 'rgba(254, 226, 226, 0.92)'
    : isSuccess
    ? isDark
      ? 'rgba(34, 197, 94, 0.20)'
      : 'rgba(220, 252, 231, 0.92)'
    : isWarning
    ? isDark
      ? 'rgba(245, 158, 11, 0.20)'
      : 'rgba(254, 243, 199, 0.92)'
    : isDark
    ? 'rgba(56, 189, 248, 0.20)'
    : 'rgba(224, 242, 254, 0.92)';

  const iconColor = isDanger
    ? '#EF4444'
    : isSuccess
    ? '#16A34A'
    : isWarning
    ? '#F59E0B'
    : '#0284C7';

  const IconComp = isDanger
    ? AlertTriangle
    : isSuccess
    ? CheckCircle2
    : isWarning
    ? Sparkles
    : Info;

  const handleCancel = () => {
    haptic.light();
    hideDialog();
    if (typeof onCancel === 'function') onCancel();
  };

  const handleConfirm = () => {
    if (isDanger) haptic.medium();
    else haptic.light();
    hideDialog();
    if (typeof onConfirm === 'function') onConfirm();
  };

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={handleCancel}>
      <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleCancel} />

        <Animated.View
          style={[
            styles.glassCard,
            isDark ? styles.glassCardDark : styles.glassCardLight,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          {/* Close icon top-right */}
          <TouchableOpacity
            style={[styles.closePill, isDark && styles.closePillDark]}
            onPress={handleCancel}
            hitSlop={10}
          >
            <X size={14} color={isDark ? '#CBD5E1' : '#64748B'} />
          </TouchableOpacity>

          <View style={[styles.iconHalo, { backgroundColor: iconBg }]}>
            <IconComp size={26} color={iconColor} strokeWidth={2.3} />
          </View>

          <Text style={[styles.title, isDark && { color: '#F8FAFC' }]}>{title}</Text>

          {!!message && (
            <Text style={[styles.message, isDark && { color: '#CBD5E1' }]}>{message}</Text>
          )}

          {!!highlightNote && (
            <View
              style={[
                styles.highlightPill,
                isDanger && {
                  backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                  borderColor: isDark ? 'rgba(52, 211, 153, 0.30)' : '#A7F3D0',
                },
              ]}
            >
              <Text
                style={[
                  styles.highlightText,
                  isDanger && { color: isDark ? '#6EE7B7' : '#047857' },
                ]}
              >
                {highlightNote}
              </Text>
            </View>
          )}

          <View style={[styles.actionsRow, !cancelText && { justifyContent: 'center' }]}>
            {!!cancelText && (
              <TouchableOpacity
                style={[
                  styles.glassBtnSecondary,
                  isDark && styles.glassBtnSecondaryDark,
                ]}
                onPress={handleCancel}
                activeOpacity={0.82}
              >
                <Text style={[styles.glassBtnSecondaryText, isDark && { color: '#E2E8F0' }]}>
                  {cancelText}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.glassBtnPrimary,
                isDanger && styles.glassBtnDanger,
                isSuccess && styles.glassBtnSuccess,
                !cancelText && { minWidth: 160, flex: 0 },
              ]}
              onPress={handleConfirm}
              activeOpacity={0.85}
            >
              <Text style={styles.glassBtnPrimaryText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.54)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  glassCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 22,
    alignItems: 'center',
    borderWidth: 1.3,
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.28,
    shadowRadius: 28,
    elevation: 18,
  },
  glassCardLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomColor: 'rgba(203, 213, 225, 0.7)',
  },
  glassCardDark: {
    backgroundColor: 'rgba(20, 26, 38, 0.94)',
    borderTopColor: 'rgba(255, 255, 255, 0.28)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  closePill: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(148, 163, 184, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePillDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  iconHalo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  message: {
    fontSize: 13.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: 14,
  },
  highlightPill: {
    width: '100%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    backgroundColor: '#F0F9FF',
    marginBottom: 18,
  },
  highlightText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0369A1',
    textAlign: 'center',
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  glassBtnSecondary: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: 'rgba(241, 245, 249, 0.85)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(203, 213, 225, 0.75)',
  },
  glassBtnSecondaryDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderTopColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  glassBtnSecondaryText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#334155',
  },
  glassBtnPrimary: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(56, 189, 248, 0.50)',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  glassBtnDanger: {
    backgroundColor: 'rgba(220, 38, 38, 0.90)',
    borderTopColor: 'rgba(255, 255, 255, 0.62)',
    borderColor: 'rgba(248, 113, 113, 0.50)',
    shadowColor: '#DC2626',
  },
  glassBtnSuccess: {
    backgroundColor: 'rgba(22, 163, 74, 0.90)',
    borderTopColor: 'rgba(255, 255, 255, 0.62)',
    borderColor: 'rgba(74, 222, 128, 0.50)',
    shadowColor: '#16A34A',
  },
  glassBtnPrimaryText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
