import { useState } from 'react';
import { Mail, Phone, ShieldCheck, ArrowRight, FileText, X } from 'lucide-react';

export default function OtpAuth({ terms = [], onLoginSuccess }) {
  const [method, setMethod] = useState('phone'); // 'phone' | 'email'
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

    if (!agreedTerms) {
      setError('Please tick the Terms & Conditions checkbox to continue.');
      return;
    }

    const trimmed = contact.trim();
    if (method === 'phone' && trimmed.length < 7) {
      setError('Please enter a valid mobile number (at least 7 digits).');
      return;
    }
    if (method === 'email' && !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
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

    onLoginSuccess({
      contact: contact.trim(),
      method,
      name: 'Sujith',
      phone: method === 'phone' ? contact.trim() : '',
      email: method === 'email' ? contact.trim() : '',
      avatar: '',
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
      agreedTermsAt: new Date().toISOString(),
      loggedInAt: new Date().toISOString(),
    });
  };

  return (
    <div className="center-screen">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo-big">zu</div>
          <h1 className="auth-title">zu online</h1>
          <p className="auth-subtitle">
            Sign in with OTP to continue to your services
          </p>
        </div>

        {step === 'input' ? (
          <form onSubmit={handleSendOtp}>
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
                Mobile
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
                Email
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">
                {method === 'phone' ? 'Mobile Number' : 'Email Address'}
              </label>
              <input
                type={method === 'phone' ? 'tel' : 'email'}
                className="form-input"
                placeholder={
                  method === 'phone' ? 'e.g. +356 9912 3456' : 'e.g. sujith@example.com'
                }
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </div>

            {/* Required Terms & Conditions Tick Box */}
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

            {error && <p className="error-text">{error}</p>}

            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              Send OTP
              <ArrowRight size={17} />
            </button>

            <p className="info-note">
              Free Practice Mode: OTP is shown on screen (Terms are editable via Admin Panel).
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <div className="otp-demo-box">
              <strong>Free Demo OTP:</strong> Sent to <b>{contact}</b>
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
              Verify & Continue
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
              Change {method === 'phone' ? 'Number' : 'Email'}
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
