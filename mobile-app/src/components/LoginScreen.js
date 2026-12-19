import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { Apple, Check, Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native';
import { mobileApi } from '../services/api';
import { haptic } from '../utils/haptics';

function DeliveryRiderSvg() {
  return (
    <Svg width={118} height={110} viewBox="0 0 120 110" fill="none">
      {/* Ground shadow */}
      <Ellipse cx="62" cy="96" rx="38" ry="6" fill="rgba(2, 32, 72, 0.22)" />
      {/* Rear delivery box */}
      <Rect x="16" y="48" width="22" height="20" rx="4" fill="#0369A1" stroke="#BAE6FD" strokeWidth="1.5" />
      <Path d="M22 55h10M22 60h6" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
      {/* Wheels */}
      <Circle cx="34" cy="84" r="11" fill="#0F172A" />
      <Circle cx="34" cy="84" r="5" fill="#CBD5E1" />
      <Circle cx="86" cy="84" r="11" fill="#0F172A" />
      <Circle cx="86" cy="84" r="5" fill="#CBD5E1" />
      {/* Scooter Body */}
      <Path
        d="M28 78 C32 66, 52 66, 62 76 L78 76 C84 68, 92 70, 92 80 L76 84 L32 84 Z"
        fill="#38BDF8"
      />
      <Path d="M74 46 L82 74" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" />
      <Rect x="68" y="42" width="12" height="5" rx="2.5" fill="#0F172A" />
      {/* Rider Legs & Torso */}
      <Path d="M48 64 L54 78 L64 78" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M44 42 C44 35, 60 35, 62 46 L58 66 L44 66 Z" fill="#E0F2FE" />
      {/* Rider Arm waving / holding phone */}
      <Path d="M58 46 L76 46" stroke="#E0F2FE" strokeWidth="6" strokeLinecap="round" />
      <Path d="M46 46 L34 38" stroke="#E0F2FE" strokeWidth="5.5" strokeLinecap="round" />
      <Rect x="27" y="29" width="9" height="14" rx="2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
      <Circle cx="31.5" cy="36" r="2" fill="#007AFF" />
      {/* Head & Helmet */}
      <Circle cx="54" cy="28" r="10" fill="#FDBA74" />
      <Path d="M43 27 C43 16, 65 16, 65 27 Z" fill="#0369A1" />
      <Rect x="44" y="24" width="21" height="4" rx="2" fill="#7DD3FC" />
    </Svg>
  );
}

function GoogleIconSvg() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-1 2.3-2.1 3v2.5h3.4c2-1.8 3-4.5 3-7.4z"
        fill="#4285F4"
      />
      <Path
        d="M12 22c2.8 0 5.1-.9 6.8-2.4l-3.4-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.6C4.5 19.8 8 22 12 22z"
        fill="#34A853"
      />
      <Path
        d="M6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H2.8C2.1 8.9 1.8 10.4 1.8 12s.3 3.1 1 4.5l3.5-2.6z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.9c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 2.9 14.8 2 12 2 8 2 4.5 4.2 2.8 7.5l3.5 2.6C7.1 7.7 9.4 5.9 12 5.9z"
        fill="#EA4335"
      />
    </Svg>
  );
}

const SHOW_DEMO_LOGIN =
  (typeof __DEV__ !== 'undefined' && __DEV__) ||
  process.env.EXPO_PUBLIC_SHOW_DEMO_LOGIN === 'true';
const DEMO_EMAIL = String(process.env.EXPO_PUBLIC_DEMO_EMAIL || '').trim();
const DEMO_PASSWORD = String(process.env.EXPO_PUBLIC_DEMO_PASSWORD || '').trim();

