import { useState } from 'react';
import {
  Search,
  Download,
  SlidersHorizontal,
  Columns3,
  Eye,
  Printer,
  Share2,
  PhoneCall,
  MapPin,
  Store,
  User,
  Bike,
  Send,
  X,
  ShoppingBag,
  MessageSquare,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  AlertTriangle,
  Lock,
} from 'lucide-react';

const ORDER_STATUSES = [
  'Preparing',
  'Ready',
  'Pickup',
  'Flying',
  'Delivered',
  'Cancelled',
];

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Pending':
      return 'ym-st-pending'; // Red
    case 'Preparing':
    case 'Shop Accept':
      return 'ym-st-shop-accept'; // Yellow
    case 'Ready':
    case 'Boy Accept':
      return 'ym-st-boy-accept'; // Orange
    case 'Pickup':
    case 'Flying':
      return 'ym-st-pickup'; // Blue
    case 'Delivered':
      return 'ym-st-delivered'; // Green
    case 'Cancelled':
      return 'ym-st-cancelled';
    default:
      return 'ym-st-pending';
  }
}

function getPayStatusClass(payStatus) {
  const s = (payStatus || '').toLowerCase();
  if (s === 'paid' || s === 'received') return 'ym-pay-paid';
  if (s.includes('partial')) return 'ym-pay-partial';
  return 'ym-pay-unpaid';
}

