import { useState } from 'react';
import { X, PhoneCall, Wallet, RotateCcw, User } from 'lucide-react';

export default function CustomerProfileModal({
  customer,
  orders,
  onClose,
  onAdminAddWallet,
  onAdminRefund,
}) {
  const [walletAmount, setWalletAmount] = useState('');
  const [walletNote, setWalletNote] = useState('Admin Wallet Credit');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundOrderId, setRefundOrderId] = useState('');
  const [refundReason, setRefundReason] = useState('Order Refund');

  if (!customer) return null;

  const customerOrders = orders.filter(
    (o) =>
      o.customer === customer.contact ||
      o.customerPhone === customer.phone ||
      o.customerName === customer.name
  );
  const totalSpent = customerOrders.reduce((s, o) => s + Number(o.total || 0), 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="auth-card"
        style={{ maxWidth: 580, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {customer.avatar ? (
              <img
                src={customer.avatar}
                alt={customer.name}
                style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <div className="brand-badge" style={{ width: 52, height: 52, borderRadius: '50%' }}>
                <User size={22} />
              </div>
            )}
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>{customer.name}</h2>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {customer.email || 'No email'} • {customer.location || 'Unknown location'}
              </div>
            </div>
          </div>

          <button type="button" className="nav-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Summary Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
          <div className="otp-demo-box" style={{ marginBottom: 0, textAlign: 'center' }}>
            <div style={{ fontSize: 11 }}>Wallet Balance</div>
            <div style={{ fontSize: 19, fontWeight: 800 }}>
              €{Number(customer.walletBalance || 0).toFixed(2)}
            </div>
          </div>
          <div className="otp-demo-box" style={{ marginBottom: 0, textAlign: 'center' }}>
            <div style={{ fontSize: 11 }}>Total Orders</div>
            <div style={{ fontSize: 19, fontWeight: 800 }}>{customerOrders.length}</div>
          </div>
          <div className="otp-demo-box" style={{ marginBottom: 0, textAlign: 'center' }}>
            <div style={{ fontSize: 11 }}>Total Spent</div>
            <div style={{ fontSize: 19, fontWeight: 800 }}>€{totalSpent.toFixed(2)}</div>
          </div>
        </div>

        {customer.phone && (
          <a
            href={`tel:${customer.phone}`}
            className="btn-primary"
            style={{ width: '100%', textDecoration: 'none', marginBottom: 16 }}
          >
            <PhoneCall size={16} />
            Direct Call Customer ({customer.phone})
          </a>
        )}

        {/* Admin Add Wallet & Refund Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <form
            className="panel-card"
            style={{ padding: 14, background: '#f8fafc' }}
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(walletAmount);
              if (amt <= 0) return;
              onAdminAddWallet(customer, amt, walletNote);
              setWalletAmount('');
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Wallet size={15} color="#0284c7" />
              Add Wallet Money
            </div>
            <input
              type="number"
              step="0.5"
              min="0.5"
              className="form-input"
              style={{ padding: '8px 10px', fontSize: 13, marginBottom: 8 }}
              placeholder="Amount (€)"
              value={walletAmount}
              onChange={(e) => setWalletAmount(e.target.value)}
              required
            />
            <input
              type="text"
              className="form-input"
              style={{ padding: '8px 10px', fontSize: 13, marginBottom: 8 }}
              placeholder="Reason / Note"
              value={walletNote}
              onChange={(e) => setWalletNote(e.target.value)}
            />
            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '9px', fontSize: 13 }}>
              + Add to Wallet
            </button>
          </form>

          <form
            className="panel-card"
            style={{ padding: 14, background: '#fff7ed' }}
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(refundAmount);
              if (amt <= 0) return;
              onAdminRefund(customer, amt, refundOrderId, refundReason);
              setRefundAmount('');
              setRefundOrderId('');
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <RotateCcw size={15} color="#d97706" />
              Issue Refund
            </div>
            <input
              type="number"
              step="0.5"
              min="0.5"
              className="form-input"
              style={{ padding: '8px 10px', fontSize: 13, marginBottom: 8 }}
              placeholder="Refund (€)"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              required
            />
            <select
              className="form-input"
              style={{ padding: '8px 10px', fontSize: 13, marginBottom: 8 }}
              value={refundOrderId}
              onChange={(e) => setRefundOrderId(e.target.value)}
            >
              <option value="">Select Order (optional)</option>
              {customerOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} (€{Number(o.total).toFixed(2)})
                </option>
              ))}
            </select>
            <input
              type="text"
              className="form-input"
              style={{ padding: '8px 10px', fontSize: 13, marginBottom: 8 }}
              placeholder="Refund reason"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
            />
            <button type="submit" className="btn-secondary" style={{ width: '100%', padding: '9px', fontSize: 13 }}>
              Refund to Wallet
            </button>
          </form>
        </div>

        <h3 style={{ fontSize: 15, marginBottom: 8 }}>Recent Orders ({customerOrders.length})</h3>
        {customerOrders.length === 0 ? (
          <p className="section-subtitle">No orders from this customer yet.</p>
        ) : (
          customerOrders.map((o) => (
            <div key={o.id} className="banner-list-item">
              <div>
                <b>{o.id}</b> • {o.shopName}
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  {new Date(o.createdAt).toLocaleString()} • {o.status}
                  {o.refundedAmount ? ` • Refunded €${Number(o.refundedAmount).toFixed(2)}` : ''}
                </div>
              </div>
              <b>€{Number(o.total).toFixed(2)}</b>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