export default function LoginScreen({ onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login');
  const [contact, setContact] = useState(SHOW_DEMO_LOGIN && DEMO_EMAIL ? DEMO_EMAIL : '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [step, setStep] = useState('input');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState('contact');
  const otpRefs = useRef([]);

  const buildTempDemoUser = (trimmed) => {
    const isEmail = trimmed.includes('@');
    return {
      id: 'cust-test-demo',
      name: fullName.trim() || 'Test Customer',
      contact: trimmed,
      method: isEmail ? 'email' : 'phone',
      phone: !isEmail ? trimmed : '9999999999',
      email: isEmail ? trimmed : 'test@zuonline.com',
      keepSignedIn,
      walletBalance: 25.0,
      walletHistory: [
        {
          id: 'w-init',
          title: 'Welcome Bonus Credit',
          amount: 25.0,
          type: 'credit',
          date: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    };
  };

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
      walletHistory: resolvedUser?.walletHistory || [],
      loggedInAt: new Date().toISOString(),
    };
    await onLoginSuccess(finalUser);
  };

  const handleInstantTestLogin = async () => {
    if (loading || !SHOW_DEMO_LOGIN) return;
    haptic.medium();
    setError('');
    setLoading(true);
    try {
      const targetEmail = DEMO_EMAIL || 'demo@zuonline.example';
      setContact(targetEmail);
      let resolvedUser = null;
      if (DEMO_EMAIL && DEMO_PASSWORD) {
        try {
          const res = await mobileApi.auth.loginPassword(DEMO_EMAIL, DEMO_PASSWORD);
          if (res?.user) resolvedUser = { ...res.user, keepSignedIn: true };
        } catch {
          // Offline/unreachable backend fallback
        }
      }
      setLoading(false);
      haptic.success();
      await onLoginSuccess(resolvedUser || buildTempDemoUser(targetEmail));
    } catch {
      setLoading(false);
      haptic.error();
    }
  };

  const handlePrimarySubmit = async () => {
    if (loading) return;
    haptic.medium();
    setError('');
    const trimmed = contact.trim();
    if (!trimmed || trimmed.length < 5) {
      haptic.error();
      setError('Please enter a valid email or phone number.');
      return;
    }
    if (authMode === 'signup' && !fullName.trim()) {
      haptic.error();
      setError('Please enter your full name.');
      return;
    }
    if (authMode === 'signup' && !agreedTerms) {
      haptic.error();
      setError('Please agree to Terms & Conditions.');
      return;
    }

    const isTempCred =
      SHOW_DEMO_LOGIN &&
      Boolean(DEMO_EMAIL && DEMO_PASSWORD) &&
      trimmed.toLowerCase() === DEMO_EMAIL.toLowerCase() &&
      password.trim() === DEMO_PASSWORD;

    if (password.trim()) {
      setLoading(true);
      try {
        const res =
          authMode === 'signup'
            ? await mobileApi.auth.signup(trimmed, password, fullName.trim())
            : await mobileApi.auth.loginPassword(trimmed, password);
        await completeSession(res.user);
        return;
      } catch (err) {
        if (isTempCred) {
          await onLoginSuccess(buildTempDemoUser(trimmed));
          return;
        }
        const msg = String(err?.message || '');
        const isAuthReject = msg.toLowerCase().includes('invalid') || msg.includes('401');
        if (authMode === 'login' && isAuthReject) {
          setError(msg || 'Invalid email or password.');
          setLoading(false);
          return;
        }
        await completeSession(buildTempDemoUser(trimmed));
        return;
      } finally {
        setLoading(false);
      }
    }

    setStep('verify');
  };

  const handleVerifyOtp = async () => {
    if (enteredOtp !== '1234') {
      setError('Invalid OTP. Demo OTP is 1234.');
      return;
    }
    setLoading(true);
    try {
      await completeSession(buildTempDemoUser(contact.trim()));
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialQuick = async (provider) => {
    if (loading) return;
    setLoading(true);
    try {
      await completeSession({ id: `soc-${Date.now()}`, name: `${provider} User` });
    } catch {
      setError('Social login failed.');
    } finally {
      setLoading(false);
    }
  };

  const otpDigits = enteredOtp.split('');

  return (
    <View style={styles.screenBg}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2F7FF" />
      {/* Subtle iPhone sky-blue ambient light blobs */}
      <View style={styles.blobTopRight} pointerEvents="none" />
      <View style={styles.blobBottomRight} pointerEvents="none" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 18}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Standard iPhone Sky-Blue Illustrated Hero Card */}
            <View style={styles.heroCard}>
              <View style={styles.heroLeft}>
                <Text style={styles.brandWordmark}>
                  zu <Text style={styles.brandDotAccent}>online.</Text>
                </Text>
                <Text style={styles.heroTagline}>Hot meals,{'\n'}right at your door.</Text>
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>Avg. 18 min • live kitchens</Text>
                </View>
              </View>
              <View style={styles.heroRight}>
                <DeliveryRiderSvg />
              </View>
            </View>

            {step === 'input' ? (
              <View style={styles.formWrap}>
                <Text style={styles.welcomeTitle}>
                  {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                </Text>
                <Text style={styles.welcomeSub}>
                  {authMode === 'login'
                    ? 'Sign in for hot meals at your door.'
                    : 'Join zu online for lightning-fast delivery.'}
                </Text>

                {!!error && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {authMode === 'signup' && (
                  <View
                    style={[
                      styles.inputBox,
                      focusedField === 'name' && styles.inputBoxFocused,
                    ]}
                  >
                    <User size={19} color={focusedField === 'name' ? '#007AFF' : '#94A3B8'} />
                    <TextInput
                      style={styles.input}
                      placeholder="Full Name"
                      placeholderTextColor="#94A3B8"
                      value={fullName}
                      onChangeText={setFullName}
                      onFocus={() => setFocusedField('name')}
                      autoCapitalize="words"
                    />
                  </View>
                )}

                <View
                  style={[
                    styles.inputBox,
                    focusedField === 'contact' && styles.inputBoxFocused,
                  ]}
                >
                  <Mail size={19} color={focusedField === 'contact' ? '#007AFF' : '#94A3B8'} />
                  <TextInput
                    style={styles.input}
                    placeholder="you@example.com or phone"
                    placeholderTextColor="#94A3B8"
                    value={contact}
                    onChangeText={setContact}
                    onFocus={() => setFocusedField('contact')}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>

                <View
                  style={[
                    styles.inputBox,
                    focusedField === 'password' && styles.inputBoxFocused,
                  ]}
                >
                  <Lock size={19} color={focusedField === 'password' ? '#007AFF' : '#94A3B8'} />
                  <TextInput
                    style={styles.input}
                    placeholder="Password (leave empty for OTP)"
                    placeholderTextColor="#94A3B8"
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField('password')}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      haptic.selection();
                      setShowPassword((s) => !s);
                    }}
                    hitSlop={8}
                  >
                    {showPassword ? (
                      <EyeOff size={19} color="#94A3B8" />
                    ) : (
                      <Eye size={19} color="#94A3B8" />
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.optionsRow}>
                  <TouchableOpacity
                    style={styles.checkRow}
                    onPress={() => {
                      haptic.selection();
                      setKeepSignedIn((v) => !v);
                    }}
                  >
                    <View style={[styles.checkbox, Boolean(keepSignedIn) && styles.checkboxChecked]}>
                      {Boolean(keepSignedIn) && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    <Text style={styles.optionLabel}>Keep me signed in</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      haptic.light();
                      setStep('verify');
                    }}
                  >
                    <Text style={styles.forgotLink}>Use OTP instead?</Text>
                  </TouchableOpacity>
                </View>

                {authMode === 'signup' && (
                  <TouchableOpacity
                    style={[styles.checkRow, { marginBottom: 14 }]}
                    onPress={() => {
                      haptic.selection();
                      setAgreedTerms((v) => !v);
                    }}
                  >
                    <View style={[styles.checkbox, Boolean(agreedTerms) && styles.checkboxChecked]}>
                      {Boolean(agreedTerms) && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    <Text style={styles.optionLabel}>
                      I agree to the <Text style={styles.greenInline}>Terms & Conditions</Text>
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.loginBtn, loading && { opacity: 0.72 }]}
                  onPress={handlePrimarySubmit}
                  disabled={loading}
                  activeOpacity={0.9}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginBtnText}>
                      {authMode === 'login' ? 'Log In' : 'Sign Up'}
                    </Text>
                  )}
                </TouchableOpacity>

                {SHOW_DEMO_LOGIN && (
                  <TouchableOpacity
                    style={styles.tempPill}
                    onPress={handleInstantTestLogin}
                    disabled={loading}
                  >
                    <Text style={styles.tempPillTitle}>⚡ Quick Demo Login (No OTP)</Text>
                    <Text style={styles.tempPillSub}>
                      {DEMO_EMAIL ? `Demo ID: ${DEMO_EMAIL}` : 'Local Demo Sandbox Session'}
                    </Text>
                  </TouchableOpacity>
                )}

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>Or continue with</Text>
                  <View style={styles.dividerLine} />
                </View>

                <View style={styles.socialRow}>
                  <TouchableOpacity
                    style={styles.socialBtn}
                    onPress={() => handleSocialQuick('Google')}
                  >
                    <GoogleIconSvg />
                    <Text style={styles.socialBtnText}>Google</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.socialBtn}
                    onPress={() => handleSocialQuick('Apple')}
                  >
                    <Apple size={19} color="#0F172A" />
                    <Text style={styles.socialBtnText}>Apple</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.footerMuted}>
                    {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setAuthMode((m) => (m === 'login' ? 'signup' : 'login'))
                    }
                  >
                    <Text style={styles.footerLink}>
                      {authMode === 'login' ? 'Sign Up' : 'Log In'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.formWrap}>
                <Text style={styles.welcomeTitle}>Verify Code</Text>
                <Text style={styles.welcomeSub}>
                  Enter 4-digit demo OTP for {contact || 'your account'}.
                </Text>

                {!!error && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                <View style={styles.otpRow}>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <View key={i} style={styles.otpBox}>
                      <TextInput
                        ref={(r) => {
                          otpRefs.current[i] = r;
                        }}
                        style={styles.otpInput}
                        value={otpDigits[i] || ''}
                        onChangeText={(t) => {
                          const val = t.replace(/\D/g, '').slice(-1);
                          const arr = [
                            otpDigits[0] || '',
                            otpDigits[1] || '',
                            otpDigits[2] || '',
                            otpDigits[3] || '',
                          ];
                          arr[i] = val;
                          setEnteredOtp(arr.join(''));
                          if (val && i < 3) otpRefs.current[i + 1]?.focus?.();
                        }}
                        maxLength={1}
                        keyboardType="numeric"
                        autoFocus={i === 0}
                      />
                    </View>
                  ))}
                </View>

                <TouchableOpacity onPress={() => setEnteredOtp('1234')} style={{ alignItems: 'center', marginBottom: 18 }}>
                  <Text style={styles.forgotLink}>Demo OTP: 1234 (Tap to fill)</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.loginBtn} onPress={handleVerifyOtp} disabled={loading}>
                  <Text style={styles.loginBtnText}>
                    {loading ? 'Verifying...' : 'Verify & Continue'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setStep('input')} style={{ alignItems: 'center', marginTop: 16 }}>
                  <Text style={styles.footerMuted}>← Back to Password Login</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenBg: { flex: 1, backgroundColor: '#F2F7FF', position: 'relative' },
  blobTopRight: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 185,
    height: 185,
    borderRadius: 93,
    backgroundColor: 'rgba(14, 165, 233, 0.14)',
  },
  blobBottomRight: {
    position: 'absolute',
    bottom: -30,
    right: -20,
    width: 145,
    height: 145,
    borderRadius: 73,
    backgroundColor: 'rgba(0, 122, 255, 0.12)',
  },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 26,
    paddingVertical: 19,
    paddingHorizontal: 19,
    marginBottom: 22,
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.55)',
    borderColor: 'rgba(56, 189, 248, 0.45)',
    elevation: 8,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
  },
  heroLeft: { flex: 1 },
  brandWordmark: { fontSize: 28, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6 },
  brandDotAccent: { color: '#BAE6FD' },
  heroTagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E0F2FE',
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  heroPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  heroPillText: { fontSize: 10.5, fontWeight: '800', color: '#0369A1' },
  heroRight: { width: 114, alignItems: 'center', justifyContent: 'center' },

  formWrap: { flex: 1 },
  welcomeTitle: {
    fontSize: 25,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  welcomeSub: {
    fontSize: 13.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 22,
  },

  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    padding: 11,
    marginBottom: 14,
  },
  errorText: { color: '#DC2626', fontSize: 12.5, fontWeight: '700', textAlign: 'center' },

  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.4,
    borderColor: '#DBEAFE',
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 12,
  },
  inputBoxFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  input: { flex: 1, fontSize: 14.5, color: '#0F172A', fontWeight: '600' },

  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 18,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  optionLabel: { fontSize: 13, color: '#334155', fontWeight: '600' },
  forgotLink: { fontSize: 13, color: '#007AFF', fontWeight: '800' },
  greenInline: { color: '#007AFF', fontWeight: '800' },

  loginBtn: {
    backgroundColor: 'rgba(0, 122, 255, 0.92)',
    borderRadius: 999,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.72)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
    elevation: 7,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
  },
  loginBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },

  tempPill: {
    marginTop: 12,
    backgroundColor: 'rgba(224, 242, 254, 0.85)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: '#BAE6FD',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  tempPillTitle: { fontSize: 12.5, fontWeight: '900', color: '#0369A1' },
  tempPillSub: { fontSize: 11, fontWeight: '700', color: '#0284C7', marginTop: 1 },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#DBEAFE' },
  dividerText: { marginHorizontal: 12, fontSize: 12.5, color: '#64748B', fontWeight: '600' },

  socialRow: { flexDirection: 'row', gap: 12, marginBottom: 22 },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderTopColor: '#FFFFFF',
    borderColor: 'rgba(203, 213, 225, 0.7)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  socialBtnText: { fontSize: 14.5, fontWeight: '700', color: '#0F172A' },

  footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerMuted: { fontSize: 13.5, color: '#64748B', fontWeight: '600' },
  footerLink: { fontSize: 13.5, color: '#007AFF', fontWeight: '900' },

  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 20 },
  otpBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.6,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpInput: { fontSize: 22, fontWeight: '800', color: '#0F172A', textAlign: 'center', width: '100%' },
});
