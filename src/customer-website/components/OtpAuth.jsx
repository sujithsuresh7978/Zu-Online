import { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  FileText,
  X,
  User,
  Phone,
  Clock,
  Sparkles,
  Check,
} from 'lucide-react';
import { getSavedCustomers } from '../../shared/services/storage';

function ScooterRiderIllustration() {
  return (
    <svg
      viewBox="0 0 180 140"
      className="zu-auth-rider-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Ambient glow */}
      <circle cx="96" cy="70" r="56" fill="rgba(255,255,255,0.12)" />
      {/* Scooter rear box */}
      <rect x="26" y="64" width="28" height="24" rx="5" fill="#0369a1" stroke="#bae6fd" strokeWidth="2" />
      <text x="33" y="80" fill="#ffffff" fontSize="9" fontWeight="900">zu</text>
      {/* Scooter body & wheels */}
      <circle cx="48" cy="112" r="14" fill="#0f172a" stroke="#e0f2fe" strokeWidth="3" />
      <circle cx="48" cy="112" r="5" fill="#7dd3fc" />
      <circle cx="128" cy="112" r="14" fill="#0f172a" stroke="#e0f2fe" strokeWidth="3" />
      <circle cx="128" cy="112" r="5" fill="#7dd3fc" />
      <path d="M44 96 C62 84, 96 86, 114 96 L126 112 L48 112 Z" fill="#38bdf8" />
      <path d="M106 54 L126 106" stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round" />
      <rect x="96" y="50" width="16" height="6" rx="3" fill="#0f172a" />
      {/* Rider */}
      <ellipse cx="80" cy="78" rx="16" ry="20" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
      <path d="M80 68 L62 84" stroke="#7dd3fc" strokeWidth="7" strokeLinecap="round" />
      <path d="M88 68 L108 58" stroke="#bae6fd" strokeWidth="7" strokeLinecap="round" />
      {/* Rider waving / holding phone */}
      <rect x="52" y="42" width="14" height="22" rx="3" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" />
      <circle cx="59" cy="52" r="3.5" fill="#38bdf8" />
      {/* Head & Helmet */}
      <circle cx="84" cy="40" r="13" fill="#fde68a" />
      <path d="M70 40 C70 25, 98 25, 98 40 Z" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
      <rect x="85" y="34" width="13" height="6" rx="3" fill="#0f172a" />
      {/* Sparkles */}
      <circle cx="42" cy="44" r="3" fill="#fde047" />
      <circle cx="144" cy="48" r="2.5" fill="#bae6fd" />
    </svg>
  );
}

