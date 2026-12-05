import { useState } from 'react';
import { Copy, Check, Clock } from 'lucide-react';
import { AVAILABLE_PERMISSIONS } from '../../shared/services/storage';

function formatMinutes(totalMins) {
  const mins = Number(totalMins || 0);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function EmployeesSection({
  employees,
  empWorkLogs,
  onAddEmployee,
  onDeleteEmployee,
}) {
  const [subTab, setSubTab] = useState('default');
  const [newEmpId, setNewEmpId] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [newEmpShift, setNewEmpShift] = useState('09:00 AM - 06:00 PM');
  const [newEmpPerms, setNewEmpPerms] = useState(['orders', 'food']);
  const [copiedId, setCopiedId] = useState('');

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

  return (
    <div>
      <h1 className="section-title">Office Employees & Working Time</h1>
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
        <button
          type="button"
          className={`nav-btn ${subTab === 'add' ? 'active' : ''}`}
          onClick={() => setSubTab('add')}
        >
          Add Employee & Access
        </button>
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

            return (
              <div key={emp.id} className="banner-list-item" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 800 }}>
                    {emp.name} <span style={{ color: '#0284c7' }}>({emp.id})</span>{' '}
                    <span className={`status-badge ${activeSession ? 'open' : 'soon'}`}>
                      {activeSession ? 'ONLINE / WORKING' : 'OFFLINE'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {emp.roleTitle} • Shift: {emp.shiftTiming || '09:00 AM - 06:00 PM'} • Pass: <code>{emp.password}</code>
                  </div>
                  <div style={{ fontSize: 12, color: '#0369a1', fontWeight: 700, marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={13} />
                    Total Logged Working Time: {formatMinutes(completedMinutes + liveMinutes)}
                  </div>
                  <div>
                    {(emp.permissions || []).map((p) => (
                      <span key={p} className="perm-badge">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="nav-btn" onClick={() => copyEmployeeLink(emp.id)}>
                    {copiedId === emp.id ? <Check size={14} /> : <Copy size={14} />}
                    {copiedId === emp.id ? 'Copied!' : 'Copy Link'}
                  </button>
                  {!emp.isSuperAdmin && (
                    <button type="button" className="danger-btn" onClick={() => onDeleteEmployee(emp.id)}>
                      Remove
                    </button>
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

      {subTab === 'add' && (
        <div className="panel-card" style={{ maxWidth: 560 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cleanId = newEmpId.trim().toUpperCase();
              if (!cleanId || !newEmpName.trim() || !newEmpPassword) return;
              if (employees.some((emp) => emp.id.toUpperCase() === cleanId)) {
                alert('Employee ID already exists.');
                return;
              }
              onAddEmployee({
                id: cleanId,
                name: newEmpName.trim(),
                roleTitle: newEmpRole.trim() || 'Office Staff',
                shiftTiming: newEmpShift,
                password: newEmpPassword,
                permissions: newEmpPerms.length > 0 ? newEmpPerms : ['orders'],
                isSuperAdmin: false,
              });
              setNewEmpId('');
              setNewEmpName('');
              setNewEmpRole('');
              setNewEmpPassword('');
              setSubTab('default');
            }}
          >
            <div className="form-group">
              <label className="form-label">Employee ID *</label>
              <input type="text" className="form-input" placeholder="e.g. EMP102" value={newEmpId} onChange={(e) => setNewEmpId(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Employee Name *</label>
              <input type="text" className="form-input" value={newEmpName} onChange={(e) => setNewEmpName(e.target.value)} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Role Title</label>
                <input type="text" className="form-input" value={newEmpRole} onChange={(e) => setNewEmpRole(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Office Shift Timing</label>
                <input type="text" className="form-input" value={newEmpShift} onChange={(e) => setNewEmpShift(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="text" className="form-input" value={newEmpPassword} onChange={(e) => setNewEmpPassword(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Allowed Functions</label>
              <div className="perm-grid">
                {AVAILABLE_PERMISSIONS.map((perm) => (
                  <label key={perm.id} className="perm-check">
                    <input
                      type="checkbox"
                      checked={newEmpPerms.includes(perm.id)}
                      onChange={() =>
                        setNewEmpPerms((prev) =>
                          prev.includes(perm.id) ? prev.filter((p) => p !== perm.id) : [...prev, perm.id]
                        )
                      }
                    />
                    {perm.label}
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="btn-primary">
              Create Employee & Generate Link
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
