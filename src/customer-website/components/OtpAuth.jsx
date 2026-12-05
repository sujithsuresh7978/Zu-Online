import { useState } from 'react';
import {
  Mail,
  Phone,
  ShieldCheck,
  ArrowRight,
  FileText,
  X,
  User,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { getSavedCustomers } from '../../shared/services/storage';

export default function OtpAuth({ terms = [], onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [method, setMethod] = useState('phone'); // 'phone' | 'email'
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [step, setStep] = useState('input'); // 'input' | 'verify'
  const [error, setError] = useState('');

  const handleSendOtp = (e) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    const trimmed = contact.trim();

    if (cleanName.length < 2) {
      setError('Please enter your Name (at least 2 characters).');
      return;
    }

    if (method === 'phone' && trimmed.length < 7) {
      setError('Please enter a valid mobile number (at least 7 digits).');
      return;
    }
    if (method === 'email' && !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (authMode === 'register' && !agreedTerms) {
      setError('Please tick the Terms & Conditions checkbox to register.');
      return;
    }

    const savedCustomers = getSavedCustomers();
    const existing = savedCustomers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === trimmed.toLowerCase()) ||
        (method === 'phone' && c.phone === trimmed) ||
        (method === 'email' && c.email && c.email.toLowerCase() === trimmed.toLowerCase())
    );

    if (authMode === 'register' && existing) {
      setError('This mobile/email is already registered. Please switch to Login.');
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
      setError('Incorrect OTP. Please check the demo OTP box above.');
      return;
    }

    const cleanName = fullName.trim() || 'Sujith';
    const trimmed = contact.trim();
    const savedCustomers = getSavedCustomers();
    const existing = savedCustomers.find(
      (c) =>
        (c.contact && c.contact.toLowerCase() === trimmed.toLowerCase()) ||
        (method === 'phone' && c.phone === trimmed) ||
        (method === 'email' && c.email && c.email.toLowerCase() === trimmed.toLowerCase())
    );

    onLoginSuccess({
      ...(existing || {}),
      contact: trimmed,
      method,
      name: cleanName,
      phone: method === 'phone' ? trimmed : existing?.phone || '',
      email: method === 'email' ? trimmed : existing?.email || '',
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

  return (
    <div className="center-screen auth-sky-backdrop">
      <div className="auth-card modern-auth-card">
        <div className="auth-header">
          <div className="auth-logo-big">zu</div>
          <h1 className="auth-title">zu online</h1>
          <p className="auth-subtitle">
            {authMode === 'login'
              ? 'Login with Name & Mobile or Email'
              : 'Create your Super App account'}
          </p>
        </div>

        {/* Top Login / Register Mode Switch */}
        {step === 'input' && (
          <div className="auth-mode-tabs">
            <button
              type="button"
              className={`auth-mode-btn ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setError('');
              }}
            >
              <LogIn size={15} /> Login
            </button>
            <button
              type="button"
              className={`auth-mode-btn ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('register');
                setError('');
              }}
            >
              <UserPlus size={15} /> Register
            </button>
          </div>
        )}

        {step === 'input' ? (
          <form onSubmit={handleSendOtp}>
            {/* Name + Mobile OR Name + Email Selector */}
            <div className="tab-switch">
              <button
                type="button"
                className={`tab-btn ${method === 'phone' ? 'active' : ''}`}
                onClick={() => {
                  setMethod('phone');
                  setContact('');
                  setError('');
                }}
              >
                <Phone size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
                Name + Mobile
              </button>
              <button
                type="button"
                className={`tab-btn ${method === 'email' ? 'active' : ''}`}
                onClick={() => {
                  setMethod('email');
                  setContact('');
                  setError('');
                }}
              >
                <Mail size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
                Name + Email
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">Your Name *</label>
              <div style={{ position: 'relative' }}>
                <User
                  size={16}
                  color="#0284c7"
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                {method === 'phone' ? 'Mobile Number *' : 'Email ID *'}
              </label>
              <input
                type={method === 'phone' ? 'tel' : 'email'}
                className="form-input"
                placeholder={
                  method === 'phone' ? 'e.g. +91 8921605824 / +356 9912 3456' : 'e.g. sujith@example.com'
                }
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </div>

            {/* Terms & Conditions */}
            {authMode === 'register' ? (
              <div className="terms-check-box">
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => {
                      setAgreedTerms(e.target.checked);
                      if (error) setError('');
                    }}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    I agree to the{' '}
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setShowTermsModal(true)}
                    >
                      Terms & Conditions
                    </button>{' '}
                    for zu online services.
                  </span>
                </label>
              </div>
            ) : (
              <p style={{ fontSize: 12, color: '#64748b', marginBottom: 14, textAlign: 'center' }}>
                By continuing, you agree to our{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setShowTermsModal(true)}
                >
                  Terms & Conditions
                </button>
                .
              </p>
            )}

            {error && <p className="error-text">{error}</p>}

            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              {authMode === 'login' ? 'Send Login OTP' : 'Register & Verify OTP'}
              <ArrowRight size={17} />
            </button>

            <p className="info-note">
              {authMode === 'login' ? 'New to zu online? ' : 'Already have an account? '}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              >
                {authMode === 'login' ? 'Register here' : 'Login here'}
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <div className="otp-demo-box">
              <strong>Demo OTP for {fullName.trim()}:</strong> Sent to <b>{contact}</b>
              <span className="otp-code-highlight">{generatedOtp}</span>
            </div>

            <div className="form-group">
              <label className="form-label">Enter 4-Digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                className="form-input"
                placeholder="Enter 4-digit code"
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value)}
                autoFocus
                required
              />
            </div>

            {error && <p className="error-text">{error}</p>}

            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              <ShieldCheck size={18} />
              {authMode === 'login' ? 'Verify & Login' : 'Verify & Complete Registration'}
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', marginTop: 10 }}
              onClick={() => {
                setStep('input');
                setError('');
              }}
            >
              Change Details
            </button>
          </form>
        )}
      </div>

      {/* Terms & Conditions Modal (Reads live Terms from Admin Panel) */}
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
