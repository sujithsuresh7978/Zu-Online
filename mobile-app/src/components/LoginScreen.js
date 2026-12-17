import React, { useState, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  StatusBar,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  Chrome,
  Apple,
  Sparkles,
} from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { mobileApi } from '../services/api';
import { resolveImageSource } from '../utils/images';
import { lightTheme } from '../theme';

export default function LoginScreen({ onLoginSuccess }) {
  const { banners = [], terms = [] } = useApp();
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
  const slideAnim = useRef(new Animated.Value(0)).current;
  const otpRefs = useRef([]);

  const activeBanner = banners.find((b) => b.isActive !== false) || {
    image: '/images/cat-food-cutout.jpg',
    title: 'zu online.',
    subtitle: 'Hot meals, fresh groceries & everything right at your door.',
  };

  const theme = lightTheme;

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

  const handleInstantTestLogin = async () => {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      setContact('test@zuonline.com');
      setPassword('test1234');
      try {
        const res = await mobileApi.auth.loginPassword('test@zuonline.com', 'test1234');
        if (res?.user) {
          await onLoginSuccess({ ...res.user, keepSignedIn: true });
          return;
        }
      } catch {
        // Offline or unreachable backend: fall back immediately to temp test user
      }
      await onLoginSuccess(buildTempDemoUser('test@zuonline.com'));
    } finally {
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
        // Network / offline timeout on login or signup: complete local session immediately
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
      const trimmed = contact.trim();
      const isEmail = trimmed.includes('@');
      const demoUser = {
        id: `cust-${Date.now()}`,
        name: fullName.trim() || (isEmail ? trimmed.split('@')[0] : 'Zu Customer'),
        contact: trimmed,
        method: isEmail ? 'email' : 'phone',
        phone: !isEmail ? trimmed : '',
        email: isEmail ? trimmed : '',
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
      await completeSession(demoUser);
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialQuick = async (provider) => {
    setLoading(true);
    try {
      await completeSession({ id: `soc-${Date.now()}`, name: `${provider} User` });
    } catch (err) {
      setError('Social login failed.');
    } finally {
      setLoading(false);
    }
  };

  const otpDigits = enteredOtp.split('');
  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <Animated.View style={[styles.scrollWrapper, { transform: [{ translateY: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}>
            <ScrollView
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.heroWrapper}>
                <View style={styles.bannerCard}>
                  <Image
                    source={resolveImageSource(activeBanner.image)}
                    style={styles.bannerImg}
                    resizeMode="cover"
                  />
                  <View style={styles.bannerOverlay}>
                    <View style={styles.bannerTopRow}>
                      <Sparkles size={18} color="#fff" style={styles.sparkleIcon} />
                      <Text style={styles.bannerTitle}>{activeBanner.title || 'zu online.'}</Text>
                    </View>
                    <Text style={styles.bannerSub}>{activeBanner.subtitle || 'Hot meals, right at your door.'}</Text>
                    <View style={styles.bannerBadge}>
                      <Text style={styles.bannerBadgeText}>Avg. 18 min • live kitchens</Text>
                    </View>
                  </View>
                </View>
              </View>
              {step === 'input' ? (
                <>
                  <View style={styles.content}>
                    <Text style={styles.welcomeTitle}>
                      {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                    </Text>
                    <Text style={styles.welcomeSub}>
                      {authMode === 'login'
                        ? 'Sign in to continue your food journey.'
                        : 'Join us for the best food experience.'}
                    </Text>

                    {!!error && (
                      <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{error}</Text>
                      </View>
                    )}

                    {authMode === 'signup' && (
                      <View style={styles.inputGroup}>
                        <User size={20} color={theme.accent} style={styles.inputIcon} />
                        <TextInput
                          style={styles.input}
                          placeholder="Full Name"
                          placeholderTextColor={theme.textMuted}
                          value={fullName}
                          onChangeText={setFullName}
                          autoCapitalize="words"
                        />
                      </View>
                    )}
                    <View style={styles.inputGroup}>
                      <Mail size={20} color={theme.accent} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="you@example.com"
                        placeholderTextColor={theme.textMuted}
                        value={contact}
                        onChangeText={setContact}
                        autoCapitalize="none"
                        keyboardType="email-address"
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Lock size={20} color={theme.accent} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="••••••••"
                        placeholderTextColor={theme.textMuted}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                      />
                      <TouchableOpacity
                        style={styles.inputToggle}
                        onPress={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff size={20} color={theme.textMuted} />
                        ) : (
                          <Eye size={20} color={theme.textMuted} />
                        )}
                      </TouchableOpacity>
                    </View>
                    <View style={styles.optionsRow}>
                      <TouchableOpacity style={styles.checkRow} onPress={() => setKeepSignedIn(!keepSignedIn)}>
                        <View style={[styles.checkbox, keepSignedIn && styles.checkboxActive]}>
                          {keepSignedIn && <Check size={14} color="#fff" strokeWidth={3} />}
                        </View>
                        <Text style={styles.optionText}>Keep me signed in</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.forgotWrapper}>
                        <Text style={styles.forgotText}>Forgot Password?</Text>
                      </TouchableOpacity>
                    </View>

                    {authMode === 'signup' && (
                      <View style={styles.termsRow}>
                        <TouchableOpacity style={styles.termsCheckRow} onPress={() => setAgreedTerms(!agreedTerms)}>
                          <View style={[styles.checkbox, agreedTerms && styles.checkboxActive]}>
                            {agreedTerms && <Check size={14} color="#fff" strokeWidth={3} />}
                          </View>
                          <Text style={styles.optionText}>
                            I agree to the{' '}
                            <Text style={styles.termsLink}>Terms & Conditions</Text>
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    <TouchableOpacity
                      style={[styles.mainBtn, loading && { opacity: 0.7 }]}
                      onPress={handlePrimarySubmit}
                      disabled={loading}
                      activeOpacity={0.85}
                    >
                      <View style={styles.btnContent}>
                        {loading ? (
                          <Animated.View style={styles.spinner}>
                            <Text style={styles.spinnerText}>⟳</Text>
                          </Animated.View>
                        ) : null}
                        <Text style={styles.mainBtnText}>
                          {loading ? 'Signing in...' : authMode === 'login' ? 'Log In' : 'Sign Up'}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.tempCredBox}
                      onPress={handleInstantTestLogin}
                      disabled={loading}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.tempCredTitle}>⚡ Quick Test Login (No OTP Required)</Text>
                      <Text style={styles.tempCredSub}>
                        ID: test@zuonline.com • Pass: test1234 (Tap to enter)
                      </Text>
                    </TouchableOpacity>

                    <View style={styles.divider}>
                      <View style={styles.line} />
                      <Text style={styles.dividerText}>Or continue with</Text>
                      <View style={styles.line} />
                    </View>

                    <View style={styles.socialRow}>
                      <TouchableOpacity style={styles.socialBtn} onPress={() => handleSocialQuick('Google')}>
                        <Chrome size={22} color="#0f172a" />
                        <Text style={styles.socialBtnText}>Google</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.socialBtn} onPress={() => handleSocialQuick('Apple')}>
                        <Apple size={22} color="#0f172a" />
                        <Text style={styles.socialBtnText}>Apple</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.footer}>
                      <Text style={styles.footerText}>
                        {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                      </Text>
                      <TouchableOpacity
                        style={styles.footerLinkWrapper}
                        onPress={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                      >
                        <Text style={styles.footerLink}>
                          {authMode === 'login' ? 'Sign Up' : 'Log In'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              ) : step === 'verify' ? (
                <View style={styles.content}>
                  <Text style={styles.welcomeTitle}>Verify Code</Text>
                  <Text style={styles.welcomeSub}>
                    We sent a 4-digit code to {contact}. Enter it below.
                  </Text>

                  <View style={styles.otpContainer}>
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
                            const arr = [otpDigits[0] || '', otpDigits[1] || '', otpDigits[2] || '', otpDigits[3] || ''];
                            arr[i] = val;
                            setEnteredOtp(arr.join(''));
                            if (val && i < 3) otpRefs.current[i + 1]?.focus?.();
                          }}
                          maxLength={1}
                          keyboardType="numeric"
                          autoCapitalize="none"
                          autoFocus={i === 0}
                        />
                      </View>
                    ))}
                  </View>

                  <View style={styles.otpHint}>
                    <Text style={{ color: lightTheme.textSecondary, fontSize: 13, marginBottom: 6 }}>
                      Demo OTP is <Text style={{ fontWeight: '900', color: '#0f172a' }}>1234</Text>
                    </Text>
                    <TouchableOpacity onPress={() => setEnteredOtp('1234')}>
                      <Text style={styles.otpResend}>Tap to Auto-Fill 1234</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity style={styles.mainBtn} onPress={handleVerifyOtp} activeOpacity={0.85}>
                    <Text style={styles.mainBtnText}>{loading ? 'Verifying...' : 'Verify & Continue'}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.content}>
                  <View style={styles.successIcon}>
                    <Check size={48} color="#fff" strokeWidth={4} />
                  </View>
                  <Text style={styles.welcomeTitle}>Welcome to zu online!</Text>
                  <Text style={styles.welcomeSub}>You're all set. Let's get you some great food.</Text>
                  <TouchableOpacity style={styles.mainBtn} onPress={() => setStep('input')} activeOpacity={0.85}>
                    <Text style={styles.mainBtnText}>Enter App</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: lightTheme.bg,
  },
  safe: {
    flex: 1,
  },
  scrollWrapper: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  heroWrapper: {
    paddingHorizontal: 24,
    paddingTop: 8,
    marginBottom: 24,
  },
  bannerCard: {
    height: 200,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: lightTheme.accent,
    elevation: 12,
    shadowColor: lightTheme.accent,
    shadowOpacity: 0.35,
    shadowRadius: 24,
  },
  bannerImg: {
    width: '100%',
    height: '100%',
    opacity: 0.55,
  },
  bannerOverlay: {
    position: 'absolute',
    inset: 0,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.35)',
  },
  bannerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleIcon: {
    marginTop: 2,
  },
  bannerTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
    marginTop: 4,
  },
  bannerSub: {
    fontSize: 15,
    color: '#e0f2fe',
    fontWeight: '700',
    marginTop: 6,
    maxWidth: '75%',
    lineHeight: 22,
  },
  bannerBadge: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 16,
  },
  bannerBadgeText: {
    color: '#0369a1',
    fontSize: 12,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 24,
  },
  welcomeTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: lightTheme.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  welcomeSub: {
    fontSize: 15,
    color: lightTheme.textSecondary,
    textAlign: 'center',
    marginBottom: 30,
    fontWeight: '600',
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: lightTheme.glassBg,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: lightTheme.glassBorder,
    paddingHorizontal: 16,
    marginBottom: 14,
    height: 56,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: lightTheme.text,
    fontWeight: '600',
  },
  inputToggle: {
    padding: 4,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: lightTheme.border,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxActive: {
    backgroundColor: lightTheme.accent,
    borderColor: lightTheme.accent,
  },
  optionText: {
    fontSize: 14,
    color: lightTheme.textSecondary,
    fontWeight: '700',
  },
  forgotText: {
    fontSize: 14,
    color: lightTheme.accent,
    fontWeight: '800',
  },
  forgotWrapper: {
    paddingVertical: 4,
  },
  termsRow: {
    marginBottom: 26,
  },
  termsCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  termsLink: {
    color: lightTheme.accentLight,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  mainBtn: {
    backgroundColor: lightTheme.accent,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: lightTheme.accent,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 24,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  spinner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
  mainBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 30,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: lightTheme.border,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 13,
    color: lightTheme.textMuted,
    fontWeight: '700',
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 30,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 16,
    backgroundColor: lightTheme.glassBg,
    borderWidth: 1.5,
    borderColor: lightTheme.glassBorder,
    gap: 10,
  },
  socialBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: lightTheme.text,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  footerText: {
    fontSize: 14,
    color: lightTheme.textSecondary,
    fontWeight: '600',
  },
  footerLinkWrapper: {
    marginLeft: 4,
  },
  footerLink: {
    fontSize: 14,
    color: lightTheme.accent,
    fontWeight: '900',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 14,
    borderRadius: 14,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  errorText: {
    color: lightTheme.error,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 24,
  },
  otpBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: lightTheme.glassBg,
    borderWidth: 1.5,
    borderColor: lightTheme.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpInput: {
    fontSize: 22,
    color: lightTheme.text,
    fontWeight: '800',
    textAlign: 'center',
    width: '100%',
  },
  otpHint: {
    alignItems: 'center',
    marginBottom: 28,
  },
  otpResend: {
    color: lightTheme.accent,
    fontWeight: '800',
    fontSize: 14,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
    shadowColor: '#22C55E',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  tempCredBox: {
    marginTop: 14,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  tempCredTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#c2410c',
  },
  tempCredSub: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#9a3412',
    marginTop: 2,
  },
});