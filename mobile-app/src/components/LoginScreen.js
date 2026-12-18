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

function DeliveryRiderSvg() {
  return (
    <Svg width={118} height={110} viewBox="0 0 120 110" fill="none">
      {/* Ground shadow */}
      <Ellipse cx="62" cy="96" rx="38" ry="6" fill="rgba(0,0,0,0.18)" />
      {/* Rear delivery box */}
      <Rect x="16" y="48" width="22" height="20" rx="4" fill="#3B5B1E" stroke="#A3E635" strokeWidth="1.5" />
      <Path d="M22 55h10M22 60h6" stroke="#BEF264" strokeWidth="2" strokeLinecap="round" />
      {/* Wheels */}
      <Circle cx="34" cy="84" r="11" fill="#1F2937" />
      <Circle cx="34" cy="84" r="5" fill="#9CA3AF" />
      <Circle cx="86" cy="84" r="11" fill="#1F2937" />
      <Circle cx="86" cy="84" r="5" fill="#9CA3AF" />
      {/* Scooter Body */}
      <Path
        d="M28 78 C32 66, 52 66, 62 76 L78 76 C84 68, 92 70, 92 80 L76 84 L32 84 Z"
        fill="#65A30D"
      />
      <Path d="M74 46 L82 74" stroke="#4D7C0F" strokeWidth="5" strokeLinecap="round" />
      <Rect x="68" y="42" width="12" height="5" rx="2.5" fill="#1F2937" />
      {/* Rider Legs & Torso */}
      <Path d="M48 64 L54 78 L64 78" stroke="#1E3A1E" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M44 42 C44 35, 60 35, 62 46 L58 66 L44 66 Z" fill="#84CC16" />
      {/* Rider Arm waving / holding phone */}
      <Path d="M58 46 L76 46" stroke="#84CC16" strokeWidth="6" strokeLinecap="round" />
      <Path d="M46 46 L34 38" stroke="#84CC16" strokeWidth="5.5" strokeLinecap="round" />
      <Rect x="27" y="29" width="9" height="14" rx="2" fill="#FFFFFF" stroke="#1F2937" strokeWidth="1.5" />
      <Circle cx="31.5" cy="36" r="2" fill="#65A30D" />
      {/* Head & Helmet */}
      <Circle cx="54" cy="28" r="10" fill="#FDBA74" />
      <Path d="M43 27 C43 16, 65 16, 65 27 Z" fill="#3F6212" />
      <Rect x="44" y="24" width="21" height="4" rx="2" fill="#A3E635" />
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

export default function LoginScreen({ onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login');
  const [contact, setContact] = useState('test@zuonline.com');
  const [password, setPassword] = useState('test1234');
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
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      setContact('test@zuonline.com');
      setPassword('test1234');
      let resolvedUser = null;
      try {
        const res = await mobileApi.auth.loginPassword('test@zuonline.com', 'test1234');
        if (res?.user) resolvedUser = { ...res.user, keepSignedIn: true };
      } catch {
        // Offline/unreachable backend fallback
      }
      setLoading(false);
      await onLoginSuccess(resolvedUser || buildTempDemoUser('test@zuonline.com'));
    } catch {
      setLoading(false);
    }
  };

  const handlePrimarySubmit = async () => {
    if (loading) return;
    setError('');
    const trimmed = contact.trim();
    if (!trimmed || trimmed.length < 5) {
      setError('Please enter a valid email or phone number.');
      return;
    }
    if (authMode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (authMode === 'signup' && !agreedTerms) {
      setError('Please agree to Terms & Conditions.');
      return;
    }

    const isTempCred =
      (trimmed.toLowerCase() === 'test@zuonline.com' || trimmed === '9999999999') &&
      password.trim() === 'test1234';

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
          setError(msg || 'Invalid credentials. Try test@zuonline.com / test1234.');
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
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAF5" />
      {/* Subtle decorative green ambient blobs matching screenshot */}
      <View style={styles.blobTopRight} pointerEvents="none" />
      <View style={styles.blobBottomRight} pointerEvents="none" />

      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Olive-Green Illustrated Hero Card matching screenshot */}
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
                    <User size={19} color={focusedField === 'name' ? '#4D7C1F' : '#94A3B8'} />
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
                  <Mail size={19} color={focusedField === 'contact' ? '#4D7C1F' : '#94A3B8'} />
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
                  <Lock size={19} color={focusedField === 'password' ? '#4D7C1F' : '#94A3B8'} />
                  <TextInput
                    style={styles.input}
                    placeholder="Password (leave empty for OTP)"
                    placeholderTextColor="#94A3B8"
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField('password')}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((s) => !s)} hitSlop={8}>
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
                    onPress={() => setKeepSignedIn((v) => !v)}
                  >
                    <View style={[styles.checkbox, Boolean(keepSignedIn) && styles.checkboxChecked]}>
                      {Boolean(keepSignedIn) && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    <Text style={styles.optionLabel}>Keep me signed in</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setStep('verify')}>
                    <Text style={styles.forgotLink}>Use OTP instead?</Text>
                  </TouchableOpacity>
                </View>

                {authMode === 'signup' && (
                  <TouchableOpacity
                    style={[styles.checkRow, { marginBottom: 14 }]}
                    onPress={() => setAgreedTerms((v) => !v)}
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

                <TouchableOpacity
                  style={styles.tempPill}
                  onPress={handleInstantTestLogin}
                  disabled={loading}
                >
                  <Text style={styles.tempPillTitle}>⚡ Quick Test Login (No OTP)</Text>
                  <Text style={styles.tempPillSub}>ID: test@zuonline.com • Pass: test1234</Text>
                </TouchableOpacity>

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
  screenBg: { flex: 1, backgroundColor: '#F8FAF5', position: 'relative' },
  blobTopRight: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(132, 204, 22, 0.14)',
  },
  blobBottomRight: {
    position: 'absolute',
    bottom: -30,
    right: -20,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(132, 204, 22, 0.16)',
  },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#486E24',
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 18,
    marginBottom: 22,
    elevation: 6,
    shadowColor: '#365314',
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  heroLeft: { flex: 1 },
  brandWordmark: { fontSize: 28, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6 },
  brandDotAccent: { color: '#A3E635' },
  heroTagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ECFCCB',
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  heroPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  heroPillText: { fontSize: 10.5, fontWeight: '800', color: '#3F6212' },
  heroRight: { width: 114, alignItems: 'center', justifyContent: 'center' },

  formWrap: { flex: 1 },
  welcomeTitle: {
    fontSize: 25,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  welcomeSub: {
    fontSize: 13.5,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 22,
  },

  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  errorText: { color: '#DC2626', fontSize: 12.5, fontWeight: '700', textAlign: 'center' },

  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F1F4EE',
    borderWidth: 1.5,
    borderColor: '#E5EAD9',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 12,
  },
  inputBoxFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: '#558B2F',
  },
  input: { flex: 1, fontSize: 14.5, color: '#111827', fontWeight: '600' },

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
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: { backgroundColor: '#558B2F', borderColor: '#558B2F' },
  optionLabel: { fontSize: 13, color: '#374151', fontWeight: '600' },
  forgotLink: { fontSize: 13, color: '#4D7C1F', fontWeight: '800' },
  greenInline: { color: '#4D7C1F', fontWeight: '800' },

  loginBtn: {
    backgroundColor: 'rgba(82, 128, 36, 0.90)',
    borderRadius: 999,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.3,
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: 'rgba(163, 230, 53, 0.42)',
    elevation: 6,
    shadowColor: '#3F6212',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.26,
    shadowRadius: 12,
  },
  loginBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },

  tempPill: {
    marginTop: 12,
    backgroundColor: '#ECFCCB',
    borderWidth: 1,
    borderColor: '#BEF264',
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  tempPillTitle: { fontSize: 12.5, fontWeight: '900', color: '#3F6212' },
  tempPillSub: { fontSize: 11, fontWeight: '700', color: '#4D7C0F', marginTop: 1 },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerText: { marginHorizontal: 12, fontSize: 12.5, color: '#6B7280', fontWeight: '600' },

  socialRow: { flexDirection: 'row', gap: 12, marginBottom: 22 },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.84)',
    borderWidth: 1.2,
    borderTopColor: 'rgba(255, 255, 255, 0.98)',
    borderColor: 'rgba(203, 213, 225, 0.65)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  socialBtnText: { fontSize: 14.5, fontWeight: '700', color: '#111827' },

  footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerMuted: { fontSize: 13.5, color: '#6B7280', fontWeight: '600' },
  footerLink: { fontSize: 13.5, color: '#4D7C1F', fontWeight: '900' },

  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 20 },
  otpBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#558B2F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpInput: { fontSize: 22, fontWeight: '800', color: '#111827', textAlign: 'center', width: '100%' },
});
