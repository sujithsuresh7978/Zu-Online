import { useState } from 'react';
import { Copy, Check, Clock, ShieldCheck, Store, Edit2, ChevronDown, ChevronRight } from 'lucide-react';
import { AVAILABLE_PERMISSIONS } from '../../shared/services/storage';

function formatMinutes(totalMins) {
  const mins = Number(totalMins || 0);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function buildDefaultSubPerms(mainId) {
  const def = AVAILABLE_PERMISSIONS.find((p) => p.id === mainId);
  if (!def) return [];
  // Default cautiously to the first basic/view sub-permission when freshly enabled
  return def.subPermissions?.[0] ? [def.subPermissions[0].id] : [];
}

export default function EmployeesSection({
  employees,
  shops = [],
  empWorkLogs,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
  subPerms = ['view_employees', 'manage_employees'],
}) {
  const canManage = subPerms.includes('manage_employees');
  const [subTab, setSubTab] = useState('default');
  const [editingEmpId, setEditingEmpId] = useState(null);

  const [newEmpId, setNewEmpId] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [newEmpShift, setNewEmpShift] = useState('09:00 AM - 06:00 PM');

  // Granular permissions state (start cleanly unchecked by default when creating new staff)
  const [selectedMainPerms, setSelectedMainPerms] = useState([]);
  const [selectedSubPerms, setSelectedSubPerms] = useState({});
  const [allShopsAccess, setAllShopsAccess] = useState(true);
  const [assignedShopIds, setAssignedShopIds] = useState([]);
  const [expandedMainIds, setExpandedMainIds] = useState({});
  const [copiedId, setCopiedId] = useState('');

  const resetForm = () => {
    setEditingEmpId(null);
    setNewEmpId('');
    setNewEmpName('');
    setNewEmpRole('');
    setNewEmpPassword('');
    setNewEmpShift('09:00 AM - 06:00 PM');
    setSelectedMainPerms([]);
    setSelectedSubPerms({});
    setAllShopsAccess(true);
    setAssignedShopIds([]);
    setExpandedMainIds({});
  };

  const openEditEmployee = (emp) => {
    setEditingEmpId(emp.id);
    setNewEmpId(emp.id);
    setNewEmpName(emp.name || '');
    setNewEmpRole(emp.roleTitle || '');
    setNewEmpPassword(emp.password || '');
    setNewEmpShift(emp.shiftTiming || '09:00 AM - 06:00 PM');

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

  const copyEmployeeLink = async (empId) => {
    const link = `${window.location.origin}/staff?emp=${encodeURIComponent(empId)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(empId);
      setTimeout(() => setCopiedId(''), 2500);
    } catch {
      window.prompt('Copy this employee login link:', link);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = newEmpId.trim().toUpperCase();
    if (!cleanId || !newEmpName.trim() || !newEmpPassword) return;

    if (!editingEmpId && employees.some((emp) => emp.id.toUpperCase() === cleanId)) {
      alert('Employee ID already exists.');
      return;
    }

    if (selectedMainPerms.length === 0) {
      alert('Please select at least one allowed function for this employee.');
      return;
    }

    const cleanedSubPerms = {};
    selectedMainPerms.forEach((mId) => {
      cleanedSubPerms[mId] = selectedSubPerms[mId] || [];
    });

    const payload = {
      id: cleanId,
      name: newEmpName.trim(),
      roleTitle: newEmpRole.trim() || 'Office Staff',
      shiftTiming: newEmpShift,
      password: newEmpPassword,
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

    resetForm();
    setSubTab('default');
  };

  return (
    <div>
      <h1 className="section-title">Office Employees & Granular Access</h1>
      <div className="subtab-bar">
        <button
          type="button"
          className={`nav-btn ${subTab === 'default' ? 'active' : ''}`}
          onClick={() => setSubTab('default')}
        >
          Employees & Links ({employees.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${subTab === 'working_time' ? 'active' : ''}`}
          onClick={() => setSubTab('working_time')}
        >
          Working Time & Attendance ({empWorkLogs.length})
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
            {editingEmpId ? `Editing: ${editingEmpId}` : 'Add Employee & Access'}
          </button>
        )}
      </div>

      {subTab === 'default' && (
        <div className="panel-card">
          {employees.map((emp) => {
            const logsForEmp = empWorkLogs.filter((l) => l.employeeId === emp.id);
            const activeSession = logsForEmp.find((l) => !l.clockOutAt);
            const completedMinutes = logsForEmp.reduce((s, l) => s + Number(l.durationMinutes || 0), 0);
            const liveMinutes = activeSession
              ? Math.max(0, Math.floor((Date.now() - new Date(activeSession.clockInAt).getTime()) / 60000))
              : 0;
            const empShopNames =
              !emp.isSuperAdmin && (emp.assignedShopIds || []).length > 0
                ? emp.assignedShopIds
                    .map((sid) => shops.find((s) => s.id === sid)?.name || sid)
                    .join(', ')
                : 'All Shops';

            return (
              <div key={emp.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800 }}>
                    {emp.name} <span style={{ color: '#0284c7' }}>({emp.id})</span>{' '}
                    <span className={`status-badge ${activeSession ? 'open' : 'soon'}`}>
                      {activeSession ? 'ONLINE / WORKING' : 'OFFLINE'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    {emp.roleTitle} • Shift: {emp.shiftTiming || '09:00 AM - 06:00 PM'} • Pass: <code>{emp.password}</code>
                  </div>
                  <div style={{ fontSize: 12, color: '#0369a1', fontWeight: 700, marginTop: 4, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} />
                      Logged Time: {formatMinutes(completedMinutes + liveMinutes)}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Store size={13} />
                      Vendor Scope: {empShopNames}
                    </span>
                  </div>
                  <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(emp.permissions || []).map((p) => {
                      const subs = emp.subPermissions?.[p];
                      const subLabel =
                        !emp.isSuperAdmin && Array.isArray(subs)
                          ? ` (${subs.length} sub)`
                          : '';
                      return (
                        <span key={p} className="perm-badge">
                          {p}{subLabel}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="nav-btn" onClick={() => copyEmployeeLink(emp.id)}>
                    {copiedId === emp.id ? <Check size={14} /> : <Copy size={14} />}
                    {copiedId === emp.id ? 'Copied!' : 'Copy Link'}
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
                        onClick={() => onDeleteEmployee(emp.id)}
                      >
                        Remove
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
          <h3 style={{ marginBottom: 12 }}>Employee Clock-In / Clock-Out Working Time Logs</h3>
          {empWorkLogs.length === 0 ? (
            <p className="section-subtitle">
              Working time is automatically tracked whenever an employee logs into or logs out of the Staff Portal.
            </p>
          ) : (
            empWorkLogs.map((log) => {
              const liveMins = !log.clockOutAt
                ? Math.max(0, Math.floor((Date.now() - new Date(log.clockInAt).getTime()) / 60000))
                : Number(log.durationMinutes || 0);
              return (
                <div key={log.id} className="banner-list-item">
                  <div>
                    <b>{log.employeeName}</b> ({log.employeeId})
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      Clock In: {new Date(log.clockInAt).toLocaleString()} •{' '}
                      {log.clockOutAt ? `Clock Out: ${new Date(log.clockOutAt).toLocaleString()}` : 'Currently Working'}
                    </div>
                  </div>
                  <span className={`status-badge ${log.clockOutAt ? 'soon' : 'open'}`}>
                    {formatMinutes(liveMins)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'add' && canManage && (
        <div className="panel-card" style={{ maxWidth: 780 }}>
          <h3 style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#0284c7" />
            {editingEmpId ? `Edit Employee Access (${editingEmpId})` : 'Create Employee & Granular Permissions'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Employee ID *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. EMP102"
                  value={newEmpId}
                  onChange={(e) => setNewEmpId(e.target.value)}
                  disabled={Boolean(editingEmpId)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employee Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Role Title</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Shop Coordinator"
                  value={newEmpRole}
                  onChange={(e) => setNewEmpRole(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Office Shift Timing</label>
                <input
                  type="text"
                  className="form-input"
                  value={newEmpShift}
                  onChange={(e) => setNewEmpShift(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  type="text"
                  className="form-input"
                  value={newEmpPassword}
                  onChange={(e) => setNewEmpPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Shop / Vendor Scoping */}
            <div className="otp-demo-box" style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Store size={15} color="#0284c7" />
                Assign Specific Shop / Vendor Scope (Optional)
              </div>
              <p style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                Restrict this employee so they ONLY see orders, vendors, and food menu items for the selected shop(s) — e.g. instead of all shops.
              </p>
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

            {/* Expandable Main Category + Sub-Permission Selection */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label className="form-label" style={{ marginBottom: 0 }}>
                  Select Main Category & Specific Sub-Permissions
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
                {editingEmpId ? 'Save Employee Permissions' : 'Create Employee & Generate Link'}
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
    </div>
  );
}
