import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Eye, EyeOff, FileText, Lock, Mail, Phone, ShieldCheck, Sparkles, User, X } from 'lucide-react-native';
import { mobileApi } from '../services/api';

export default function OtpAuth({ onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [contact, setContact] = useState('+356 9956 2130');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [step, setStep] = useState('input'); // 'input' | 'verify'
  const [enteredOtp, setEnteredOtp] = useState('1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const completeSession = async (resolvedUser) => {
    const trimmed = contact.trim();
    const isEmail = trimmed.includes('@');
    const finalUser = {
      id: resolvedUser?.id || `cust-${Date.now()}`,
      name: resolvedUser?.name || fullName.trim() || (isEmail ? trimmed.split('@')[0] : 'Zu Customer'),
      contact: trimmed,
      method: isEmail ? 'email' : 'phone',
      phone: !isEmail ? trimmed : resolvedUser?.phone || '',
      email: isEmail ? trimmed : resolvedUser?.email || '',
      keepSignedIn,
      walletBalance: resolvedUser?.walletBalance ?? 25.0,
      walletHistory: resolvedUser?.walletHistory || [
        {
          id: 'w-init',
          title: 'Welcome Bonus Credit',
          amount: 25.0,
          type: 'credit',
          date: new Date().toISOString(),
        },
      ],
      loggedInAt: new Date().toISOString(),
    };
    await onLoginSuccess(finalUser);
  };

  const handlePrimarySubmit = async () => {
    setError('');
    const trimmed = contact.trim();
    if (!trimmed || trimmed.length < 5) {
      setError('Please enter a valid phone number or email address.');
      return;
    }
    if (authMode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name to create an account.');
      return;
    }
    if (!agreedTerms) {
      setError('Please accept the Terms & Conditions to continue.');
      return;
    }

    setLoading(true);
    try {
      await mobileApi.auth.sendOtp(trimmed);
    } catch {
      // Allow demo OTP offline
    } finally {
      setLoading(false);
    }
    setStep('verify');
  };

  const handleVerifyOtp = async () => {
    setError('');
    if (enteredOtp.trim() !== '1234') {
      setError('Invalid OTP. Please enter demo OTP: 1234');
      return;
    }
    setLoading(true);
    try {
      const res = await mobileApi.auth.verifyOtp(contact.trim(), enteredOtp.trim(), fullName.trim() || 'Zu Customer');
      await completeSession(res.user);
    } catch {
      await completeSession(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <View style={styles.brandBadge}>
                <Text style={styles.brandBadgeText}>zu</Text>
              </View>
              <Text style={styles.brandText}>
                zu <Text style={{ color: '#bae6fd' }}>online</Text>
              </Text>
            </View>
            <Text style={styles.heroTitle}>
              {authMode === 'login' ? 'Welcome back!' : 'Create your account'}
            </Text>
            <Text style={styles.heroSub}>
              Food, zu fresh groceries & Super Zu AI — delivered across Malta.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.modeTabs}>
              <TouchableOpacity
                style={[styles.modeTab, authMode === 'login' && styles.modeTabActive]}
                onPress={() => {
                  setAuthMode('login');
                  setStep('input');
                  setError('');
                }}
              >
                <Text style={[styles.modeTabText, authMode === 'login' && styles.modeTabTextActive]}>
                  Login
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, authMode === 'signup' && styles.modeTabActive]}
                onPress={() => {
                  setAuthMode('signup');
                  setStep('input');
                  setError('');
                }}
              >
                <Text style={[styles.modeTabText, authMode === 'signup' && styles.modeTabTextActive]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {step === 'input' ? (
              <>
                {authMode === 'signup' && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Full Name</Text>
                    <View style={styles.inputWrap}>
                      <User size={16} color="#64748b" />
                      <TextInput
                        style={styles.input}
                        placeholder="Enter your full name"
                        value={fullName}
                        onChangeText={setFullName}
                      />
                    </View>
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Phone Number or Email</Text>
                  <View style={styles.inputWrap}>
                    {contact.includes('@') ? <Mail size={16} color="#64748b" /> : <Phone size={16} color="#64748b" />}
                    <TextInput
                      style={styles.input}
                      placeholder="+356 9956 2130 or email@example.com"
                      value={contact}
                      onChangeText={setContact}
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password (optional for OTP login)</Text>
                  <View style={styles.inputWrap}>
                    <Lock size={16} color="#64748b" />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter password"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                      {showPassword ? <EyeOff size={16} color="#64748b" /> : <Eye size={16} color="#64748b" />}
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity style={styles.checkRow} onPress={() => setKeepSignedIn((p) => !p)}>
                  <View style={[styles.checkbox, keepSignedIn && styles.checkboxChecked]}>
                    {keepSignedIn && <Check size={12} color="#fff" />}
                  </View>
                  <Text style={styles.checkText}>Keep me signed in</Text>
                </TouchableOpacity>

                <View style={styles.checkRow}>
                  <TouchableOpacity
                    style={[styles.checkbox, agreedTerms && styles.checkboxChecked]}
                    onPress={() => setAgreedTerms((p) => !p)}
                  >
                    {agreedTerms && <Check size={12} color="#fff" />}
                  </TouchableOpacity>
                  <Text style={styles.checkText}>I agree to </Text>
                  <TouchableOpacity onPress={() => setShowTermsModal(true)}>
                    <Text style={styles.linkText}>Terms & Conditions</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.primaryBtn} onPress={handlePrimarySubmit} disabled={loading}>
                  <Sparkles size={16} color="#fff" />
                  <Text style={styles.primaryBtnText}>
                    {loading ? 'Sending OTP...' : authMode === 'signup' ? 'Continue & Verify OTP' : 'Send OTP & Login'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.otpInfo}>
                  <ShieldCheck size={20} color="#0284c7" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.otpInfoTitle}>Enter 4-digit OTP</Text>
                    <Text style={styles.otpInfoSub}>Sent to {contact} (Demo OTP: 1234)</Text>
                  </View>
                </View>

                <TextInput
                  style={styles.otpInput}
                  placeholder="1234"
                  value={enteredOtp}
                  onChangeText={setEnteredOtp}
                  keyboardType="number-pad"
                  maxLength={4}
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp} disabled={loading}>
                  <Text style={styles.primaryBtnText}>{loading ? 'Verifying...' : 'Verify & Enter zu online'}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.backLink} onPress={() => setStep('input')}>
                  <Text style={styles.linkText}>← Change phone / email</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showTermsModal} transparent animationType="slide" onRequestClose={() => setShowTermsModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <FileText size={18} color="#0284c7" />
                <Text style={styles.modalTitle}>Terms & Conditions</Text>
              </View>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 280 }}>
              <Text style={styles.termsText}>
                1. Orders are fulfilled by local partner restaurants and riders in Malta.{'\n\n'}
                2. Delivery fees and estimated times depend on your selected delivery zone.{'\n\n'}
                3. Wallet credits & promotional coupons apply only to eligible orders.{'\n\n'}
                4. By continuing, you agree to receive live order status updates.
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 14 }]}
              onPress={() => {
                setAgreedTerms(true);
                setShowTermsModal(false);
              }}
            >
              <Text style={styles.primaryBtnText}>Accept & Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f0f9ff' },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  hero: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 36,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBadgeText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  brandText: { color: '#fff', fontWeight: '900', fontSize: 22 },
  heroTitle: { color: '#fff', fontSize: 24, fontWeight: '900', marginBottom: 6 },
  heroSub: { color: '#e0f2fe', fontSize: 13, lineHeight: 19 },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 18,
    marginTop: -20,
    borderRadius: 22,
    padding: 20,
    shadowColor: '#0284c7',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 5,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  modeTab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  modeTabActive: { backgroundColor: '#0284c7' },
  modeTabText: { fontWeight: '700', color: '#64748b' },
  modeTabTextActive: { color: '#fff' },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: '#dc2626', fontSize: 12, fontWeight: '700' },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#f8fafc',
  },
  input: { flex: 1, paddingVertical: 11, fontSize: 14, color: '#0f172a' },
  checkRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  checkText: { fontSize: 13, color: '#475569' },
  linkText: { fontSize: 13, fontWeight: '700', color: '#0284c7' },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: '#0284c7',
    borderRadius: 13,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  otpInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f0f9ff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  otpInfoTitle: { fontWeight: '800', color: '#0f172a', fontSize: 14 },
  otpInfoSub: { fontSize: 12, color: '#0369a1', marginTop: 2 },
  otpInput: {
    borderWidth: 1.5,
    borderColor: '#0284c7',
    borderRadius: 12,
    padding: 14,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 14,
    color: '#0f172a',
  },
  backLink: { alignItems: 'center', marginTop: 14 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  termsText: { fontSize: 13, color: '#475569', lineHeight: 20 },
});
