import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  PhoneCall,
  PlusCircle,
  Shield,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';
import { buildStaffSlug } from '../../shared/services/storage';

function formatMinutes(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins || 0)));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export default function StaffProfileModal({
  employee,
  empWorkLogs = [],
  onClose,
  onSaveEmployee,
  onAddEmpWorkLog,
  onDeleteEmpWorkLog,
}) {
  const [tab, setTab] = useState('profile');
  const [revealDocs, setRevealDocs] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Profile & KYC state
  const [name, setName] = useState(employee.name || '');
  const [roleTitle, setRoleTitle] = useState(employee.roleTitle || 'Office Staff');
  const [companyId, setCompanyId] = useState(employee.companyId || employee.id || '');
  const [slug, setSlug] = useState(
    employee.slug || buildStaffSlug(employee.name, employee.roleTitle, employee.id)
  );
  const [email, setEmail] = useState(employee.email || '');
  const [password, setPassword] = useState(employee.password || '');
  const [phone, setPhone] = useState(employee.phone || '');
  const [currentAddress, setCurrentAddress] = useState(employee.currentAddress || '');
  const [shiftTiming, setShiftTiming] = useState(employee.shiftTiming || '09:00 AM - 06:00 PM');
  const [profileImage, setProfileImage] = useState(employee.profileImage || '');
  const [aadhaarNumber, setAadhaarNumber] = useState(employee.aadhaarNumber || '');
  const [aadhaarPhoto, setAadhaarPhoto] = useState(employee.aadhaarPhoto || '');
  const [pccFile, setPccFile] = useState(employee.pccFile || '');
  const [pccFileName, setPccFileName] = useState(employee.pccFileName || '');

  // Bank Details state
  const [accountHolder, setAccountHolder] = useState(
    employee.bankDetails?.accountHolder || employee.name || ''
  );
  const [bankName, setBankName] = useState(employee.bankDetails?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(employee.bankDetails?.accountNumber || '');
  const [ibanOrIfsc, setIbanOrIfsc] = useState(employee.bankDetails?.ibanOrIfsc || '');

  // Daily Customer Calling Duty Log form
  const todayStr = new Date().toISOString().slice(0, 10);
  const [dutyDate, setDutyDate] = useState(todayStr);
  const [dutyStart, setDutyStart] = useState('09:00');
  const [dutyEnd, setDutyEnd] = useState('18:00');
  const [dutyType, setDutyType] = useState('Customer Calling Duty');
  const [callsHandled, setCallsHandled] = useState('');
  const [dutyNote, setDutyNote] = useState('');

  // Payroll / Salary / Increment / Advance / Withdrawal state
  const [baseSalary, setBaseSalary] = useState(Number(employee.baseSalary || 0));
  const [currentSalary, setCurrentSalary] = useState(
    Number(employee.currentSalary ?? employee.baseSalary ?? 0)
  );
  const [incrementInput, setIncrementInput] = useState('');
  const [incrementNote, setIncrementNote] = useState('');
  const [incentiveAmount, setIncentiveAmount] = useState('');
  const [incentiveReason, setIncentiveReason] = useState('');
  const [ledgerType, setLedgerType] = useState('advance');
  const [ledgerAmount, setLedgerAmount] = useState('');
  const [ledgerMethod, setLedgerMethod] = useState('Bank Transfer');
  const [ledgerDate, setLedgerDate] = useState(todayStr);
  const [ledgerNote, setLedgerNote] = useState('');
  const [autoSalaryEnabled, setAutoSalaryEnabled] = useState(Boolean(employee.autoSalaryEnabled));
  const [autoSalaryDay, setAutoSalaryDay] = useState(employee.autoSalaryDay || '1');

  const incentives = employee.incentives || [];
  const payoutLedger = employee.payoutLedger || [];
  const incrementHistory = employee.incrementHistory || [];

  const logsForEmp = useMemo(
    () => empWorkLogs.filter((l) => l.employeeId === employee.id),
    [empWorkLogs, employee.id]
  );

  const dutyStats = useMemo(() => {
    const now = Date.now();
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const monthPrefix = new Date().toISOString().slice(0, 7);
    let totalMins = 0;
    let todayMins = 0;
    let monthMins = 0;
    let totalCalls = 0;

    logsForEmp.forEach((log) => {
      const mins = !log.clockOutAt
        ? Math.max(0, Math.floor((now - new Date(log.clockInAt).getTime()) / 60000))
        : Number(log.durationMinutes || 0);
      totalMins += mins;
      const d = (log.clockInAt || '').slice(0, 10);
      if (d === todayPrefix) todayMins += mins;
      if (d.startsWith(monthPrefix)) monthMins += mins;
      totalCalls += Number(log.callsHandled || 0);
    });

    return {
      totalMins,
      todayMins,
      monthMins,
      totalCalls,
      sessionCount: logsForEmp.length,
    };
  }, [logsForEmp]);

  const payrollSummary = useMemo(() => {
    const totalIncentives = incentives.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalAdvances = payoutLedger
      .filter((x) => x.type === 'advance')
      .reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalWithdrawals = payoutLedger
      .filter((x) => x.type === 'withdrawal')
      .reduce((s, x) => s + Number(x.amount || 0), 0);
    const netPayable = Math.max(
      0,
      Number(currentSalary || 0) + totalIncentives - totalAdvances - totalWithdrawals
    );
    return {
      totalIncentives,
      totalAdvances,
      totalWithdrawals,
      netPayable,
    };
  }, [currentSalary, incentives, payoutLedger]);

  const portalLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/staff/${slug || buildStaffSlug(name, roleTitle, employee.id)}`
      : `/staff/${slug}`;

  const flashNotice = (msg) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(''), 3200);
  };

  const handleCopy = async (text, keyLabel) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(keyLabel);
      setTimeout(() => setCopiedKey(''), 2200);
    } catch {
      window.prompt(`Copy ${keyLabel}:`, text);
    }
  };

  const handleProfilePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setProfileImage(cropped);
    } catch {
      const raw = await readFileAsDataUrl(file);
      if (raw) setProfileImage(raw);
    }
  };

  const handleAadhaarPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setAadhaarPhoto(cropped);
    } catch {
      const raw = await readFileAsDataUrl(file);
      if (raw) setAadhaarPhoto(raw);
    }
  };

  const handlePccUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await readFileAsDataUrl(file);
    if (raw) {
      setPccFile(raw);
      setPccFileName(file.name);
    }
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveEmployee(employee.id, {
      name: name.trim(),
      roleTitle: roleTitle.trim() || 'Office Staff',
      companyId: companyId.trim() || employee.id,
      slug: slug.trim() || buildStaffSlug(name, roleTitle, employee.id),
      email: email.trim(),
      ...(password ? { password } : {}),
      phone: phone.trim(),
      currentAddress: currentAddress.trim(),
      shiftTiming: shiftTiming.trim() || '09:00 AM - 06:00 PM',
      profileImage,
      aadhaarNumber: aadhaarNumber.trim(),
      aadhaarPhoto,
      pccFile,
      pccFileName,
      baseSalary: Number(baseSalary || 0),
      currentSalary: Number(currentSalary || 0),
      bankDetails: {
        accountHolder: accountHolder.trim(),
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        ibanOrIfsc: ibanOrIfsc.trim(),
      },
      autoSalaryEnabled,
      autoSalaryDay,
    });
    flashNotice('Staff profile, KYC status & bank details updated (raw docs excluded from localStorage)!');
  };

  const handleAddDutyLog = (e) => {
    e.preventDefault();
    if (!dutyDate || !dutyStart || !dutyEnd) return;
    const startDt = new Date(`${dutyDate}T${dutyStart}:00`);
    const endDt = new Date(`${dutyDate}T${dutyEnd}:00`);
    let diffMins = Math.round((endDt.getTime() - startDt.getTime()) / 60000);
    if (diffMins <= 0) diffMins += 24 * 60; // overnight shift support

    onAddEmpWorkLog({
      id: `WLOG-${Date.now()}`,
      employeeId: employee.id,
      employeeName: name.trim() || employee.name,
      clockInAt: startDt.toISOString(),
      clockOutAt: endDt.toISOString(),
      durationMinutes: diffMins,
      dutyType,
      callsHandled: Number(callsHandled || 0),
      note: dutyNote.trim() || 'Customer Calling Duty Record',
      source: 'Admin Entry',
    });
    setCallsHandled('');
    setDutyNote('');
    flashNotice(`Duty record saved (${formatMinutes(diffMins)})!`);
  };

  const handleApplyIncrement = () => {
    const inc = Number(incrementInput || 0);
    if (!Number.isFinite(inc) || inc === 0) return;
    const oldSal = Number(currentSalary || 0);
    const nextSal = Math.max(0, oldSal + inc);
    const entry = {
      id: `INC-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      previousSalary: oldSal,
      incrementAmount: inc,
      newSalary: nextSal,
      note: incrementNote.trim() || 'Salary Increment',
    };
    setCurrentSalary(nextSal);
    onSaveEmployee(employee.id, {
      baseSalary: Number(baseSalary || oldSal),
      currentSalary: nextSal,
      incrementHistory: [entry, ...incrementHistory],
    });
    setIncrementInput('');
    setIncrementNote('');
    flashNotice(`Salary updated to €${nextSal.toFixed(2)}!`);
  };

  const handleAddIncentive = () => {
    const amt = Number(incentiveAmount || 0);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const entry = {
      id: `BONUS-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      amount: amt,
      reason: incentiveReason.trim() || 'Customer Calling Performance Incentive',
    };
    onSaveEmployee(employee.id, {
      incentives: [entry, ...incentives],
    });
    setIncentiveAmount('');
    setIncentiveReason('');
    flashNotice(`Incentive +€${amt.toFixed(2)} added!`);
  };

  const handleAddPayoutEntry = () => {
    const amt = Number(ledgerAmount || 0);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const entry = {
      id: `PAY-${Date.now()}`,
      type: ledgerType,
      amount: amt,
      method: ledgerMethod,
      date: ledgerDate || todayStr,
      note:
        ledgerNote.trim() ||
        (ledgerType === 'advance' ? 'Staff Advance Payment' : 'Salary Withdrawal'),
    };
    onSaveEmployee(employee.id, {
      payoutLedger: [entry, ...payoutLedger],
    });
    setLedgerAmount('');
    setLedgerNote('');
    flashNotice(
      `${ledgerType === 'advance' ? 'Advance' : 'Withdrawal'} €${amt.toFixed(2)} recorded!`
    );
  };

  const handleDeleteIncentive = (id) => {
    onSaveEmployee(employee.id, {
      incentives: incentives.filter((x) => x.id !== id),
    });
  };

  const handleDeletePayoutEntry = (id) => {
    onSaveEmployee(employee.id, {
      payoutLedger: payoutLedger.filter((x) => x.id !== id),
    });
  };

  const handleSaveAutoSalarySettings = (nextEnabled, nextDay) => {
    setAutoSalaryEnabled(nextEnabled);
    setAutoSalaryDay(nextDay);
    onSaveEmployee(employee.id, {
      autoSalaryEnabled: nextEnabled,
      autoSalaryDay: nextDay,
    });
    flashNotice('Auto salary schedule setting saved!');
  };

  const salaryEmailSubject = `zu online Salary Statement — ${name} (${companyId})`;
  const salaryEmailBody = [
    `Hello ${name},`,
    '',
    `Here are your pre-salary details from zu online:`,
    `• Company Staff ID: ${companyId}`,
    `• Position: ${roleTitle}`,
    `• Working Time Logged (Month / Total): ${formatMinutes(dutyStats.monthMins)} / ${formatMinutes(dutyStats.totalMins)}`,
    `• Customer Calling Sessions / Calls: ${dutyStats.sessionCount} sessions (${dutyStats.totalCalls} calls logged)`,
    '',
    `Salary Breakdown:`,
    `• Current Monthly Salary: €${Number(currentSalary || 0).toFixed(2)}`,
    `• Incentives Added: +€${payrollSummary.totalIncentives.toFixed(2)}`,
    `• Advance Payments Deducted: -€${payrollSummary.totalAdvances.toFixed(2)}`,
    `• Salary Withdrawals Deducted: -€${payrollSummary.totalWithdrawals.toFixed(2)}`,
    `------------------------------------`,
    `Net Payable Balance: €${payrollSummary.netPayable.toFixed(2)}`,
    '',
    `Payout Bank: ${bankName || 'Not Set'} (${maskSecret(accountNumber, 4)})`,
    '',
    `Regards,`,
    `zu online Super Admin`,
  ].join('\n');

  const handleSendCredentialsMail = () => {
    const subj = `zu online Staff Portal Login — ${name} (${companyId})`;
    const body = [
      `Hello ${name},`,
      '',
      `Welcome to zu online! Your staff portal credentials are ready:`,
      `• Company Staff ID: ${companyId}`,
      `• Position: ${roleTitle}`,
      `• Personal Staff Link: ${portalLink}`,
      `• Login Mail ID: ${email || employee.id}`,
      `• Password: ${password}`,
      '',
      `Please sign in from your Staff Link to start recording your daily working & customer calling duty hours.`,
    ].join('\n');
    window.location.href = `mailto:${encodeURIComponent(email || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  };

  const handleSendSalaryStatementMail = () => {
    onSaveEmployee(employee.id, {
      lastSalaryMailSentAt: new Date().toISOString(),
    });
    flashNotice(`Pre-salary statement logged for ${email || employee.id}!`);
    window.location.href = `mailto:${encodeURIComponent(email || '')}?subject=${encodeURIComponent(
      salaryEmailSubject
    )}&body=${encodeURIComponent(salaryEmailBody)}`;
  };

  return (
    <div>
      <div
        className="panel-card"
        style={{
          marginBottom: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="nav-btn" onClick={onClose}>
            <ArrowLeft size={15} /> Back to Staff
          </button>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              overflow: 'hidden',
              background: 'linear-gradient(135deg, #e0f2fe, #bae6fd)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 900,
              fontSize: 20,
              color: '#0369a1',
              flexShrink: 0,
            }}
          >
            {profileImage ? (
              <img
                src={profileImage}
                alt={name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              (name || 'S')[0].toUpperCase()
            )}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 20, fontWeight: 900, margin: 0 }}>{name}</h1>
              <span className="perm-badge" style={{ fontWeight: 800 }}>
                {companyId}
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
              {roleTitle} • {email || 'No email set'} • {phone || 'No mobile set'}
            </p>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
              <code style={{ fontSize: 11, background: '#f1f5f9', padding: '3px 8px', borderRadius: 6, color: '#0369a1' }}>
                /staff/{slug}
              </code>
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => handleCopy(portalLink, 'Staff Link')}
              >
                {copiedKey === 'Staff Link' ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === 'Staff Link' ? 'Link Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                className="nav-btn"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={handleSendCredentialsMail}
              >
                <Mail size={12} /> Mail Login Info
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="panel-card">

        {saveNotice && (
          <div
            className="otp-demo-box"
            style={{ background: '#ecfdf5', borderColor: '#10b981', color: '#065f46', marginBottom: 12 }}
          >
            ✓ {saveNotice}
          </div>
        )}

        <div className="subtab-bar" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`nav-btn ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <Shield size={14} /> Profile, Aadhaar & PCC
          </button>
          <button
            type="button"
            className={`nav-btn ${tab === 'duty' ? 'active' : ''}`}
            onClick={() => setTab('duty')}
          >
            <PhoneCall size={14} /> Calling Duty & Hours ({logsForEmp.length})
          </button>
          <button
            type="button"
            className={`nav-btn ${tab === 'payroll' ? 'active' : ''}`}
            onClick={() => setTab('payroll')}
          >
            <Wallet size={14} /> Salary, Increment & Mail
          </button>
        </div>

        {/* TAB 1: PROFILE, KYC & BANK */}
        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                <Lock size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                Aadhaar, Password, PCC & Bank numbers are sealed in Vault storage.
              </span>
              <button
                type="button"
                className="nav-btn"
                style={{ fontSize: 12 }}
                onClick={() => setRevealDocs(!revealDocs)}
              >
                {revealDocs ? <EyeOff size={14} /> : <Eye size={14} />}
                {revealDocs ? 'Mask Sensitive Docs' : 'Reveal Docs & Password'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Company Staff ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Staff Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Position / Role Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Auto-Generated Staff Link Slug{' '}
                <button
                  type="button"
                  style={{ border: 'none', background: 'none', color: '#0284c7', fontSize: 11, fontWeight: 700, cursor: 'pointer', marginLeft: 8 }}
                  onClick={() => setSlug(buildStaffSlug(name, roleTitle, employee.id))}
                >
                  Regenerate from Name + Position
                </button>
              </label>
              <input
                type="text"
                className="form-input"
                value={slug}
                onChange={(e) => setSlug(buildStaffSlug(e.target.value, '', employee.id))}
              />
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                Direct Login URL: <b>{portalLink}</b>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Staff Mail ID</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Portal Password *</label>
                <input
                  type={revealDocs ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Current Residential Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={currentAddress}
                  onChange={(e) => setCurrentAddress(e.target.value)}
                  placeholder="House / Street / City / Postcode"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Shift Timing</label>
                <input
                  type="text"
                  className="form-input"
                  value={shiftTiming}
                  onChange={(e) => setShiftTiming(e.target.value)}
                />
              </div>
            </div>

            {/* Aadhaar, Profile Image & PCC Uploads */}
            <div className="otp-demo-box" style={{ marginBottom: 14 }}>
              <h4 style={{ marginBottom: 10, fontSize: 13 }}>KYC Documents & Photos (500×500 Auto-Crop + PCC)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Aadhaar Number</label>
                  <input
                    type={revealDocs ? 'text' : 'password'}
                    className="form-input"
                    value={aadhaarNumber}
                    onChange={(e) => setAadhaarNumber(e.target.value)}
                    placeholder="12-digit Aadhaar Number"
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Update Profile Image (500×500)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-input"
                    onChange={handleProfilePhotoUpload}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Upload Aadhaar Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-input"
                    onChange={handleAadhaarPhotoUpload}
                  />
                  {aadhaarPhoto && (
                    <div style={{ marginTop: 6, fontSize: 11 }}>
                      {revealDocs ? (
                        <img
                          src={aadhaarPhoto}
                          alt="Aadhaar"
                          style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
                        />
                      ) : (
                        <span className="status-badge open">Aadhaar Photo Sealed (Click Reveal Docs)</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Upload PCC (Police Clearance)</label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="form-input"
                    onChange={handlePccUpload}
                  />
                  {pccFile && (
                    <div style={{ marginTop: 6, fontSize: 11 }}>
                      {revealDocs ? (
                        <a
                          href={pccFile}
                          target="_blank"
                          rel="noreferrer"
                          className="nav-btn"
                          style={{ display: 'inline-flex', padding: '4px 8px', fontSize: 11 }}
                        >
                          <FileText size={12} /> View PCC ({pccFileName || 'Document'})
                        </a>
                      ) : (
                        <span className="status-badge open">
                          PCC Sealed ({pccFileName || 'Uploaded'})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bank Details Vault */}
            <div className="otp-demo-box" style={{ marginBottom: 14 }}>
              <h4 style={{ marginBottom: 10, fontSize: 13 }}>Staff Bank Details (For Salary Payout)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Account Holder Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Account Number / IBAN</label>
                  <input
                    type={revealDocs ? 'text' : 'password'}
                    className="form-input"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">IFSC / BIC Code</label>
                  <input
                    type={revealDocs ? 'text' : 'password'}
                    className="form-input"
                    value={ibanOrIfsc}
                    onChange={(e) => setIbanOrIfsc(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="btn-primary">
              Save Staff Profile, KYC & Bank Details
            </button>
          </form>
        )}

        {/* TAB 2: DAILY CUSTOMER CALLING DUTY & WORKING HOURS */}
        {tab === 'duty' && (
          <div>
            <div className="categories-grid" style={{ marginBottom: 16 }}>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Today's Working Hours</div>
                <div className="sb-kpi-value">{formatMinutes(dutyStats.todayMins)}</div>
              </div>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">This Month Hours</div>
                <div className="sb-kpi-value">{formatMinutes(dutyStats.monthMins)}</div>
              </div>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Total Logged Hours</div>
                <div className="sb-kpi-value">{formatMinutes(dutyStats.totalMins)}</div>
              </div>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Customer Calls Handled</div>
                <div className="sb-kpi-value">{dutyStats.totalCalls}</div>
              </div>
            </div>

            <form onSubmit={handleAddDutyLog} className="otp-demo-box" style={{ marginBottom: 16 }}>
              <h4 style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <PlusCircle size={15} color="#0284c7" /> Record Daily Customer-Calling Duty Time
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Duty Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={dutyDate}
                    onChange={(e) => setDutyDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Start Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={dutyStart}
                    onChange={(e) => setDutyStart(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">End Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={dutyEnd}
                    onChange={(e) => setDutyEnd(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Duty Type</label>
                  <select
                    className="form-input"
                    value={dutyType}
                    onChange={(e) => setDutyType(e.target.value)}
                  >
                    <option value="Customer Calling Duty">Customer Calling Duty</option>
                    <option value="Order & Shop Dispatch">Order & Shop Dispatch</option>
                    <option value="Escalation Support">Escalation Support</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Calls Handled</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="e.g. 35"
                    value={callsHandled}
                    onChange={(e) => setCallsHandled(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ flex: 1, minWidth: 220 }}
                  placeholder="Duty remark (e.g. Lunch peak calling shift)"
                  value={dutyNote}
                  onChange={(e) => setDutyNote(e.target.value)}
                />
                <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '10px 18px' }}>
                  Save Daily Duty Log
                </button>
              </div>
            </form>

            <h4 style={{ marginBottom: 8 }}>Daily Duty & Portal Session History</h4>
            {logsForEmp.length === 0 ? (
              <p className="section-subtitle">
                No sessions recorded yet. Automatic logs appear on staff login/logout, or add manual calling duty records above.
              </p>
            ) : (
              logsForEmp.map((log) => {
                const liveMins = !log.clockOutAt
                  ? Math.max(0, Math.floor((Date.now() - new Date(log.clockInAt).getTime()) / 60000))
                  : Number(log.durationMinutes || 0);
                return (
                  <div key={log.id} className="banner-list-item">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {log.dutyType || 'Portal Working Session'}{' '}
                        <span className="perm-badge">{log.source || 'Auto Login'}</span>
                        {Number(log.callsHandled || 0) > 0 && (
                          <span className="perm-badge">{log.callsHandled} calls</span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        In: {new Date(log.clockInAt).toLocaleString()} •{' '}
                        {log.clockOutAt
                          ? `Out: ${new Date(log.clockOutAt).toLocaleString()}`
                          : 'Currently Active'}
                      </div>
                      {log.note && (
                        <div style={{ fontSize: 11, color: '#0369a1', marginTop: 2 }}>{log.note}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`status-badge ${log.clockOutAt ? 'soon' : 'open'}`}>
                        <Clock size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                        {formatMinutes(liveMins)}
                      </span>
                      {onDeleteEmpWorkLog && (
                        <button
                          type="button"
                          className="danger-btn"
                          style={{ padding: '4px 8px' }}
                          onClick={() => onDeleteEmpWorkLog(log.id)}
                          aria-label="Delete duty record"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: SALARY, INCENTIVES, INCREMENT, ADVANCE, WITHDRAWAL & PRE-SALARY EMAIL */}
        {tab === 'payroll' && (
          <div>
            <div className="categories-grid" style={{ marginBottom: 16 }}>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Current Salary / mo</div>
                <div className="sb-kpi-value">€{Number(currentSalary || 0).toFixed(2)}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Hours Logged: {formatMinutes(dutyStats.monthMins)} (Month)
                </div>
              </div>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Incentives Added</div>
                <div className="sb-kpi-value" style={{ color: '#16a34a' }}>
                  +€{payrollSummary.totalIncentives.toFixed(2)}
                </div>
              </div>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Advances + Withdrawals</div>
                <div className="sb-kpi-value" style={{ color: '#dc2626' }}>
                  -€{(payrollSummary.totalAdvances + payrollSummary.totalWithdrawals).toFixed(2)}
                </div>
              </div>
              <div className="sb-kpi-card">
                <div className="sb-kpi-label">Net Payable Salary</div>
                <div className="sb-kpi-value" style={{ color: '#0284c7' }}>
                  €{payrollSummary.netPayable.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Salary Update + Increment + Incentive + Advance/Withdrawal Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 16 }}>
              <div className="otp-demo-box">
                <h4 style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <TrendingUp size={15} color="#0284c7" /> Update / Salary Increment
                </h4>
                <div className="form-group">
                  <label className="form-label">Base Monthly Salary (€)</label>
                  <input
                    type="number"
                    step="1"
                    className="form-input"
                    value={baseSalary}
                    onChange={(e) => {
                      const val = Number(e.target.value || 0);
                      setBaseSalary(val);
                      setCurrentSalary(val);
                      onSaveEmployee(employee.id, { baseSalary: val, currentSalary: val });
                    }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    type="number"
                    step="1"
                    className="form-input"
                    placeholder="Increment +€"
                    value={incrementInput}
                    onChange={(e) => setIncrementInput(e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Reason / Review"
                    value={incrementNote}
                    onChange={(e) => setIncrementNote(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: 8, padding: '8px 12px', fontSize: 12 }}
                  onClick={handleApplyIncrement}
                >
                  Apply Salary Increment
                </button>
              </div>

              <div className="otp-demo-box">
                <h4 style={{ marginBottom: 8 }}>Add Customer-Calling Incentive</h4>
                <div className="form-group">
                  <label className="form-label">Incentive Bonus (€)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="form-input"
                    placeholder="e.g. 50"
                    value={incentiveAmount}
                    onChange={(e) => setIncentiveAmount(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Incentive Note</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 100% customer call target met"
                    value={incentiveReason}
                    onChange={(e) => setIncentiveReason(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '8px 12px', fontSize: 12 }}
                  onClick={handleAddIncentive}
                >
                  Add Incentive
                </button>
              </div>

              <div className="otp-demo-box">
                <h4 style={{ marginBottom: 8 }}>Advance Payment / Withdrawal</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                  <select
                    className="form-input"
                    value={ledgerType}
                    onChange={(e) => setLedgerType(e.target.value)}
                  >
                    <option value="advance">Advance Payment</option>
                    <option value="withdrawal">Salary Withdrawal</option>
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    className="form-input"
                    placeholder="Amount (€)"
                    value={ledgerAmount}
                    onChange={(e) => setLedgerAmount(e.target.value)}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                  <select
                    className="form-input"
                    value={ledgerMethod}
                    onChange={(e) => setLedgerMethod(e.target.value)}
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="UPI / Instant">UPI / Instant</option>
                  </select>
                  <input
                    type="date"
                    className="form-input"
                    value={ledgerDate}
                    onChange={(e) => setLedgerDate(e.target.value)}
                  />
                </div>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Note (e.g. Mid-month advance)"
                  value={ledgerNote}
                  onChange={(e) => setLedgerNote(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: 8, padding: '8px 12px', fontSize: 12 }}
                  onClick={handleAddPayoutEntry}
                >
                  Record {ledgerType === 'advance' ? 'Advance' : 'Withdrawal'}
                </button>
              </div>
            </div>

            {/* Pre-Salary Statement Email Preview + Future Auto-Salary Scheduler */}
            <div className="otp-demo-box" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={15} color="#0284c7" /> Send Salary Details Before Payout ({email || 'Set staff email'})
                </h4>
                {employee.lastSalaryMailSentAt && (
                  <span style={{ fontSize: 11, color: '#0369a1', fontWeight: 700 }}>
                    Last Mailed: {new Date(employee.lastSalaryMailSentAt).toLocaleString()}
                  </span>
                )}
              </div>
              <pre
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  color: '#0f172a',
                  marginBottom: 10,
                  fontFamily: 'inherit',
                }}
              >
                {salaryEmailBody}
              </pre>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: 'auto', padding: '9px 16px', fontSize: 12 }}
                    onClick={handleSendSalaryStatementMail}
                  >
                    <Mail size={14} /> Send Pre-Salary Email
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: 'auto', background: '#16a34a', padding: '9px 14px', fontSize: 12 }}
                    onClick={() => {
                      const digits = String(phone || '').replace(/[^\d]/g, '');
                      if (digits) {
                        window.open(
                          `https://wa.me/${digits}?text=${encodeURIComponent(salaryEmailBody)}`,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      } else {
                        alert('Staff mobile number is missing.');
                      }
                    }}
                  >
                    <MessageCircle size={14} /> Send WhatsApp
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    onClick={() => handleCopy(salaryEmailBody, 'Salary Statement')}
                  >
                    {copiedKey === 'Salary Statement' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === 'Salary Statement' ? 'Copied!' : 'Copy Statement'}
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={autoSalaryEnabled}
                      onChange={(e) => handleSaveAutoSalarySettings(e.target.checked, autoSalaryDay)}
                    />
                    Auto Monthly Salary (Future Phase)
                  </label>
                  <select
                    className="form-input"
                    style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                    value={autoSalaryDay}
                    onChange={(e) => handleSaveAutoSalarySettings(autoSalaryEnabled, e.target.value)}
                  >
                    <option value="1">1st of Month</option>
                    <option value="5">5th of Month</option>
                    <option value="10">10th of Month</option>
                    <option value="last">Last Day</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Ledgers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <div>
                <h4 style={{ marginBottom: 8 }}>Incentives & Increments</h4>
                {incrementHistory.map((inc) => (
                  <div key={inc.id} className="banner-list-item">
                    <div>
                      <b style={{ color: '#0369a1' }}>Increment +€{Number(inc.incrementAmount).toFixed(2)}</b>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {inc.date} • €{inc.previousSalary} → €{inc.newSalary} ({inc.note})
                      </div>
                    </div>
                  </div>
                ))}
                {incentives.map((bon) => (
                  <div key={bon.id} className="banner-list-item">
                    <div>
                      <b style={{ color: '#16a34a' }}>Incentive +€{Number(bon.amount).toFixed(2)}</b>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {bon.date} • {bon.reason}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="danger-btn"
                      style={{ padding: '4px 8px' }}
                      onClick={() => handleDeleteIncentive(bon.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
                {incrementHistory.length === 0 && incentives.length === 0 && (
                  <p className="section-subtitle">No increments or incentives added yet.</p>
                )}
              </div>

              <div>
                <h4 style={{ marginBottom: 8 }}>Advances & Withdrawals</h4>
                {payoutLedger.length === 0 ? (
                  <p className="section-subtitle">No advance payments or withdrawals recorded.</p>
                ) : (
                  payoutLedger.map((entry) => (
                    <div key={entry.id} className="banner-list-item">
                      <div>
                        <b style={{ color: '#dc2626' }}>
                          {entry.type === 'advance' ? 'Advance' : 'Withdrawal'} -€
                          {Number(entry.amount).toFixed(2)}
                        </b>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          {entry.date} • {entry.method} • {entry.note}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="danger-btn"
                        style={{ padding: '4px 8px' }}
                        onClick={() => handleDeletePayoutEntry(entry.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