export default function OrdersSection({
  orders,
  shops,
  foodItems = [],
  deliveryBoys,
  selectedVertical,
  onUpdateOrder,
  onSendOrderChat,
  onSelectCustomerFromOrder,
  headingTitle = 'All Orders',
  subPerms = ['view_orders', 'edit_status', 'assign_rider', 'chat_call', 'replace_items'],
}) {
  const canEditStatus = subPerms.includes('edit_status');
  const canAssignRider = subPerms.includes('assign_rider');
  const canChatCall = subPerms.includes('chat_call');
  const canReplaceItems = subPerms.includes('replace_items');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);

  const [visibleCols, setVisibleCols] = useState({
    orderId: true,
    customer: true,
    shop: true,
    deliveryBoy: true,
    total: true,
    status: true,
    actions: true,
  });

  const [activeOrderId, setActiveOrderId] = useState(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState(null);
  const [copiedInvoice, setCopiedInvoice] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);

  // 3-party chat state
  const [chatTarget, setChatTarget] = useState('customer'); // 'customer' | 'shop' | 'boy'
  const [chatText, setChatText] = useState('');

  // Order Item Edit / Replacement state
  const [replacingItemId, setReplacingItemId] = useState(null);
  const [codAddProductId, setCodAddProductId] = useState(foodItems[0]?.id || '');

  const filteredOrders = orders.filter((o) => {
    if (selectedVertical && selectedVertical !== 'all' && (o.vertical || 'food') !== selectedVertical) {
      return false;
    }
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.id || '').toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q) ||
      (o.customerPhone || o.customer || '').toLowerCase().includes(q) ||
      (o.shopName || '').toLowerCase().includes(q)
    );
  });

  const activeOrder = activeOrderId
    ? orders.find((o) => o.id === activeOrderId) || null
    : null;

  const invoiceOrder = invoiceOrderId
    ? orders.find((o) => o.id === invoiceOrderId) || null
    : null;

  const isCodOrder = (ord) => (ord?.paymentMethod || '').toUpperCase().includes('COD');

  const recalculateOrderTotals = (ord, nextItems) => {
    const subtotal = +nextItems.reduce((s, it) => s + Number(it.price) * it.qty, 0).toFixed(2);
    const discount = Number(ord.discount || 0);
    const taxable = Math.max(0, subtotal - discount);
    const gst = +(taxable * 0.05).toFixed(2);
    const deliveryFee = Number(ord.deliveryFee || 0);
    const platformFee = Number(ord.platformFee || 0.5);
    const tip = Number(ord.tip || 0);
    const total = +(taxable + gst + deliveryFee + platformFee + tip).toFixed(2);
    onUpdateOrder(ord.id, { items: nextItems, subtotal, gst, total });
  };

  const handleCodAddProduct = (ord) => {
    const prod = foodItems.find((f) => f.id === codAddProductId);
    if (!prod) return;
    const currentItems = ord.items || [];
    const exists = currentItems.find((i) => i.id === prod.id);
    const nextItems = exists
      ? currentItems.map((i) => (i.id === prod.id ? { ...i, qty: i.qty + 1 } : i))
      : [...currentItems, { id: prod.id, name: prod.name, qty: 1, price: Number(prod.price) }];
    recalculateOrderTotals(ord, nextItems);
  };

  const handleCodRemoveItem = (ord, itemId) => {
    const nextItems = (ord.items || []).filter((i) => i.id !== itemId);
    if (nextItems.length === 0) {
      alert('Order must have at least 1 product (or cancel the order).');
      return;
    }
    recalculateOrderTotals(ord, nextItems);
  };

  const handleReplaceItem = (ord, oldItem, newProduct) => {
    // Safety rule: Online Paid orders strictly require exact same unit price!
    if (!isCodOrder(ord) && Number(newProduct.price) !== Number(oldItem.price)) {
      alert(`Online paid order requires exact same price (€${Number(oldItem.price).toFixed(2)}).`);
      return;
    }
    const nextItems = (ord.items || []).map((it) =>
      it.id === oldItem.id
        ? { id: newProduct.id, name: newProduct.name, qty: it.qty, price: Number(newProduct.price) }
        : it
    );
    if (isCodOrder(ord)) {
      recalculateOrderTotals(ord, nextItems);
    } else {
      onUpdateOrder(ord.id, { items: nextItems });
    }
    setReplacingItemId(null);
  };

  const handleExportCsv = () => {
    const header = ['Order ID', 'Customer', 'Shop', 'Delivery Boy', 'Total (€)', 'Payment Status', 'Order Status', 'Location', 'Date'];
    const rows = filteredOrders.map((o) => {
      const rider = deliveryBoys.find((d) => d.id === o.deliveryBoyId);
      return [
        o.id,
        o.customerName || 'Customer',
        o.shopName || '',
        rider ? rider.name : 'Not Assigned',
        Number(o.total || 0).toFixed(2),
        o.paymentStatus || 'Unpaid',
        o.status || 'Pending',
        (o.location || '').replace(/,/g, ' '),
        new Date(o.createdAt).toLocaleString(),
      ];
    });
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zu-online-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildInvoiceText = (ord) => {
    const itemsText = (ord.items || [])
      .map((i) => `${i.qty}x ${i.name} - €${(i.qty * i.price).toFixed(2)}`)
      .join('\n');
    return `zu online — Invoice ${ord.id}\nDate: ${new Date(ord.createdAt).toLocaleString()}\nShop: ${ord.shopName}\nCustomer: ${ord.customerName} (${ord.customerPhone || ord.customer})\nAddress: ${ord.location}\n\nItems:\n${itemsText}\n\nSubtotal: €${Number(ord.subtotal || 0).toFixed(2)}\nGST: €${Number(ord.gst || 0).toFixed(2)}\nDelivery: €${Number(ord.deliveryFee || 0).toFixed(2)}\nPlatform Fee: €${Number(ord.platformFee || 0).toFixed(2)}\nTotal: €${Number(ord.total).toFixed(2)} (${ord.paymentMethod})`;
  };

  const handleShareInvoice = async (ord) => {
    const text = buildInvoiceText(ord);
    if (navigator.share) {
      try {
        await navigator.share({ title: `zu online Invoice ${ord.id}`, text });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedInvoice(true);
      setTimeout(() => setCopiedInvoice(false), 2500);
    } catch {
      window.prompt('Copy Invoice Text:', text);
    }
  };

  const handlePrintInvoice = (ord) => {
    const win = window.open('', '_blank', 'width=440,height=640');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <html>
        <head><title>Invoice ${ord.id}</title></head>
        <body style="font-family: sans-serif; padding: 24px; color: #0f172a;">
          <h2 style="color:#0284c7; margin-bottom:4px;">zu online — Order Invoice</h2>
          <p style="font-size:13px; color:#475569;">
            <b>Order ID:</b> ${ord.id}<br/>
            <b>Date:</b> ${new Date(ord.createdAt).toLocaleString()}<br/>
            <b>Store:</b> ${ord.shopName}<br/>
            <b>Customer:</b> ${ord.customerName} (${ord.customerPhone || ord.customer})<br/>
            <b>Location:</b> ${ord.location}
          </p>
          <hr/>
          ${(ord.items || []).map((i) => `<div style="display:flex;justify-content:space-between;margin:6px 0;"><span>${i.qty} × ${i.name}</span><b>€${(i.qty * i.price).toFixed(2)}</b></div>`).join('')}
          <hr/>
          <p style="font-size:13px;">
            Subtotal: €${Number(ord.subtotal || 0).toFixed(2)}<br/>
            GST (5%): €${Number(ord.gst || 0).toFixed(2)}<br/>
            Delivery Fee: €${Number(ord.deliveryFee || 0).toFixed(2)}<br/>
            Platform Fee: €${Number(ord.platformFee || 0).toFixed(2)}
          </p>
          <h3>Grand Total: €${Number(ord.total).toFixed(2)}</h3>
          <p style="font-size:12px;">Payment: ${ord.paymentMethod} (${ord.paymentStatus})</p>
          <script>window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <ShoppingBag size={20} color="#0284c7" />
        <h1 className="sb-page-heading" style={{ marginBottom: 0 }}>{headingTitle}</h1>
        <span className="ym-count-pill">{filteredOrders.length}</span>
      </div>

      {/* Main Table Card */}
      <div className="sb-table-card">
        <div className="ym-toolbar">
          <div className="ym-search-group">
            <input
              type="text"
              className="ym-search-input"
              placeholder="Ex: ORD-10010, name, shop..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="button" className="ym-search-btn" aria-label="Search">
              <Search size={15} />
            </button>
          </div>

          <div className="ym-toolbar-actions">
            <button type="button" className="ym-tool-btn" onClick={handleExportCsv}>
              <Download size={14} /> Export
            </button>
            <button
              type="button"
              className={`ym-tool-btn ${showFilters ? 'active' : ''}`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal size={14} /> Filter
            </button>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className={`ym-tool-btn ${showColumnsMenu ? 'active' : ''}`}
                onClick={() => setShowColumnsMenu(!showColumnsMenu)}
              >
                <Columns3 size={14} /> Columns
              </button>
              {showColumnsMenu && (
                <div className="ym-cols-dropdown">
                  {[
                    { id: 'orderId', label: 'Order ID' },
                    { id: 'customer', label: 'Customer Name' },
                    { id: 'shop', label: 'Shop Name' },
                    { id: 'deliveryBoy', label: 'Delivery Boy' },
                    { id: 'total', label: 'Total Amount' },
                    { id: 'status', label: 'Order Status' },
                    { id: 'actions', label: 'Actions' },
                  ].map((col) => (
                    <label key={col.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '4px 0', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={visibleCols[col.id]}
                        onChange={() =>
                          setVisibleCols((prev) => ({ ...prev, [col.id]: !prev[col.id] }))
                        }
                      />
                      {col.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {showFilters && (
          <div style={{ padding: '0 16px 12px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['ALL', ...ORDER_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={`nav-btn ${statusFilter === st ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12 }}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        )}

        <div className="sb-table-scroll">
          <table className="ym-orders-table">
            <thead>
              <tr>
                {visibleCols.orderId && <th>Order ID</th>}
                {visibleCols.customer && <th>Customer Name</th>}
                {visibleCols.shop && <th>Shop Name</th>}
                {visibleCols.deliveryBoy && <th>Delivery Boy</th>}
                {visibleCols.total && <th>Total Amount</th>}
                {visibleCols.status && <th>Order Status</th>}
                {visibleCols.actions && <th style={{ textAlign: 'center' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                    No orders match your filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const rider = deliveryBoys.find((d) => d.id === ord.deliveryBoyId);

                  return (
                    <tr
                      key={ord.id}
                      onClick={() => {
                        setActiveOrderId(ord.id);
                        setReplacingItemId(null);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      {visibleCols.orderId && (
                        <td>
                          <div style={{ fontWeight: 800, color: '#0369a1' }}>{ord.id}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                      )}

                      {visibleCols.customer && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="link-btn"
                            style={{ fontWeight: 700, textDecoration: 'none', color: '#0f172a' }}
                            onClick={() => onSelectCustomerFromOrder(ord)}
                            title="Open Customer Profile & Wallet"
                          >
                            {ord.customerName || 'Customer'}
                          </button>
                        </td>
                      )}

                      {visibleCols.shop && (
                        <td style={{ fontWeight: 600 }}>{ord.shopName}</td>
                      )}

                      {visibleCols.deliveryBoy && (
                        <td>
                          {rider ? (
                            <span style={{ fontWeight: 700, color: '#0f172a' }}>{rider.name}</span>
                          ) : (
                            <span style={{ fontSize: 12, color: '#94a3b8' }}>Not Assigned</span>
                          )}
                        </td>
                      )}

                      {visibleCols.total && (
                        <td>
                          <div style={{ fontWeight: 700 }}>€{Number(ord.total).toFixed(2)}</div>
                          <div className={getPayStatusClass(ord.paymentStatus)}>
                            {ord.paymentStatus || 'Unpaid'}
                          </div>
                        </td>
                      )}

                      {visibleCols.status && (
                        <td>
                          <span className={`ym-status-pill ${getStatusBadgeClass(ord.status)}`}>
                            {ord.status || 'Pending'}
                          </span>
                        </td>
                      )}

                      {visibleCols.actions && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                            <button
                              type="button"
                              className="ym-icon-btn-eye"
                              title="Open Full Order Details"
                              onClick={() => {
                                setActiveOrderId(ord.id);
                                setReplacingItemId(null);
                              }}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              className="ym-icon-btn-print"
                              title="Print / Share Invoice"
                              onClick={() => setInvoiceOrderId(ord.id)}
                            >
                              <Printer size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================
          1) FULL ORDER DETAILS & 3-PARTY CHAT / SMART ITEM EDITOR
         ========================================================= */}
      {activeOrder && (
        <div className="modal-backdrop" onClick={() => setActiveOrderId(null)}>
          <div
            className="auth-card"
            style={{ maxWidth: 760, maxHeight: '92vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const shop = shops.find((s) => s.name === activeOrder.shopName || s.id === activeOrder.shopId);
              const rider = deliveryBoys.find((d) => d.id === activeOrder.deliveryBoyId);
              const custPhone = activeOrder.customerPhone || activeOrder.customer;
              const isCod = isCodOrder(activeOrder);
              const threads = activeOrder.chatThreads || { customer: [], shop: [], boy: [] };
              const activeThread = threads[chatTarget] || [];

              return (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Order {activeOrder.id}</h2>
                        <span className={`ym-status-pill ${getStatusBadgeClass(activeOrder.status)}`}>
                          {activeOrder.status || 'Pending'}
                        </span>
                        <span className="perm-badge" style={{ marginTop: 0 }}>
                          {isCod ? 'COD Order' : 'Online Paid'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        {new Date(activeOrder.createdAt).toLocaleString()} • {activeOrder.paymentMethod}
                      </div>
                    </div>
                    <button type="button" className="nav-btn" onClick={() => setActiveOrderId(null)}>
                      <X size={16} />
                    </button>
                  </div>

                  {/* 3-Party Direct Call & Details */}
                  <div className="order-detail-grid">
                    {/* Customer */}
                    <div className="detail-subcard">
                      <div className="detail-heading"><User size={14} /> Customer</div>
                      <div style={{ marginTop: 6 }}>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => onSelectCustomerFromOrder(activeOrder)}
                        >
                          {activeOrder.customerName || 'Customer'} (Profile & Wallet)
                        </button>
                      </div>
                      <div style={{ fontSize: 12, marginTop: 4 }}>
                        Mobile: <b>{custPhone || '-'}</b>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4, marginTop: 4, fontSize: 12 }}>
                        <MapPin size={13} color="#0284c7" style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{activeOrder.location}</span>
                      </div>
                      {custPhone && (
                        <a href={`tel:${custPhone}`} className="btn-primary" style={{ padding: '6px 10px', fontSize: 12, textDecoration: 'none', marginTop: 8 }}>
                          <PhoneCall size={12} /> Call Customer
                        </a>
                      )}
                    </div>

                    {/* Shop */}
                    <div className="detail-subcard">
                      <div className="detail-heading"><Store size={14} /> Shop</div>
                      <div style={{ marginTop: 6, fontWeight: 700 }}>{shop?.name || activeOrder.shopName}</div>
                      <div style={{ fontSize: 12 }}>Zone: {shop?.zone || '-'}</div>
                      <div style={{ fontSize: 12 }}>Phone: <b>{shop?.phone || '-'}</b></div>
                      {shop?.phone && (
                        <a href={`tel:${shop.phone}`} className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12, textDecoration: 'none', marginTop: 8 }}>
                          <PhoneCall size={12} /> Call Shop
                        </a>
                      )}
                    </div>

                    {/* Delivery Boy */}
                    <div className="detail-subcard">
                      <div className="detail-heading"><Bike size={14} /> Delivery Boy</div>
                      <div style={{ marginTop: 6, fontWeight: 700 }}>
                        {rider ? rider.name : 'Not Assigned'}
                      </div>
                      <div style={{ fontSize: 12 }}>
                        {rider ? `${rider.vehicle} • ${rider.phone}` : 'Assign a rider below'}
                      </div>
                      {rider?.phone && (
                        <a href={`tel:${rider.phone}`} className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12, textDecoration: 'none', marginTop: 8 }}>
                          <PhoneCall size={12} /> Call Delivery Boy
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Order Status & Rider Assign/Unassign */}
                  {(canEditStatus || canAssignRider) && (
                    <div className="order-controls-row">
                      {canEditStatus && (
                        <div>
                          <label className="form-label">Order Status Pipeline (Notifies Customer)</label>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {ORDER_STATUSES.map((st) => {
                              const isDeliveredLockedCancel =
                                activeOrder.status === 'Delivered' && st === 'Cancelled';
                              const isActiveSt =
                                activeOrder.status === st ||
                                (st === 'Preparing' &&
                                  (activeOrder.status === 'Pending' ||
                                    activeOrder.status === 'Shop Accept')) ||
                                (st === 'Ready' && activeOrder.status === 'Boy Accept');

                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isDeliveredLockedCancel}
                                  className={`ym-status-pill ${getStatusBadgeClass(st)}`}
                                  style={{
                                    border: isActiveSt ? '2px solid #0f172a' : '1px solid transparent',
                                    cursor: isDeliveredLockedCancel ? 'not-allowed' : 'pointer',
                                    opacity: isDeliveredLockedCancel ? 0.45 : 1,
                                    padding: '6px 11px',
                                  }}
                                  onClick={() => {
                                    if (isDeliveredLockedCancel) return;
                                    if (activeOrder.status === st) return;
                                    setPendingStatusChange({ order: activeOrder, nextStatus: st });
                                  }}
                                >
                                  {isDeliveredLockedCancel && (
                                    <Lock size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
                                  )}
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                          {activeOrder.status === 'Delivered' && (
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', marginTop: 6 }}>
                              🔒 Delivered orders are locked in Accounts & cannot be cancelled even by Admin.
                            </div>
                          )}
                        </div>
                      )}

                      {canAssignRider && (
                        <div>
                          <label className="form-label">Assign / Unassign Delivery Boy</label>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <select
                              className="form-input"
                              style={{ width: 'auto', minWidth: 220, padding: '7px 10px', fontSize: 13 }}
                              value={activeOrder.deliveryBoyId || ''}
                              onChange={(e) => onUpdateOrder(activeOrder.id, { deliveryBoyId: e.target.value })}
                            >
                              <option value="">-- Select Delivery Boy --</option>
                              {deliveryBoys.map((db) => (
                                <option key={db.id} value={db.id}>
                                  {db.name} ({db.zone})
                                </option>
                              ))}
                            </select>
                            {activeOrder.deliveryBoyId && (
                              <button
                                type="button"
                                className="danger-btn"
                                onClick={() => onUpdateOrder(activeOrder.id, { deliveryBoyId: '' })}
                              >
                                Unassign
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Smart Order Products Editor (COD vs Online Paid Rules!) */}
                  <div className="detail-subcard" style={{ marginTop: 14, background: '#f8fafc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                      <div className="detail-heading">
                        Ordered Products ({(activeOrder.items || []).length})
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: isCod ? '#0284c7' : '#d97706' }}>
                        {isCod
                          ? 'COD Rule: Any product can be edited or added'
                          : 'Online Paid Rule: Unavailable item can ONLY be replaced with same-price product'}
                      </span>
                    </div>

                    {(activeOrder.items || []).map((it) => {
                      const samePriceOptions = foodItems.filter(
                        (f) => f.id !== it.id && Number(f.price) === Number(it.price)
                      );
                      const replaceCandidates = isCod
                        ? foodItems.filter((f) => f.id !== it.id)
                        : samePriceOptions;

                      return (
                        <div key={it.id} className="banner-list-item" style={{ background: '#fff', flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                            <div>
                              <b>{it.qty} × {it.name}</b>
                              <div style={{ fontSize: 12, color: '#64748b' }}>
                                Unit Price: €{Number(it.price).toFixed(2)} • Line Total: €{(it.qty * it.price).toFixed(2)}
                              </div>
                            </div>

                            {canReplaceItems && (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="nav-btn"
                                  style={{ padding: '5px 10px', fontSize: 12 }}
                                  onClick={() => setReplacingItemId(replacingItemId === it.id ? null : it.id)}
                                >
                                  <RefreshCw size={12} /> Replace (Unavailable)
                                </button>
                                {isCod && (
                                  <button
                                    type="button"
                                    className="danger-btn"
                                    onClick={() => handleCodRemoveItem(activeOrder, it.id)}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {replacingItemId === it.id && (
                            <div style={{ padding: 10, background: '#f0f9ff', borderRadius: 8, border: '1px solid #bae6fd' }}>
                              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: '#0369a1' }}>
                                {isCod
                                  ? 'Select replacement product (COD allows any product):'
                                  : `Select same-price replacement (€${Number(it.price).toFixed(2)} only):`}
                              </div>
                              {replaceCandidates.length === 0 ? (
                                <div style={{ fontSize: 12, color: '#b91c1c' }}>
                                  No other product available at €{Number(it.price).toFixed(2)}. Issue a wallet refund from Customer Profile instead.
                                </div>
                              ) : (
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                  {replaceCandidates.map((cand) => (
                                    <button
                                      key={cand.id}
                                      type="button"
                                      className="nav-btn"
                                      style={{ padding: '5px 10px', fontSize: 12 }}
                                      onClick={() => handleReplaceItem(activeOrder, it, cand)}
                                    >
                                      {cand.name} (€{Number(cand.price).toFixed(2)})
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* COD Only: Add Any New Product */}
                    {canReplaceItems && isCod && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                        <select
                          className="form-input"
                          style={{ flex: 1, minWidth: 200, padding: '7px 10px', fontSize: 13 }}
                          value={codAddProductId}
                          onChange={(e) => setCodAddProductId(e.target.value)}
                        >
                          {foodItems.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name} (€{Number(f.price).toFixed(2)})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '8px 14px', fontSize: 12 }}
                          onClick={() => handleCodAddProduct(activeOrder)}
                        >
                          <Plus size={14} /> Add Product (COD)
                        </button>
                      </div>
                    )}

                    <div style={{ marginTop: 10, fontWeight: 800, textAlign: 'right', fontSize: 15 }}>
                      Order Grand Total: €{Number(activeOrder.total).toFixed(2)}
                    </div>
                  </div>

                  {/* 3-Party Direct In-App Chat (Customer / Shop / Delivery Boy) */}
                  {canChatCall && (
                    <div className="detail-subcard" style={{ marginTop: 14 }}>
                    <div className="detail-heading" style={{ marginBottom: 10 }}>
                      <MessageSquare size={14} /> Direct In-App Message / Chat (Customer, Shop & Delivery Boy)
                    </div>

                    <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                      {[
                        { id: 'customer', label: 'Customer Chat' },
                        { id: 'shop', label: 'Shop Chat' },
                        { id: 'boy', label: 'Delivery Boy Chat' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          className={`nav-btn ${chatTarget === tab.id ? 'active' : ''}`}
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => setChatTarget(tab.id)}
                        >
                          {tab.label} ({(threads[tab.id] || []).length})
                        </button>
                      ))}
                    </div>

                    <div className="ym-chat-box">
                      {activeThread.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#94a3b8' }}>
                          No messages sent to {chatTarget} on this order yet.
                        </div>
                      ) : (
                        activeThread.map((m) => (
                          <div key={m.id} className="ym-chat-bubble">
                            <div>{m.text}</div>
                            <div style={{ fontSize: 10, opacity: 0.75, marginTop: 2 }}>
                              {new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chatText.trim()) return;
                        onSendOrderChat(activeOrder.id, chatTarget, chatText.trim());
                        setChatText('');
                      }}
                      style={{ display: 'flex', gap: 8, marginTop: 8 }}
                    >
                      <input
                        type="text"
                        className="form-input"
                        style={{ padding: '8px 11px', fontSize: 13 }}
                        placeholder={`Message ${chatTarget} inside app...`}
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                      />
                      <button type="submit" className="btn-primary" style={{ padding: '8px 14px', fontSize: 13 }}>
                        <Send size={14} /> Send
                      </button>
                    </form>
                  </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* =========================================================
          2) INVOICE PRINT & SHARE MODAL (Second Action Icon)
         ========================================================= */}
      {invoiceOrder && (
        <div className="modal-backdrop" onClick={() => setInvoiceOrderId(null)}>
          <div className="auth-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Invoice • {invoiceOrder.id}</h2>
              <button type="button" className="nav-btn" onClick={() => setInvoiceOrderId(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="detail-subcard" style={{ fontSize: 13 }}>
              <div><b>Shop:</b> {invoiceOrder.shopName}</div>
              <div><b>Customer:</b> {invoiceOrder.customerName} ({invoiceOrder.customerPhone || invoiceOrder.customer})</div>
              <div><b>Address:</b> {invoiceOrder.location}</div>
              <hr style={{ margin: '10px 0', borderColor: '#e2e8f0' }} />
              {(invoiceOrder.items || []).map((i) => (
                <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>{i.qty} × {i.name}</span>
                  <b>€{(i.qty * i.price).toFixed(2)}</b>
                </div>
              ))}
              <hr style={{ margin: '10px 0', borderColor: '#e2e8f0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal + GST + Fees</span>
                <b>€{Number(invoiceOrder.total).toFixed(2)}</b>
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                Payment: {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => handlePrintInvoice(invoiceOrder)}
              >
                <Printer size={16} /> Print Invoice
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleShareInvoice(invoiceOrder)}
              >
                {copiedInvoice ? <Check size={16} /> : <Share2 size={16} />}
                {copiedInvoice ? 'Copied!' : 'Share Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          3) ORDER STATUS CHANGE CONFIRMATION POPUP
         ========================================================= */}
      {pendingStatusChange && (
        <div
          className="modal-backdrop"
          onClick={() => setPendingStatusChange(null)}
          style={{ zIndex: 120 }}
        >
          <div
            className="auth-card"
            style={{ maxWidth: 430 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: '#e0f2fe',
                  color: '#0284c7',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={22} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Confirm Order Status Update?</h3>
            </div>
            <p className="section-subtitle" style={{ marginBottom: 14, lineHeight: 1.5 }}>
              Change <b>{pendingStatusChange.order.id}</b> ({pendingStatusChange.order.shopName}) from{' '}
              <b>{pendingStatusChange.order.status}</b> to{' '}
              <b style={{ color: '#0284c7' }}>{pendingStatusChange.nextStatus}</b>?
            </p>
            <div className="otp-demo-box" style={{ fontSize: 12, marginBottom: 16 }}>
              <div>• Customer <b>{pendingStatusChange.order.customerName}</b> will receive an instant notification.</div>
              <div>• Customer home live tracker bar updates immediately.</div>
              {pendingStatusChange.nextStatus === 'Delivered' && (
                <div style={{ color: '#16a34a', fontWeight: 700, marginTop: 4 }}>
                  • Delivered order will enter Settlements & Accounts and cannot be cancelled afterwards.
                </div>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingStatusChange(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onUpdateOrder(pendingStatusChange.order.id, {
                    status: pendingStatusChange.nextStatus,
                  });
                  setPendingStatusChange(null);
                }}
              >
                Confirm & Notify Customer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
