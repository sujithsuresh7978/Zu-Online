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
import {
  Bike,
  Check,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react-native';
import { mobileApi } from '../services/api';

export default function OtpAuth({ onLoginSuccess, terms = [] }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [contact, setContact] = useState('+356 9956 2130');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const [step, setStep] = useState('input'); // 'input' | 'verify'
  const [enteredOtp, setEnteredOtp] = useState('1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const completeSession = async (resolvedUser, overrideName) => {
    const trimmed = contact.trim();
    const isEmail = trimmed.includes('@');
    const finalUser = {
      id: resolvedUser?.id || `cust-${Date.now()}`,
      name:
        resolvedUser?.name ||
        overrideName ||
        fullName.trim() ||
        (isEmail ? trimmed.split('@')[0] : 'Zu Customer'),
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

    // If user typed a password, attempt direct MongoDB password auth / signup first
    if (password.trim()) {
      setLoading(true);
      try {
        const res =
          authMode === 'signup'
            ? await mobileApi.auth.signup(trimmed, password, fullName.trim())
            : await mobileApi.auth.loginPassword(trimmed, password);
        await completeSession(res.user);
        setLoading(false);
        return;
      } catch (err) {
        if (authMode === 'login') {
          // If backend offline or password not found, offer OTP fallback notice
          setError(err.message || 'Password login failed — or clear password to use Demo OTP (1234).');
          setLoading(false);
          return;
        }
      } finally {
        setLoading(false);
      }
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
      const res = await mobileApi.auth.verifyOtp(
        contact.trim(),
        enteredOtp.trim(),
        fullName.trim() || 'Zu Customer'
      );
      await completeSession(res.user);
    } catch {
      await completeSession(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialQuick = async (provider) => {
    setError('');
    const emailGuess = `${provider.toLowerCase()}@zuonline.com`;
    setContact(emailGuess);
    await completeSession(
      {
        id: `cust-${provider.toLowerCase()}-${Date.now()}`,
        name: `${provider} Customer`,
        contact: emailGuess,
        email: emailGuess,
      },
      `${provider} Customer`
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Rounded Sky-Blue Hero Showcase Card matching Website OtpAuth v2.8.0 */}
          <View style={styles.heroCardWrap}>
            <View style={styles.heroCard}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.heroBrand}>
                  zu <Text style={{ color: '#bae6fd' }}>online.</Text>
                </Text>
                <Text style={styles.heroHeadline}>
                  Hot meals, fresh groceries &amp; everything right at your door.
                </Text>
                <View style={styles.etaPill}>
                  <Text style={styles.etaPillText}>Avg. 18 min • live kitchens</Text>
                </View>
              </View>
              <View style={styles.riderCircle}>
                <Bike size={34} color="#0284c7" />
              </View>
            </View>
          </View>

          {/* Main Centered Auth Card matching Website Mobile Card */}
          <View style={styles.card}>
            <Text style={styles.welcomeTitle}>
              {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
            </Text>
            <Text style={styles.welcomeSub}>
              {authMode === 'login'
                ? 'Sign in for hot meals & instant fresh delivery.'
                : 'Register now to unlock €25 welcome bonus & live tracking.'}
            </Text>

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {step === 'input' ? (
              <>
                {authMode === 'signup' && (
                  <View style={styles.pillInputWrap}>
                    <User size={16} color="#0284c7" />
                    <TextInput
                      style={styles.pillInput}
                      placeholder="Full Name"
                      placeholderTextColor="#94a3b8"
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>
                )}

                <View style={styles.pillInputWrap}>
                  {contact.includes('@') ? (
                    <Mail size={16} color="#0284c7" />
                  ) : (
                    <Phone size={16} color="#0284c7" />
                  )}
                  <TextInput
                    style={styles.pillInput}
                    placeholder="+356 9956 2130 or email@example.com"
                    placeholderTextColor="#94a3b8"
                    value={contact}
                    onChangeText={setContact}
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.pillInputWrap}>
                  <Lock size={16} color="#94a3b8" />
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Password (leave blank for Demo OTP)"
                    placeholderTextColor="#94a3b8"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                    {showPassword ? (
                      <EyeOff size={16} color="#64748b" />
                    ) : (
                      <Eye size={16} color="#64748b" />
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.keepRow}>
                  <TouchableOpacity
                    style={styles.checkRow}
                    onPress={() => setKeepSignedIn((p) => !p)}
                  >
                    <View style={[styles.checkbox, keepSignedIn && styles.checkboxChecked]}>
                      {keepSignedIn && <Check size={12} color="#fff" />}
                    </View>
                    <Text style={styles.checkText}>Keep me signed in</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setShowForgotHelp((v) => !v)}>
                    <Text style={styles.linkText}>Forgot Password?</Text>
                  </TouchableOpacity>
                </View>

                {showForgotHelp && (
                  <View style={styles.demoNote}>
                    <Text style={styles.demoNoteText}>
                      Leave password empty and tap Log In to receive Demo OTP (1234).
                    </Text>
                  </View>
                )}

                <View style={styles.termsRow}>
                  <TouchableOpacity
                    style={[styles.checkbox, agreedTerms && styles.checkboxChecked]}
                    onPress={() => setAgreedTerms((p) => !p)}
                  >
                    {agreedTerms && <Check size={12} color="#fff" />}
                  </TouchableOpacity>
                  <Text style={styles.checkText}>I agree to </Text>
                  <TouchableOpacity onPress={() => setShowTermsModal(true)}>
                    <Text style={styles.linkText}>Terms &amp; Conditions</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.primaryPillBtn}
                  onPress={handlePrimarySubmit}
                  disabled={loading}
                >
                  <Sparkles size={16} color="#fff" />
                  <Text style={styles.primaryBtnText}>
                    {loading
                      ? 'Please wait...'
                      : authMode === 'signup'
                      ? 'Sign Up'
                      : 'Log In'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.orDivider}>
                  <View style={styles.orLine} />
                  <Text style={styles.orText}>Or continue with</Text>
                  <View style={styles.orLine} />
                </View>

                <View style={styles.socialRow}>
                  <TouchableOpacity
                    style={styles.socialBtn}
                    onPress={() => handleSocialQuick('Google')}
                  >
                    <Text style={styles.socialText}>G  Google</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.socialBtn}
                    onPress={() => handleSocialQuick('Apple')}
                  >
                    <Text style={styles.socialText}>  Apple</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.switchFooter}>
                  <Text style={styles.switchHint}>
                    {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setAuthMode(authMode === 'login' ? 'signup' : 'login');
                      setError('');
                    }}
                  >
                    <Text style={styles.linkText}>
                      {authMode === 'login' ? 'Sign Up' : 'Log In'}
                    </Text>
                  </TouchableOpacity>
                </View>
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

                <TouchableOpacity
                  style={styles.primaryPillBtn}
                  onPress={handleVerifyOtp}
                  disabled={loading}
                >
                  <Text style={styles.primaryBtnText}>
                    {loading ? 'Verifying...' : 'Verify & Enter zu online'}
                  </Text>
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
                <Text style={styles.modalTitle}>Terms &amp; Conditions</Text>
              </View>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 280 }}>
              {terms.length > 0 ? (
                terms.map((t) => (
                  <View key={t.id} style={{ marginBottom: 12 }}>
                    <Text style={{ fontWeight: '800', color: '#0f172a', marginBottom: 3 }}>
                      {t.title}
                    </Text>
                    <Text style={styles.termsText}>{t.content}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.termsText}>
                  1. Orders are fulfilled by local partner restaurants and riders in Malta.{'\n\n'}
                  2. Delivery fees and estimated times depend on your selected delivery zone.{'\n\n'}
                  3. Wallet credits &amp; promotional coupons apply only to eligible orders.{'\n\n'}
                  4. By continuing, you agree to receive live order status updates.
                </Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={[styles.primaryPillBtn, { marginTop: 14 }]}
              onPress={() => {
                setAgreedTerms(true);
                setShowTermsModal(false);
              }}
            >
              <Text style={styles.primaryBtnText}>Accept &amp; Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  scroll: { flexGrow: 1, paddingBottom: 32, paddingHorizontal: 16, paddingTop: 12 },
  heroCardWrap: { marginBottom: 18 },
  heroCard: {
    backgroundColor: '#0284c7',
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#0284c7',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  heroBrand: { color: '#fff', fontSize: 26, fontWeight: '900', marginBottom: 6 },
  heroHeadline: { color: '#e0f2fe', fontSize: 13.5, lineHeight: 19, fontWeight: '600', marginBottom: 12 },
  etaPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  etaPillText: { color: '#0369a1', fontWeight: '800', fontSize: 11.5 },
  riderCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  welcomeTitle: { fontSize: 24, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
  welcomeSub: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: '#dc2626', fontSize: 12, fontWeight: '700' },
  pillInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#bae6fd',
    borderRadius: 999,
    paddingHorizontal: 16,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
  },
  pillInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#0f172a', fontWeight: '600' },
  keepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 2,
  },
  termsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  checkboxChecked: { backgroundColor: '#10b981', borderColor: '#10b981' },
  checkText: { fontSize: 13, color: '#475569' },
  linkText: { fontSize: 13, fontWeight: '800', color: '#0284c7' },
  demoNote: {
    backgroundColor: '#f0f9ff',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  demoNoteText: { color: '#0369a1', fontSize: 12, fontWeight: '600' },
  primaryPillBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  orDivider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: '#e2e8f0' },
  orText: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  socialRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  socialBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  socialText: { fontWeight: '800', fontSize: 13.5, color: '#0f172a' },
  switchFooter: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  switchHint: { fontSize: 13, color: '#64748b' },
  otpInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f0f9ff',
    padding: 12,
    borderRadius: 14,
    marginBottom: 14,
  },
  otpInfoTitle: { fontWeight: '800', color: '#0f172a', fontSize: 14 },
  otpInfoSub: { fontSize: 12, color: '#0369a1', marginTop: 2 },
  otpInput: {
    borderWidth: 1.5,
    borderColor: '#0284c7',
    borderRadius: 14,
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
