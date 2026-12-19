import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Edit2,
  KeyRound,
  Link2,
  Mail,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';
import { maskSecret } from '../../shared/services/security';
import {
  AVAILABLE_PERMISSIONS,
  buildStaffSlug,
  getNextCompanyStaffId,
} from '../../shared/services/storage';
import StaffProfileModal from './StaffProfileModal';

function formatMinutes(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins || 0)));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function buildDefaultSubPerms(mainId) {
  const def = AVAILABLE_PERMISSIONS.find((p) => p.id === mainId);
  if (!def) return [];
  return def.subPermissions?.[0] ? [def.subPermissions[0].id] : [];
}

function readRawFileDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function EmployeesSection({
  employees,
  shops = [],
  empWorkLogs = [],
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  onAddEmpWorkLog,
  onDeleteEmpWorkLog,
  subPerms = ['view_employees', 'manage_employees'],
}) {
  const canManage = subPerms.includes('manage_employees');
  const [subTab, setSubTab] = useState('default');
  const [editingEmpId, setEditingEmpId] = useState(null);
  const [profileEmpId, setProfileEmpId] = useState(null);
  const [createdFeedback, setCreatedFeedback] = useState(null);
  const [pendingDeleteStaff, setPendingDeleteStaff] = useState(null);

  // Identity & Auto Link fields
  const [newEmpId, setNewEmpId] = useState(() => getNextCompanyStaffId(employees));
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpAddress, setNewEmpAddress] = useState('');
  const [newEmpShift, setNewEmpShift] = useState('09:00 AM - 06:00 PM');

  // KYC & Photos
  const [newProfileImage, setNewProfileImage] = useState('');
  const [newAadhaarNumber, setNewAadhaarNumber] = useState('');
  const [newAadhaarPhoto, setNewAadhaarPhoto] = useState('');
  const [newPccFile, setNewPccFile] = useState('');
  const [newPccFileName, setNewPccFileName] = useState('');

  // Salary & Bank Details
  const [newBaseSalary, setNewBaseSalary] = useState('800');
  const [newAccountHolder, setNewAccountHolder] = useState('');
  const [newBankName, setNewBankName] = useState('');
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newIbanOrIfsc, setNewIbanOrIfsc] = useState('');

  // Granular permissions
  const [selectedMainPerms, setSelectedMainPerms] = useState([]);
  const [selectedSubPerms, setSelectedSubPerms] = useState({});
  const [allShopsAccess, setAllShopsAccess] = useState(true);
  const [assignedShopIds, setAssignedShopIds] = useState([]);
  const [expandedMainIds, setExpandedMainIds] = useState({});
  const [copiedId, setCopiedId] = useState('');

  const uniqueAutoSlug = useMemo(() => {
    const base = buildStaffSlug(newEmpName, newEmpRole, newEmpId);
    const conflict = employees.some(
      (e) => e.id !== editingEmpId && (e.slug || '') === base
    );
    return conflict ? `${base}-${String(newEmpId || 'staff').toLowerCase()}` : base;
  }, [newEmpName, newEmpRole, newEmpId, employees, editingEmpId]);

  const previewAutoLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/staff/${uniqueAutoSlug}`
      : `/staff/${uniqueAutoSlug}`;

  const resetForm = () => {
    setEditingEmpId(null);
    setNewEmpId(getNextCompanyStaffId(employees));
    setNewEmpName('');
    setNewEmpRole('');
    setNewEmpEmail('');
    setNewEmpPassword('');
    setNewEmpPhone('');
    setNewEmpAddress('');
    setNewEmpShift('09:00 AM - 06:00 PM');
    setNewProfileImage('');
    setNewAadhaarNumber('');
    setNewAadhaarPhoto('');
    setNewPccFile('');
    setNewPccFileName('');
    setNewBaseSalary('800');
    setNewAccountHolder('');
    setNewBankName('');
    setNewAccountNumber('');
    setNewIbanOrIfsc('');
    setSelectedMainPerms([]);
    setSelectedSubPerms({});
    setAllShopsAccess(true);
    setAssignedShopIds([]);
    setExpandedMainIds({});
  };

  const openEditEmployee = (emp) => {
    setEditingEmpId(emp.id);
    setNewEmpId(emp.companyId || emp.id);
    setNewEmpName(emp.name || '');
    setNewEmpRole(emp.roleTitle || '');
    setNewEmpEmail(emp.email || '');
    setNewEmpPassword(emp.password || '');
    setNewEmpPhone(emp.phone || '');
    setNewEmpAddress(emp.currentAddress || '');
    setNewEmpShift(emp.shiftTiming || '09:00 AM - 06:00 PM');
    setNewProfileImage(emp.profileImage || '');
    setNewAadhaarNumber(emp.aadhaarNumber || '');
    setNewAadhaarPhoto(emp.aadhaarPhoto || '');
    setNewPccFile(emp.pccFile || '');
    setNewPccFileName(emp.pccFileName || '');
    setNewBaseSalary(String(emp.currentSalary ?? emp.baseSalary ?? 800));
    setNewAccountHolder(emp.bankDetails?.accountHolder || emp.name || '');
    setNewBankName(emp.bankDetails?.bankName || '');
    setNewAccountNumber(emp.bankDetails?.accountNumber || '');
    setNewIbanOrIfsc(emp.bankDetails?.ibanOrIfsc || '');

    const empMains = emp.permissions || [];
    setSelectedMainPerms(empMains);

    const nextSubMap = {};
    const nextExpanded = {};
    empMains.forEach((mId) => {
      const def = AVAILABLE_PERMISSIONS.find((p) => p.id === mId);
      const existingSubs = emp.subPermissions?.[mId];
      nextSubMap[mId] = Array.isArray(existingSubs)
        ? existingSubs
        : (def?.subPermissions || []).map((s) => s.id);
      nextExpanded[mId] = true;
    });
    setSelectedSubPerms(nextSubMap);
    setExpandedMainIds(nextExpanded);

    const empShops = emp.assignedShopIds || [];
    setAllShopsAccess(empShops.length === 0);
    setAssignedShopIds(empShops);
    setSubTab('add');
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#';
    let pw = 'Zu';
    for (let i = 0; i < 6; i += 1) {
      pw += chars[Math.floor(Math.random() * chars.length)];
    }
    setNewEmpPassword(pw);
  };

  const toggleMainPermission = (permId) => {
    const isChecked = selectedMainPerms.includes(permId);
    if (isChecked) {
      setSelectedMainPerms((prev) => prev.filter((p) => p !== permId));
      setExpandedMainIds((prev) => ({ ...prev, [permId]: false }));
    } else {
      setSelectedMainPerms((prev) => [...prev, permId]);
      setExpandedMainIds((prev) => ({ ...prev, [permId]: true }));
      setSelectedSubPerms((prev) => ({
        ...prev,
        [permId]:
          Array.isArray(prev[permId]) && prev[permId].length > 0
            ? prev[permId]
            : buildDefaultSubPerms(permId),
      }));
    }
  };

  const toggleSubPermission = (mainId, subId) => {
    setSelectedSubPerms((prev) => {
      const current = prev[mainId] || [];
      const exists = current.includes(subId);
      const next = exists ? current.filter((s) => s !== subId) : [...current, subId];
      return { ...prev, [mainId]: next };
    });
  };

  const toggleAssignedShop = (shopId) => {
    setAssignedShopIds((prev) =>
      prev.includes(shopId) ? prev.filter((id) => id !== shopId) : [...prev, shopId]
    );
  };

  const getEmployeeLink = (emp) => {
    const slug = emp.slug || buildStaffSlug(emp.name, emp.roleTitle, emp.id);
    return `${window.location.origin}/staff/${slug}`;
  };

  const copyText = async (text, badgeId) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(badgeId);
      setTimeout(() => setCopiedId(''), 2500);
    } catch {
      window.prompt('Copy this:', text);
    }
  };

  const sendCredentialsMail = (emp) => {
    const link = getEmployeeLink(emp);
    const subj = `zu online Staff Portal Login — ${emp.name} (${emp.companyId || emp.id})`;
    const body = [
      `Hello ${emp.name},`,
      '',
      `Your zu online Staff Portal access is ready:`,
      `• Company Staff ID: ${emp.companyId || emp.id}`,
      `• Position: ${emp.roleTitle}`,
      `• Your Staff Login Link: ${link}`,
      `• Mail ID: ${emp.email || emp.id}`,
      `• Password: ${emp.password}`,
      '',
      `Sign in through your personal link above to record your daily working & customer calling duty hours.`,
    ].join('\n');
    window.location.href = `mailto:${encodeURIComponent(emp.email || '')}?subject=${encodeURIComponent(
      subj
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleImageUpload = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setter(cropped);
    } catch {
      const raw = await readRawFileDataUrl(file);
      if (raw) setter(raw);
    }
  };

  const handlePccFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await readRawFileDataUrl(file);
    if (raw) {
      setNewPccFile(raw);
      setNewPccFileName(file.name);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = newEmpId.trim().toUpperCase() || getNextCompanyStaffId(employees);
    if (!newEmpName.trim() || !newEmpRole.trim() || !newEmpEmail.trim() || !newEmpPassword) {
      return;
    }

    if (
      !editingEmpId &&
      employees.some(
        (emp) =>
          emp.id.toUpperCase() === cleanId ||
          (emp.companyId || '').toUpperCase() === cleanId
      )
    ) {
      alert('Staff ID already exists. Please use a unique Staff ID.');
      return;
    }

    if (selectedMainPerms.length === 0) {
      alert('Please select at least one allowed function for this staff member.');
      return;
    }

    const cleanedSubPerms = {};
    selectedMainPerms.forEach((mId) => {
      cleanedSubPerms[mId] = selectedSubPerms[mId] || [];
    });

    const existingEmp = editingEmpId
      ? employees.find((item) => item.id === editingEmpId)
      : null;

    const payload = {
      id: editingEmpId || cleanId,
      companyId: cleanId,
      slug: uniqueAutoSlug,
      name: newEmpName.trim(),
      roleTitle: newEmpRole.trim(),
      email: newEmpEmail.trim(),
      password: newEmpPassword,
      phone: newEmpPhone.trim(),
      currentAddress: newEmpAddress.trim(),
      shiftTiming: newEmpShift.trim() || '09:00 AM - 06:00 PM',
      profileImage: newProfileImage,
      aadhaarNumber: newAadhaarNumber.trim(),
      aadhaarPhoto: newAadhaarPhoto,
      pccFile: newPccFile,
      pccFileName: newPccFileName,
      baseSalary: existingEmp?.baseSalary ?? Number(newBaseSalary || 0),
      currentSalary: Number(newBaseSalary || 0),
      incentives: existingEmp?.incentives || [],
      payoutLedger: existingEmp?.payoutLedger || [],
      incrementHistory: existingEmp?.incrementHistory || [],
      autoSalaryEnabled: existingEmp?.autoSalaryEnabled || false,
      autoSalaryDay: existingEmp?.autoSalaryDay || '1',
      bankDetails: {
        accountHolder: newAccountHolder.trim() || newEmpName.trim(),
        bankName: newBankName.trim(),
        accountNumber: newAccountNumber.trim(),
        ibanOrIfsc: newIbanOrIfsc.trim(),
      },
      permissions: selectedMainPerms,
      subPermissions: cleanedSubPerms,
      assignedShopIds: allShopsAccess ? [] : assignedShopIds,
      isSuperAdmin: false,
    };

    if (editingEmpId && onUpdateEmployee) {
      onUpdateEmployee(editingEmpId, payload);
    } else {
      onAddEmployee(payload);
    }

    setCreatedFeedback(payload);
    resetForm();
    setSubTab('default');
  };

  const activeProfileEmp = employees.find((e) => e.id === profileEmpId) || null;

  if (activeProfileEmp) {
    return (
      <StaffProfileModal
        employee={activeProfileEmp}
        empWorkLogs={empWorkLogs}
        onClose={() => setProfileEmpId(null)}
        onSaveEmployee={(empId, patch) => {
          if (onUpdateEmployee) onUpdateEmployee(empId, patch);
        }}
        onAddEmpWorkLog={onAddEmpWorkLog}
        onDeleteEmpWorkLog={onDeleteEmpWorkLog}
      />
    );
  }

  return (
    <div>
      <h1 className="section-title">Company Staff, Auto-Links, Calling Duty & Payroll</h1>

      <div
        className="otp-demo-box"
        style={{
          background: '#eff6ff',
          borderColor: '#93c5fd',
          color: '#1e3a8a',
          marginBottom: 14,
          fontSize: 12,
        }}
      >
        <b>Portfolio / Demo Privacy Notice:</b> Sample records below use mock/synthetic placeholders only. Raw KYC files (Aadhaar photo, PCC document) and full ID numbers are masked and <b>not</b> persisted to browser <code>localStorage</code>.
      </div>

      {createdFeedback && (
        <div
          className="otp-demo-box"
          style={{
            background: '#ecfdf5',
            borderColor: '#10b981',
            color: '#065f46',
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <b>✓ Staff Saved:</b> {createdFeedback.name} ({createdFeedback.companyId}) •{' '}
            <span>Auto Link:</span> <code>{getEmployeeLink(createdFeedback)}</code>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="nav-btn"
              onClick={() =>
                copyText(
                  `Link: ${getEmployeeLink(createdFeedback)}\nStaff ID: ${createdFeedback.companyId}\nEmail: ${createdFeedback.email}\nPassword: ${createdFeedback.password}`,
                  `cred-${createdFeedback.id}`
                )
              }
            >
              {copiedId === `cred-${createdFeedback.id}` ? <Check size={13} /> : <Copy size={13} />}
              {copiedId === `cred-${createdFeedback.id}` ? 'Credentials Copied' : 'Copy Link + Login'}
            </button>
            <button
              type="button"
              className="nav-btn"
              onClick={() => sendCredentialsMail(createdFeedback)}
            >
              <Mail size={13} /> Send Credentials Mail
            </button>
          </div>
        </div>
      )}

      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          Staff Directory & Links ({employees.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${subTab === 'working_time' ? 'active' : ''}`}
          onClick={() => setSubTab('working_time')}
        >
          Daily Calling Duty & Attendance ({empWorkLogs.length})
        </button>
        {canManage && (
          <button
            type="button"
            className={`nav-btn ${subTab === 'add' ? 'active' : ''}`}
            onClick={() => {
              if (!editingEmpId) resetForm();
              setSubTab('add');
            }}
          >
            {editingEmpId ? `Editing Access: ${editingEmpId}` : '+ Add Staff & Generate Link'}
          </button>
        )}
      </div>

      {subTab === 'default' && (
        <div className="panel-card">
          <p className="section-subtitle" style={{ marginBottom: 12 }}>
            Every company staff member receives an official Staff ID & auto-generated login URL. Click{' '}
            <b>Profile, Duty & Salary</b> to manage Aadhaar, PCC, calling hours, increments, advances & pre-salary emails.
          </p>

          {employees.map((emp) => {
            const logsForEmp = empWorkLogs.filter((l) => l.employeeId === emp.id);
            const activeSession = logsForEmp.find((l) => !l.clockOutAt);
            const completedMinutes = logsForEmp.reduce(
              (s, l) => s + Number(l.durationMinutes || 0),
              0
            );
            const liveMinutes = activeSession
              ? Math.max(
                  0,
                  Math.floor((Date.now() - new Date(activeSession.clockInAt).getTime()) / 60000)
                )
              : 0;
            const totalIncentives = (emp.incentives || []).reduce(
              (s, x) => s + Number(x.amount || 0),
              0
            );
            const totalDeduct = (emp.payoutLedger || []).reduce(
              (s, x) => s + Number(x.amount || 0),
              0
            );
            const netPayable = Math.max(
              0,
              Number(emp.currentSalary ?? emp.baseSalary ?? 0) + totalIncentives - totalDeduct
            );
            const empShopNames =
              !emp.isSuperAdmin && (emp.assignedShopIds || []).length > 0
                ? emp.assignedShopIds
                    .map((sid) => shops.find((s) => s.id === sid)?.name || sid)
                    .join(', ')
                : 'All Shops';
            const staffUrl = getEmployeeLink(emp);

            return (
              <div key={emp.id} className="banner-list-item" style={{ alignItems: 'flex-start', gap: 14 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, #e0f2fe, #bae6fd)',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 800,
                    color: '#0369a1',
                    flexShrink: 0,
                  }}
                >
                  {emp.profileImage ? (
                    <img
                      src={emp.profileImage}
                      alt={emp.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    (emp.name || 'S')[0].toUpperCase()
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span>{emp.name}</span>
                    <span className="perm-badge">{emp.companyId || emp.id}</span>
                    <span className={`status-badge ${activeSession ? 'open' : 'soon'}`}>
                      {activeSession ? 'ON DUTY / LIVE' : 'OFFLINE'}
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                    <b>{emp.roleTitle}</b> • Mail: {emp.email || 'Not set'} • Mobile:{' '}
                    {emp.phone || 'Not set'} • Shift: {emp.shiftTiming || '09:00 AM - 06:00 PM'}
                  </div>

                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 3, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <span>
                      Aadhaar: <b>{maskSecret(emp.aadhaarNumber, 4)}</b>
                    </span>
                    {emp.currentAddress && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MapPin size={12} /> {emp.currentAddress}
                      </span>
                    )}
                    {emp.pccFile && (
                      <span className="status-badge open" style={{ fontSize: 10 }}>
                        PCC Uploaded
                      </span>
                    )}
                    {emp.aadhaarPhoto && (
                      <span className="status-badge open" style={{ fontSize: 10 }}>
                        Aadhaar Photo
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: 12,
                      color: '#0369a1',
                      fontWeight: 700,
                      marginTop: 5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} />
                      Duty Logged: {formatMinutes(completedMinutes + liveMinutes)}
                    </span>
                    {!emp.isSuperAdmin && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Wallet size={13} />
                        Salary: €{Number(emp.currentSalary ?? emp.baseSalary ?? 0).toFixed(0)}/mo • Net
                        Payable: €{netPayable.toFixed(2)}
                      </span>
                    )}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Store size={13} />
                      Scope: {empShopNames}
                    </span>
                  </div>

                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <code
                      style={{
                        fontSize: 11,
                        background: '#f1f5f9',
                        padding: '3px 8px',
                        borderRadius: 6,
                        color: '#0369a1',
                      }}
                    >
                      {staffUrl}
                    </code>
                    {(emp.permissions || []).slice(0, 4).map((p) => {
                      const subs = emp.subPermissions?.[p];
                      const subLabel =
                        !emp.isSuperAdmin && Array.isArray(subs) ? ` (${subs.length})` : '';
                      return (
                        <span key={p} className="perm-badge">
                          {p}
                          {subLabel}
                        </span>
                      );
                    })}
                    {(emp.permissions || []).length > 4 && (
                      <span className="perm-badge">+{(emp.permissions || []).length - 4} more</span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: 'auto', padding: '7px 12px', fontSize: 12 }}
                    onClick={() => setProfileEmpId(emp.id)}
                  >
                    <UserCheck size={13} /> Profile, Duty & Salary
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    onClick={() => copyText(staffUrl, emp.id)}
                  >
                    {copiedId === emp.id ? <Check size={14} /> : <Copy size={14} />}
                    {copiedId === emp.id ? 'Copied!' : 'Copy Link'}
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    onClick={() => sendCredentialsMail(emp)}
                    title="Send Mail ID, Password & Link"
                  >
                    <Mail size={14} /> Mail Login
                  </button>
                  {canManage && !emp.isSuperAdmin && (
                    <>
                      <button
                        type="button"
                        className="nav-btn"
                        onClick={() => openEditEmployee(emp)}
                      >
                        <Edit2 size={13} /> Edit Access
                      </button>
                      <button
                        type="button"
                        className="danger-btn"
                        onClick={() => setPendingDeleteStaff(emp)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'working_time' && (
        <div className="panel-card">
          <h3 style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <PhoneCall size={18} color="#0284c7" /> Staff Customer-Calling Duty & Working Time Records
          </h3>
          <p className="section-subtitle" style={{ marginBottom: 12 }}>
            Automatically tracks login/logout sessions across staff portal links. Click any staff member's{' '}
            <b>Profile, Duty & Salary</b> button to add manual customer-calling duty records or compute incentives.
          </p>
          {empWorkLogs.length === 0 ? (
            <p className="section-subtitle">
              Working time is automatically recorded whenever a staff member signs into or out of their portal link.
            </p>
          ) : (
            empWorkLogs.map((log) => {
              const liveMins = !log.clockOutAt
                ? Math.max(
                    0,
                    Math.floor((Date.now() - new Date(log.clockInAt).getTime()) / 60000)
                  )
                : Number(log.durationMinutes || 0);
              return (
                <div key={log.id} className="banner-list-item">
                  <div>
                    <b>{log.employeeName}</b> ({log.employeeId}){' '}
                    {log.dutyType && <span className="perm-badge">{log.dutyType}</span>}
                    {Number(log.callsHandled || 0) > 0 && (
                      <span className="perm-badge">{log.callsHandled} calls</span>
                    )}
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Start: {new Date(log.clockInAt).toLocaleString()} •{' '}
                      {log.clockOutAt
                        ? `End: ${new Date(log.clockOutAt).toLocaleString()}`
                        : 'Currently Working'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`status-badge ${log.clockOutAt ? 'soon' : 'open'}`}>
                      {formatMinutes(liveMins)}
                    </span>
                    {onDeleteEmpWorkLog && (
                      <button
                        type="button"
                        className="danger-btn"
                        style={{ padding: '4px 8px' }}
                        onClick={() => onDeleteEmpWorkLog(log.id)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'add' && canManage && (
        <div className="panel-card" style={{ maxWidth: 860 }}>
          <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#0284c7" />
            {editingEmpId
              ? `Edit Staff Profile & Access (${editingEmpId})`
              : 'Add Company Staff & Auto-Generate Staff Link'}
          </h3>
          <form onSubmit={handleSubmit}>
            {/* Row 1: Company ID, Name, Position */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Company Staff ID *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. ZU-EMP-102"
                  value={newEmpId}
                  onChange={(e) => setNewEmpId(e.target.value)}
                  disabled={Boolean(editingEmpId)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Staff Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Rahul Nair"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Position / Role *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Customer Calling Executive"
                  value={newEmpRole}
                  onChange={(e) => setNewEmpRole(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Live Auto-Generated Staff Link Box */}
            <div className="otp-demo-box" style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#0369a1', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Link2 size={14} /> System Auto-Generated Staff Portal Link (From Name + Position)
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4, wordBreak: 'break-all' }}>
                {previewAutoLink}
              </div>
            </div>

            {/* Row 2: Mail ID, Password, Mobile */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Staff Mail ID *</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="staff@zuonline.com"
                  value={newEmpEmail}
                  onChange={(e) => setNewEmpEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  Portal Password *{' '}
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#0284c7',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      marginLeft: 6,
                    }}
                  >
                    <KeyRound size={11} style={{ verticalAlign: '-1px' }} /> Auto-Generate
                  </button>
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Set password"
                  value={newEmpPassword}
                  onChange={(e) => setNewEmpPassword(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile Number *</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="+91 / +356 ..."
                  value={newEmpPhone}
                  onChange={(e) => setNewEmpPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Row 3: Address & Shift Timing */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Current Address *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Full residential address"
                  value={newEmpAddress}
                  onChange={(e) => setNewEmpAddress(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Office Calling Shift</label>
                <input
                  type="text"
                  className="form-input"
                  value={newEmpShift}
                  onChange={(e) => setNewEmpShift(e.target.value)}
                />
              </div>
            </div>

            {/* Row 4: Aadhaar Number, Profile Image, Aadhaar Photo & PCC Upload */}
            <div className="otp-demo-box" style={{ marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, marginBottom: 8 }}>KYC Verification Documents (Vault Protected)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Aadhaar Number</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="12-digit Aadhaar"
                    value={newAadhaarNumber}
                    onChange={(e) => setNewAadhaarNumber(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Profile Photo (500×500)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-input"
                    onChange={(e) => handleImageUpload(e, setNewProfileImage)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Aadhaar Photo (500×500)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-input"
                    onChange={(e) => handleImageUpload(e, setNewAadhaarPhoto)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">PCC Upload (Image / PDF)</label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="form-input"
                    onChange={handlePccFileUpload}
                  />
                  {newPccFileName && (
                    <span style={{ fontSize: 11, color: '#0369a1' }}>Selected: {newPccFileName}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Row 5: Salary & Bank Details */}
            <div className="otp-demo-box" style={{ marginBottom: 14 }}>
              <h4 style={{ fontSize: 13, marginBottom: 8 }}>Monthly Salary & Bank Payout Details</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Base Monthly Salary (€)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={newBaseSalary}
                    onChange={(e) => setNewBaseSalary(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Bank Account Holder</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Same as staff name"
                    value={newAccountHolder}
                    onChange={(e) => setNewAccountHolder(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. SBI / BOV / HDFC"
                    value={newBankName}
                    onChange={(e) => setNewBankName(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Account Number / IBAN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newAccountNumber}
                    onChange={(e) => setNewAccountNumber(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">IFSC / BIC Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newIbanOrIfsc}
                    onChange={(e) => setNewIbanOrIfsc(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Shop / Vendor Scoping */}
            <div className="otp-demo-box" style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Store size={15} color="#0284c7" />
                Assign Specific Shop / Vendor Scope (Optional)
              </div>
              <label className="perm-check" style={{ marginBottom: 8 }}>
                <input
                  type="checkbox"
                  checked={allShopsAccess}
                  onChange={(e) => setAllShopsAccess(e.target.checked)}
                />
                All Shops (Unrestricted across all vendors)
              </label>

              {!allShopsAccess && (
                <div className="perm-grid">
                  {shops.map((shop) => (
                    <label key={shop.id} className="perm-check">
                      <input
                        type="checkbox"
                        checked={assignedShopIds.includes(shop.id)}
                        onChange={() => toggleAssignedShop(shop.id)}
                      />
                      <span>
                        {shop.name} <small style={{ color: '#64748b' }}>({shop.zone})</small>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Granular Permissions */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label className="form-label" style={{ marginBottom: 0 }}>
                  Select Allowed Modules & Sub-Permissions *
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ fontSize: 11, padding: '4px 10px' }}
                    onClick={() => setExpandedMainIds({})}
                  >
                    Collapse All
                  </button>
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ fontSize: 11, padding: '4px 10px' }}
                    onClick={() => {
                      setSelectedMainPerms([]);
                      setSelectedSubPerms({});
                      setExpandedMainIds({});
                    }}
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                {AVAILABLE_PERMISSIONS.map((perm) => {
                  const isMainChecked = selectedMainPerms.includes(perm.id);
                  const isExpanded = Boolean(expandedMainIds[perm.id]);
                  const activeSubs = selectedSubPerms[perm.id] || [];

                  return (
                    <div key={perm.id} className="perm-module-box">
                      <div className="perm-module-head">
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                          <input
                            type="checkbox"
                            checked={isMainChecked}
                            onChange={() => toggleMainPermission(perm.id)}
                          />
                          <span>{perm.label}</span>
                          {isMainChecked && (
                            <span className="perm-badge">
                              {activeSubs.length}/{perm.subPermissions.length} sub
                            </span>
                          )}
                        </label>
                        {isMainChecked && perm.subPermissions.length > 0 && (
                          <button
                            type="button"
                            className="nav-btn"
                            style={{ padding: '3px 8px', fontSize: 11 }}
                            onClick={() =>
                              setExpandedMainIds((prev) => ({
                                ...prev,
                                [perm.id]: !isExpanded,
                              }))
                            }
                          >
                            {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            Sub-Access
                          </button>
                        )}
                      </div>

                      {isMainChecked && isExpanded && perm.subPermissions.length > 0 && (
                        <div className="perm-sub-grid">
                          {perm.subPermissions.map((sub) => (
                            <label key={sub.id} className="perm-sub-check">
                              <input
                                type="checkbox"
                                checked={activeSubs.includes(sub.id)}
                                onChange={() => toggleSubPermission(perm.id, sub.id)}
                              />
                              <span>{sub.label}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn-primary">
                {editingEmpId
                  ? 'Save Staff Profile & Permissions'
                  : 'Create Staff, Generate Link & Save Docs'}
              </button>
              {editingEmpId && (
                <button
                  type="button"
                  className="nav-btn"
                  onClick={() => {
                    resetForm();
                    setSubTab('default');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Delete Staff Confirmation Popup */}
      {pendingDeleteStaff && (
        <div className="modal-backdrop" onClick={() => setPendingDeleteStaff(null)} style={{ zIndex: 120 }}>
          <div className="auth-card" style={{ maxWidth: 410 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={22} color="#dc2626" />
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Delete Staff Member?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Remove <b>{pendingDeleteStaff.name}</b> ({pendingDeleteStaff.companyId || pendingDeleteStaff.id}) and disable their portal link?
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setPendingDeleteStaff(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteEmployee(pendingDeleteStaff.id);
                  setPendingDeleteStaff(null);
                }}
              >
                Yes, Delete Staff
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
