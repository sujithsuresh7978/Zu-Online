import React, { useState } from 'react';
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
} from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { mobileApi } from '../services/api';
import { resolveImageSource } from '../utils/images';

export default function OtpAuth({ onLoginSuccess, terms = [] }) {
  const { banners = [] } = useApp();
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [contact, setContact] = useState('shivam890@gmail.com');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);

  const [step, setStep] = useState('input'); // 'input' | 'verify'
  const [enteredOtp, setEnteredOtp] = useState('1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Take the first active banner or use a default one
  const activeBanner = banners.find(b => b.isActive !== false) || {
    image: '/images/cat-food-cutout.jpg',
    title: 'zu online.',
    subtitle: 'Hot meals, right at your door.'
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

  const handlePrimarySubmit = async () => {
    setError('');
    const trimmed = contact.trim();
    if (!trimmed || trimmed.length < 5) {
      setError('Please enter a valid phone number or email address.');
      return;
    }
    if (authMode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (password.trim()) {
      setLoading(true);
      try {
        const res = authMode === 'signup' 
          ? await mobileApi.auth.signup(trimmed, password, fullName.trim())
          : await mobileApi.auth.loginPassword(trimmed, password);
        await completeSession(res.user);
        return;
      } catch (err) {
        if (authMode === 'login') {
          setError(err.message || 'Check your password or use Demo OTP (1234).');
          setLoading(false);
          return;
        }
      } finally {
        setLoading(false);
      }
    }
    setStep('verify');
  };

  const handleSocialQuick = async (provider) => {
    await completeSession({ id: `soc-${Date.now()}`, name: `${provider} User` });
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            
            {/* Top Banner - Responsive to Admin Banners */}
            <View style={styles.heroWrapper}>
              <View style={styles.bannerCard}>
                <Image 
                  source={resolveImageSource(activeBanner.image)} 
                  style={styles.bannerImg}
                  resizeMode="cover"
                />
                <View style={styles.bannerOverlay}>
                  <Text style={styles.bannerTitle}>{activeBanner.title || 'zu online.'}</Text>
                  <Text style={styles.bannerSub}>{activeBanner.subtitle || 'Hot meals, right at your door.'}</Text>
                  <View style={styles.bannerBadge}>
                    <Text style={styles.bannerBadgeText}>Avg. 18 min • live kitchens</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.content}>
              <Text style={styles.welcomeTitle}>
                {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
              </Text>
              <Text style={styles.welcomeSub}>
                {authMode === 'login' ? 'Sign in for hot meals at your door.' : 'Join us for the best food experience.'}
              </Text>

              {!!error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {authMode === 'signup' && (
                <View style={styles.inputGroup}>
                  <User size={20} color="#0284c7" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Full Name"
                    placeholderTextColor="#94a3b8"
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Mail size={20} color="#0284c7" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="shivam890@gmail.com"
                  placeholderTextColor="#94a3b8"
                  value={contact}
                  onChangeText={setContact}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Lock size={20} color="#0284c7" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#94a3b8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={20} color="#94a3b8" /> : <Eye size={20} color="#94a3b8" />}
                </TouchableOpacity>
              </View>

              <View style={styles.optionsRow}>
                <TouchableOpacity style={styles.checkRow} onPress={() => setKeepSignedIn(!keepSignedIn)}>
                  <View style={[styles.checkbox, keepSignedIn && styles.checkboxActive]}>
                    {keepSignedIn && <Check size={12} color="#fff" strokeWidth={3} />}
                  </View>
                  <Text style={styles.optionText}>Keep me signed in</Text>
                </TouchableOpacity>
                <TouchableOpacity>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.mainBtn} onPress={handlePrimarySubmit} activeOpacity={0.9}>
                <Text style={styles.mainBtnText}>
                  {loading ? 'Wait...' : authMode === 'login' ? 'Log In' : 'Sign Up'}
                </Text>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.line} />
                <Text style={styles.dividerText}>Or continue with</Text>
                <View style={styles.line} />
              </View>

              <View style={styles.socialRow}>
                <TouchableOpacity style={styles.socialBtn} onPress={() => handleSocialQuick('Google')}>
                  <Chrome size={20} color="#0f172a" />
                  <Text style={styles.socialBtnText}>Google</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialBtn} onPress={() => handleSocialQuick('Apple')}>
                  <Apple size={20} color="#0f172a" />
                  <Text style={styles.socialBtnText}>Apple</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                </Text>
                <TouchableOpacity onPress={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>
                  <Text style={styles.footerLink}>
                    {authMode === 'login' ? 'Sign Up' : 'Log In'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#fcfcfc' },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 40 },
  heroWrapper: { paddingHorizontal: 20, paddingTop: 10, marginBottom: 30 },
  bannerCard: {
    height: 220,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: '#0284c7',
    elevation: 12,
    shadowColor: '#0284c7',
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  bannerImg: { width: '100%', height: '100%', opacity: 0.8 },
  bannerOverlay: {
    position: 'absolute',
    inset: 0,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.4)',
  },
  bannerTitle: { fontSize: 36, fontWeight: '900', color: '#fff', letterSpacing: -1 },
  bannerSub: { fontSize: 16, color: '#f0f9ff', fontWeight: '700', marginTop: 4, maxWidth: '70%', lineHeight: 22 },
  bannerBadge: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 18,
  },
  bannerBadgeText: { color: '#0369a1', fontSize: 12, fontWeight: '800' },

  content: { paddingHorizontal: 25 },
  welcomeTitle: { fontSize: 32, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
  welcomeSub: { fontSize: 15, color: '#64748b', textAlign: 'center', marginTop: 8, marginBottom: 35, fontWeight: '600' },

  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    paddingHorizontal: 20,
    marginBottom: 16,
    height: 64,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  inputIcon: { marginRight: 14 },
  input: { flex: 1, fontSize: 16, color: '#0f172a', fontWeight: '600' },

  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30, paddingHorizontal: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  checkboxActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  optionText: { fontSize: 14, color: '#64748b', fontWeight: '700' },
  forgotText: { fontSize: 14, color: '#0284c7', fontWeight: '800' },

  mainBtn: {
    backgroundColor: '#0284c7',
    height: 64,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0284c7',
    shadowOpacity: 0.35,
    shadowRadius: 15,
    elevation: 8,
  },
  mainBtnText: { color: '#fff', fontSize: 18, fontWeight: '900' },

  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 35 },
  line: { flex: 1, height: 1.5, backgroundColor: '#f1f5f9' },
  dividerText: { marginHorizontal: 15, fontSize: 14, color: '#94a3b8', fontWeight: '700' },

  socialRow: { flexDirection: 'row', gap: 16 },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    borderRadius: 22,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    gap: 10,
  },
  socialBtnText: { fontSize: 16, fontWeight: '700', color: '#0f172a' },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 35 },
  footerText: { fontSize: 15, color: '#64748b', fontWeight: '600' },
  footerLink: { fontSize: 15, color: '#0284c7', fontWeight: '800' },

  errorBox: { backgroundColor: '#fef2f2', padding: 16, borderRadius: 18, marginBottom: 20, borderWidth: 1.5, borderColor: '#fee2e2' },
  errorText: { color: '#dc2626', fontSize: 14, fontWeight: '700', textAlign: 'center' },
});