export default function OtpAuth({ terms = [], onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);

  const [step, setStep] = useState('input'); // 'input' | 'verify'
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [error, setError] = useState('');

  const completeUserSession = (userPayload) => {
    const savedCustomers = getSavedCustomers();
    const trimmed = String(userPayload.contact || '').trim();
    const isEmail = trimmed.includes('@');
    const existing = savedCustomers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === trimmed.toLowerCase()) ||
        (!isEmail && c.phone === trimmed) ||
        (isEmail && c.email && c.email.toLowerCase() === trimmed.toLowerCase())
    );

    const resolvedName =
      String(userPayload.name || '').trim() ||
      existing?.name ||
      (isEmail ? trimmed.split('@')[0] : 'Customer');

    onLoginSuccess({
      ...(existing || {}),
      contact: trimmed,
      method: isEmail ? 'email' : 'phone',
      name: resolvedName,
      phone: !isEmail ? trimmed : existing?.phone || '',
      email: isEmail ? trimmed : existing?.email || '',
      password: userPayload.password || existing?.password || '',
      keepSignedIn,
      avatar: existing?.avatar || '',
      walletBalance: existing?.walletBalance ?? 25.0,
      walletHistory: existing?.walletHistory || [
        {
          id: 'w-init',
          title: 'Welcome Bonus Credit',
          amount: 25.0,
          type: 'credit',
          date: new Date().toISOString(),
        },
      ],
      registeredAt: existing?.registeredAt || new Date().toISOString(),
      agreedTermsAt: existing?.agreedTermsAt || new Date().toISOString(),
      loggedInAt: new Date().toISOString(),
    });
  };

  const handlePrimarySubmit = (e) => {
    e.preventDefault();
    setError('');

    const trimmed = contact.trim();
    const isEmail = trimmed.includes('@');

    if (authMode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your Full Name (at least 2 characters).');
      return;
    }

    if (!trimmed || (!isEmail && trimmed.replace(/\D/g, '').length < 7)) {
      setError('Please enter a valid Email address or Mobile number.');
      return;
    }

    if (authMode === 'signup' && password.trim().length < 4) {
      setError('Please set a password (at least 4 characters).');
      return;
    }

    if (authMode === 'signup' && !agreedTerms) {
      setError('Please agree to the Terms & Conditions to create an account.');
      return;
    }

    // If user is logging in and matches an existing customer with saved password, allow instant login!
    const savedCustomers = getSavedCustomers();
    const existing = savedCustomers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === trimmed.toLowerCase()) ||
        (!isEmail && c.phone === trimmed) ||
        (isEmail && c.email && c.email.toLowerCase() === trimmed.toLowerCase())
    );

    if (authMode === 'login' && existing && existing.password && password === existing.password) {
      completeUserSession({
        contact: trimmed,
        name: existing.name,
        password,
      });
      return;
    }

    if (authMode === 'login' && !password.trim() && existing) {
      // Allow passwordless quick OTP verification
    } else if (authMode === 'login' && existing && existing.password && password && password !== existing.password) {
      setError('Incorrect password. You can clear password to verify via 4-digit OTP instead.');
      return;
    }

    const randomOtp = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(randomOtp);
    setEnteredOtp('');
    setStep('verify');
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    setError('');
    if (enteredOtp.trim() !== generatedOtp) {
      setError('Incorrect OTP. Please enter the 4-digit code shown above.');
      return;
    }
    completeUserSession({
      contact: contact.trim(),
      name: fullName.trim(),
      password: password.trim(),
    });
  };

  const handleSocialLogin = (provider) => {
    const label = provider === 'Google' ? 'Google Account User' : 'Apple ID User';
    const demoMail =
      provider === 'Google' ? 'google.user@zuonline.com' : 'apple.user@zuonline.com';
    completeUserSession({
      contact: demoMail,
      name: fullName.trim() || label,
      password: '',
    });
  };

  const isEmailInput = contact.includes('@');

  return (
    <div className="zu-auth-shell">
      {/* Decorative soft background circles matching reference */}
      <div className="zu-auth-bg-blob blob-1" aria-hidden="true" />
      <div className="zu-auth-bg-blob blob-2" aria-hidden="true" />

      <div className="zu-auth-container">
        {/* LEFT COLUMN ON DESKTOP / TOP HERO BANNER CARD ON MOBILE */}
        <div className="zu-auth-hero-card">
          <div className="zu-auth-hero-top">
            <div className="zu-auth-hero-copy">
              <div className="zu-auth-brand">zu online.</div>
              <p className="zu-auth-tagline">
                Hot meals, fresh groceries & everything right at your door.
              </p>
              <div className="zu-auth-eta-pill">
                <Clock size={12} /> Avg. 18 min • live kitchens
              </div>
            </div>

            <ScooterRiderIllustration />
          </div>

          {/* Extra Desktop Website Highlights (hidden cleanly on compact mobile) */}
          <div className="zu-auth-desktop-perks">
            <div className="zu-perk-item">
              <Sparkles size={15} color="#fde047" />
              <span>Chef Signature dishes & instant Flash Deals</span>
            </div>
            <div className="zu-perk-item">
              <ShieldCheck size={15} color="#bae6fd" />
              <span>Real-time Superman order tracking & Wallet cashback</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN ON DESKTOP / LOWER FORM ON MOBILE */}
        <div className="zu-auth-form-pane">
          <div className="zu-auth-heading-block">
            <h1 className="zu-auth-title">
              {step === 'verify'
                ? 'Verify OTP'
                : authMode === 'login'
                ? 'Welcome Back'
                : 'Create Account'}
            </h1>
            <p className="zu-auth-sub">
              {step === 'verify'
                ? `Enter the 4-digit verification code sent to ${contact}`
                : authMode === 'login'
                ? 'Sign in for hot meals at your door.'
                : 'Sign up to start ordering from live kitchens near you.'}
            </p>
          </div>

          {step === 'input' ? (
            <form onSubmit={handlePrimarySubmit} className="zu-auth-form">
              {authMode === 'signup' && (
                <div className="zu-pill-field">
                  <User size={18} className="zu-pill-icon" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="zu-pill-field focused">
                {isEmailInput || !contact ? (
                  <Mail size={18} className="zu-pill-icon active" />
                ) : (
                  <Phone size={18} className="zu-pill-icon active" />
                )}
                <input
                  type="text"
                  placeholder="Email or Mobile Number (e.g. sujith@gmail.com)"
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    if (error) setError('');
                  }}
                  required
                />
              </div>

              <div className="zu-pill-field filled">
                <Lock size={18} className="zu-pill-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={
                    authMode === 'login'
                      ? 'Password (optional — leave blank for OTP)'
                      : 'Create Password'
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                />
                <button
                  type="button"
                  className="zu-pill-eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>

              {/* Keep me signed in + Forgot Password? */}
              <div className="zu-auth-options-row">
                <label className="zu-keep-check">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={keepSignedIn}
                    className={`zu-check-box ${keepSignedIn ? 'checked' : ''}`}
                    onClick={() => setKeepSignedIn((v) => !v)}
                  >
                    {keepSignedIn && <Check size={12} color="#fff" strokeWidth={3} />}
                  </button>
                  <span>Keep me signed in</span>
                </label>

                <button
                  type="button"
                  className="zu-forgot-link"
                  onClick={() => setShowForgotHint((v) => !v)}
                >
                  Forgot Password?
                </button>
              </div>

              {showForgotHint && (
                <div className="otp-demo-box" style={{ fontSize: 12, marginBottom: 4 }}>
                  Leave Password blank and click <b>Log In</b> to receive a 1-tap Demo OTP code!
                </div>
              )}

              {authMode === 'signup' && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    color: 'var(--slate-600)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                  />
                  <span>
                    I agree to{' '}
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setShowTermsModal(true)}
                    >
                      Terms & Conditions
                    </button>
                  </span>
                </label>
              )}

              {error && <p className="error-text" style={{ margin: '2px 0' }}>{error}</p>}

              <button type="submit" className="zu-auth-submit-pill">
                {authMode === 'login' ? 'Log In' : 'Sign Up'}
              </button>

              <div className="zu-auth-divider">
                <span>Or continue with</span>
              </div>

              <div className="zu-social-row">
                <button
                  type="button"
                  className="zu-social-btn"
                  onClick={() => handleSocialLogin('Google')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
                    <path fill="#34A853" d="M3.7 7.6l3.2 2.3C7.7 7.8 9.7 6.5 12 6.5c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.7 7.6z" />
                    <path fill="#FBBC05" d="M12 21.5c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.5-1.8.9-3.3.9-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.4 3.1 4.6 5.3 8.8 5.3z" />
                    <path fill="#4285F4" d="M21.1 14.2c.1-.4.1-.9.1-1.3H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 2.9-4 2.9-8.1z" />
                  </svg>
                  Google
                </button>

                <button
                  type="button"
                  className="zu-social-btn"
                  onClick={() => handleSocialLogin('Apple')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.36 12.7c-.02-2.06 1.68-3.06 1.76-3.11-.96-1.4-2.45-1.59-2.98-1.61-1.26-.13-2.47.74-3.11.74-.64 0-1.63-.72-2.68-.7-1.38.02-2.65.8-3.36 2.04-1.44 2.49-.37 6.18 1.03 8.2.68.99 1.5 2.1 2.57 2.06 1.03-.04 1.43-.67 2.68-.67 1.25 0 1.61.67 2.7.65 1.11-.02 1.81-1.01 2.49-2 .78-1.14 1.1-2.25 1.12-2.31-.03-.01-2.2-.84-2.22-3.29zM14.3 6.53c.57-.69.95-1.65.85-2.61-.82.03-1.82.55-2.41 1.24-.53.61-.99 1.59-.86 2.53.91.07 1.85-.46 2.42-1.16z" />
                  </svg>
                  Apple
                </button>
              </div>

              <p className="zu-auth-switch-text">
                {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'signup' : 'login');
                    setError('');
                  }}
                >
                  {authMode === 'login' ? 'Sign Up' : 'Log In'}
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="zu-auth-form">
              <div className="otp-demo-box">
                <strong>Demo OTP:</strong> Code sent to <b>{contact}</b>
                <span className="otp-code-highlight">{generatedOtp}</span>
              </div>

              <div className="zu-pill-field focused">
                <ShieldCheck size={18} className="zu-pill-icon active" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Enter 4-digit OTP"
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              {error && <p className="error-text">{error}</p>}

              <button type="submit" className="zu-auth-submit-pill">
                Verify & Continue
              </button>

              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', borderRadius: 999 }}
                onClick={() => {
                  setStep('input');
                  setError('');
                }}
              >
                Change Email / Number
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Terms & Conditions Modal */}
      {showTermsModal && (
        <div className="modal-backdrop" onClick={() => setShowTermsModal(false)}>
          <div
            className="auth-card"
            style={{ maxWidth: 560, maxHeight: '85vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 19, fontWeight: 800 }}>
                <FileText size={19} color="#0284c7" />
                zu online — Terms & Conditions
              </h2>
              <button type="button" className="nav-btn" onClick={() => setShowTermsModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              {terms.map((t) => (
                <div key={t.id} className="detail-subcard">
                  <span className="perm-badge" style={{ marginTop: 0, marginBottom: 6 }}>
                    {t.categoryName}
                  </span>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{t.title}</div>
                  <p style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{t.content}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 16 }}
              onClick={() => {
                setAgreedTerms(true);
                setShowTermsModal(false);
              }}
            >
              Accept & Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
