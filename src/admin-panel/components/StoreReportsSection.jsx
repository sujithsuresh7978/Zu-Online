import { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Filter,
  Info,
  Receipt,
  RefreshCw,
  Search,
  Store,
  Wallet,
  XCircle,
} from 'lucide-react';

export const REPORT_SUB_PAGES = [
  { id: 'expense', label: 'Expense Report' },
  { id: 'disbursement', label: 'Disbursement Report' },
  { id: 'transaction', label: 'Transaction Report' },
];

function isWithinTimeRange(dateIso, rangeKey) {
  if (!rangeKey || rangeKey === 'all') return true;
  const d = new Date(dateIso || Date.now());
  if (Number.isNaN(d.getTime())) return true;
  const now = new Date();
  if (rangeKey === 'today') {
    return d.toDateString() === now.toDateString();
  }
  if (rangeKey === 'week') {
    const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays <= 7;
  }
  if (rangeKey === 'month') {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }
  return true;
}

function triggerCsvDownload(filename, headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function StoreReportsSection({
  activeSubPage = 'transaction',
  onChangeSubPage,
  orders = [],
  shops = [],
  foodItems = [],
  isVendorScoped = false,
}) {
  const [selectedShopFilter, setSelectedShopFilter] = useState(
    isVendorScoped && shops[0] ? shops[0].id : 'ALL'
  );

  // Filters
  const [timeFilter, setTimeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [payMethodFilter, setPayMethodFilter] = useState('all');
  const [searchId, setSearchId] = useState('');

  const scopedShops = useMemo(() => {
    if (selectedShopFilter === 'ALL') return shops;
    return shops.filter((s) => s.id === selectedShopFilter);
  }, [shops, selectedShopFilter]);

  const scopedShopIds = useMemo(
    () => new Set(scopedShops.map((s) => s.id)),
    [scopedShops]
  );

  const shopById = useMemo(
    () => Object.fromEntries(shops.map((s) => [s.id, s])),
    [shops]
  );

  const relevantOrders = useMemo(() => {
    return orders.filter((o) => {
      if (selectedShopFilter !== 'ALL') {
        const shopMatch =
          o.shopId === selectedShopFilter ||
          (shopById[selectedShopFilter] && o.shopName === shopById[selectedShopFilter].name);
        if (!shopMatch) return false;
      } else if (isVendorScoped && scopedShopIds.size > 0 && !scopedShopIds.has(o.shopId)) {
        return false;
      }
      if (!isWithinTimeRange(o.createdAt, timeFilter)) return false;
      return true;
    });
  }, [orders, selectedShopFilter, isVendorScoped, scopedShopIds, shopById, timeFilter]);

  // =========================================================
  // 1. EXPENSE REPORT COMPUTATION
  // =========================================================
  const expenseRows = useMemo(() => {
    const out = [];
    relevantOrders.forEach((o) => {
      const shop = shopById[o.shopId] || shops.find((s) => s.name === o.shopName);
      const couponDisc = Number(o.discount || 0);
      const itemSavings = (o.items || []).reduce((sum, it) => {
        const product = foodItems.find((f) => f.id === it.id);
        const orig = Number(product?.originalPrice || 0);
        const cur = Number(it.price || 0);
        return orig > cur ? sum + (orig - cur) * Number(it.qty || 1) : sum;
      }, 0);
      const freeDelExpense =
        shop?.freeDelivery && Number(o.deliveryFee || 0) === 0 ? 2.5 : 0;

      const totalExpense = Number((couponDisc + itemSavings + freeDelExpense).toFixed(2));
      if (totalExpense <= 0) return;

      const types = [];
      if (couponDisc > 0) {
        types.push(o.couponCode ? `Coupon (${o.couponCode})` : 'Coupon Discount');
      }
      if (freeDelExpense > 0) types.push('Free Delivery');
      if (itemSavings > 0) types.push('Item Discount');

      out.push({
        id: o.id,
        date: o.createdAt,
        expenseType: types.join(' + '),
        customerName: o.customerName || o.customer || 'Customer',
        storeName: o.shopName || shop?.name || 'zu Store',
        amount: totalExpense,
      });
    });
    const q = searchId.trim().toLowerCase();
    return q
      ? out.filter(
          (r) =>
            r.id.toLowerCase().includes(q) ||
            r.customerName.toLowerCase().includes(q) ||
            r.expenseType.toLowerCase().includes(q)
        )
      : out;
  }, [relevantOrders, shopById, shops, foodItems, searchId]);

  // =========================================================
  // 2. DISBURSEMENT REPORT COMPUTATION
  // =========================================================
  const disbursementSummary = useMemo(() => {
    const deliveredOrders = relevantOrders.filter((o) => o.status === 'Delivered');
    const cancelledOrders = relevantOrders.filter((o) =>
      ['Cancelled', 'Rejected'].includes(o.status)
    );

    const netEarnedDelivered = deliveredOrders.reduce((sum, o) => {
      const shop = shopById[o.shopId] || shops.find((s) => s.name === o.shopName);
      const commPct = Number(shop?.commissionPercent ?? 15);
      const subtotal = Number(o.subtotal ?? o.total ?? 0);
      const storeDisc = Number(o.discount || 0);
      const baseNet = Math.max(0, subtotal - storeDisc);
      const commAmt = (baseNet * commPct) / 100;
      const refund = Number(o.refundedAmount || 0);
      return sum + Math.max(0, baseNet - commAmt - refund);
    }, 0);

    const allWithdrawals = [];
    scopedShops.forEach((s) => {
      (s.withdrawals || []).forEach((w) => {
        if (!isWithinTimeRange(w.date, timeFilter)) return;
        allWithdrawals.push({
          ...w,
          shopName: s.name,
          status: w.status || 'Completed',
        });
      });
    });

    const completedDisb = allWithdrawals
      .filter((w) => w.status !== 'Cancelled' && w.status !== 'Pending')
      .reduce((s, w) => s + Number(w.amount || 0), 0);

    const cancelledTxTotal = cancelledOrders.reduce(
      (s, o) => s + Number(o.subtotal ?? o.total ?? 0),
      0
    );

    const pendingDisb = Math.max(0, netEarnedDelivered - completedDisb);

    const q = searchId.trim().toLowerCase();
    const filteredList = allWithdrawals.filter((w) => {
      if (
        payMethodFilter !== 'all' &&
        !(w.method || '').toLowerCase().includes(payMethodFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        statusFilter !== 'all' &&
        (w.status || 'Completed').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        return (
          String(w.id || '').toLowerCase().includes(q) ||
          String(w.shopName || '').toLowerCase().includes(q) ||
          String(w.method || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return {
      pendingDisb: Number(pendingDisb.toFixed(2)),
      completedDisb: Number(completedDisb.toFixed(2)),
      cancelledTxTotal: Number(cancelledTxTotal.toFixed(2)),
      rows: filteredList,
    };
  }, [relevantOrders, scopedShops, shopById, shops, timeFilter, payMethodFilter, statusFilter, searchId]);

  // =========================================================
  // 3. TRANSACTION REPORT COMPUTATION
  // =========================================================
  const transactionSummary = useMemo(() => {
    const mapped = relevantOrders.map((o) => {
      const shop = shopById[o.shopId] || shops.find((s) => s.name === o.shopName);
      const itemAmount = Number(o.subtotal ?? 0) ||
        (o.items || []).reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
      const itemDiscount = (o.items || []).reduce((s, it) => {
        const product = foodItems.find((f) => f.id === it.id);
        const orig = Number(product?.originalPrice || 0);
        const cur = Number(it.price || 0);
        return orig > cur ? s + (orig - cur) * Number(it.qty || 1) : s;
      }, 0);
      const vatTax = Number(o.gst || 0);
      const storeDiscount = Number(o.discount || 0);
      const commPct = Number(shop?.commissionPercent ?? 15);
      const netBase = Math.max(0, itemAmount - storeDiscount);
      const netCommission = Number(((netBase * commPct) / 100).toFixed(2));
      const refund = Number(o.refundedAmount || 0);
      const storeEarning =
        o.status === 'Cancelled' || o.status === 'Rejected'
          ? 0
          : Number(Math.max(0, netBase - netCommission - refund).toFixed(2));

      return {
        id: o.id,
        createdAt: o.createdAt,
        status: o.status || 'Pending',
        storeName: o.shopName || shop?.name || 'zu Kitchen',
        itemAmount: Number(itemAmount.toFixed(2)),
        itemDiscount: Number(itemDiscount.toFixed(2)),
        vatTax: Number(vatTax.toFixed(2)),
        storeDiscount: Number(storeDiscount.toFixed(2)),
        netCommission,
        storeEarning,
        refund,
      };
    });

    const deliveredRows = mapped.filter((r) => r.status === 'Delivered');
    const missingRows = mapped.filter((r) =>
      ['Cancelled', 'Rejected'].includes(r.status)
    );

    const totalEarnings = deliveredRows.reduce((s, r) => s + r.storeEarning, 0);
    const missingTotal = missingRows.reduce((s, r) => s + r.itemAmount, 0);
    const completedCount = deliveredRows.length;
    const totalItemAmount = mapped
      .filter((r) => !['Cancelled', 'Rejected'].includes(r.status))
      .reduce((s, r) => s + r.itemAmount, 0);

    const q = searchId.trim().toLowerCase();
    const visibleRows = mapped.filter((r) => {
      if (statusFilter === 'missing') {
        if (!['Cancelled', 'Rejected'].includes(r.status)) return false;
      } else if (statusFilter !== 'all' && r.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        return (
          r.id.toLowerCase().includes(q) ||
          r.storeName.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return {
      totalEarnings: Number(totalEarnings.toFixed(2)),
      missingTotal: Number(missingTotal.toFixed(2)),
      missingCount: missingRows.length,
      completedCount,
      totalItemAmount: Number(totalItemAmount.toFixed(2)),
      rows: visibleRows,
    };
  }, [relevantOrders, shopById, shops, foodItems, statusFilter, searchId]);

  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    marginBottom: 18,
  };

  return (
    <div>
      {/* Top Bar: Report Sub-Navigation Pills + Shop Filter (for Super Admin) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {REPORT_SUB_PAGES.map((sub) => {
            const active = activeSubPage === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                className={`nav-btn ${active ? 'active' : ''}`}
                style={{ fontSize: 13, padding: '7px 14px' }}
                onClick={() => {
                  setSearchId('');
                  setStatusFilter('all');
                  onChangeSubPage?.(sub.id);
                }}
              >
                {sub.id === 'expense' && <Receipt size={14} />}
                {sub.id === 'disbursement' && <Wallet size={14} />}
                {sub.id === 'transaction' && <BarChart3 size={14} />}
                {sub.label}
              </button>
            );
          })}
        </div>

        {!isVendorScoped && shops.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={15} color="#0891b2" />
            <select
              className="form-input"
              style={{ minWidth: 210, padding: '7px 12px', fontSize: 13, fontWeight: 600 }}
              value={selectedShopFilter}
              onChange={(e) => setSelectedShopFilter(e.target.value)}
              aria-label="Filter reports by Vendor"
            >
              <option value="ALL">All Vendors / Stores ({shops.length})</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.zone})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* =========================================================
          REPORT 1: EXPENSE REPORT (Screenshot 1)
         ========================================================= */}
      {activeSubPage === 'expense' && (
        <div>
          <div style={{ marginBottom: 14 }}>
            <h1 className="sb-page-heading" style={{ margin: '0 0 6px', fontSize: 20 }}>
              Expense Report
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
              This report will show all the orders in which the store discount has been used. The store discounts are:
              <br />
              Free delivery, Coupon discount &amp; item discounts (partial according to order commission).
            </p>
          </div>

          <div style={cardStyle}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 12 }}>
              Search Data
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                flexWrap: 'wrap',
              }}
            >
              <select
                className="form-input"
                style={{ maxWidth: 320 }}
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week (Last 7 Days)</option>
                <option value="month">This Month</option>
              </select>

              <button
                type="button"
                onClick={() => setTimeFilter((v) => v)}
                style={{
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 44px',
                  fontSize: 13.5,
                  fontWeight: 700,
                  background: '#0891b2',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                Filter
              </button>
            </div>
          </div>

          <div className="sb-table-card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                  Expense Lists
                </h2>
                <span
                  style={{
                    background: '#e2e8f0',
                    color: '#334155',
                    borderRadius: 6,
                    padding: '2px 8px',
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {expenseRows.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="ym-search-group">
                  <input
                    type="text"
                    className="ym-search-input"
                    placeholder="Search by Order ID"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                  />
                  <button type="button" className="ym-search-btn" aria-label="Search Expense Orders">
                    <Search size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(
                      `zu-expense-report-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Sl', 'Order Id', 'Store', 'Date & Time', 'Expense Type', 'Customer Name', 'Expense Amount (€)'],
                      expenseRows.map((r, i) => [
                        i + 1,
                        r.id,
                        r.storeName,
                        new Date(r.date).toLocaleString(),
                        r.expenseType,
                        r.customerName,
                        r.amount.toFixed(2),
                      ])
                    )
                  }
                  style={{
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0e7490',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 13,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={14} /> Export
                </button>
              </div>
            </div>

            <div className="sb-table-scroll">
              <table className="sb-data-table">
                <thead>
                  <tr>
                    <th>Sl</th>
                    <th>Order Id</th>
                    <th>Date &amp; Time</th>
                    <th>Expense Type</th>
                    <th>Customer Name</th>
                    <th>Expense Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {expenseRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 42, color: '#64748b' }}>
                        <FileSpreadsheet size={34} style={{ opacity: 0.4, marginBottom: 8 }} />
                        <div style={{ fontWeight: 700, fontSize: 14, color: '#334155' }}>
                          No Data Found
                        </div>
                        <div style={{ fontSize: 12, marginTop: 4 }}>
                          No discount/free-delivery expense orders found for this filter.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    expenseRows.map((row, idx) => (
                      <tr key={row.id}>
                        <td>{idx + 1}</td>
                        <td>
                          <b>#{row.id}</b>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{row.storeName}</div>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#475569' }}>
                          {new Date(row.date).toLocaleString()}
                        </td>
                        <td>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 999,
                              background: '#fef3c7',
                              color: '#92400e',
                              fontSize: 11.5,
                              fontWeight: 700,
                            }}
                          >
                            {row.expenseType}
                          </span>
                        </td>
                        <td>{row.customerName}</td>
                        <td style={{ fontWeight: 800, color: '#dc2626' }}>
                          €{row.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          REPORT 2: DISBURSEMENT REPORT (Screenshot 2)
         ========================================================= */}
      {activeSubPage === 'disbursement' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Store size={20} color="#0f172a" />
            <h1 className="sb-page-heading" style={{ margin: 0, fontSize: 20 }}>
              Disbursement Report
            </h1>
          </div>

          {/* 3 Top Summary Cards matching Screenshot 2 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              marginBottom: 18,
            }}
          >
            <div style={{ ...cardStyle, marginBottom: 0, textAlign: 'center', position: 'relative', padding: '26px 18px' }}>
              <span
                title="Pending store net earnings awaiting disbursement payout"
                style={{ position: 'absolute', top: 12, right: 12, color: '#10b981', cursor: 'help' }}
              >
                <Info size={15} />
              </span>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  background: '#ecfdf5',
                  color: '#059669',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 10px',
                }}
              >
                <Wallet size={22} />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#059669' }}>
                € {disbursementSummary.pendingDisb.toFixed(2)}
              </div>
              <div style={{ fontSize: 13, color: '#475569', fontWeight: 600, marginTop: 4 }}>
                Pending Disbursements
              </div>
            </div>

            <div style={{ ...cardStyle, marginBottom: 0, textAlign: 'center', position: 'relative', padding: '26px 18px' }}>
              <span
                title="Total payouts already disbursed to store bank accounts"
                style={{ position: 'absolute', top: 12, right: 12, color: '#f59e0b', cursor: 'help' }}
              >
                <Info size={15} />
              </span>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  background: '#fffbeb',
                  color: '#d97706',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 10px',
                }}
              >
                <FileSpreadsheet size={22} />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a' }}>
                € {disbursementSummary.completedDisb.toFixed(2)}
              </div>
              <div style={{ fontSize: 13, color: '#475569', fontWeight: 600, marginTop: 4 }}>
                Completed Disbursements
              </div>
            </div>

            <div style={{ ...cardStyle, marginBottom: 0, textAlign: 'center', position: 'relative', padding: '26px 18px' }}>
              <span
                title="Cancelled or rejected store transaction value"
                style={{ position: 'absolute', top: 12, right: 12, color: '#ef4444', cursor: 'help' }}
              >
                <Info size={15} />
              </span>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  background: '#fef2f2',
                  color: '#dc2626',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 10px',
                }}
              >
                <XCircle size={22} />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626' }}>
                € {disbursementSummary.cancelledTxTotal.toFixed(2)}
              </div>
              <div style={{ fontSize: 13, color: '#475569', fontWeight: 600, marginTop: 4 }}>
                Canceled Transactions
              </div>
            </div>
          </div>

          {/* Search Data 3-Dropdown Filter Card */}
          <div style={cardStyle}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 12 }}>
              Search Data
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <select
                className="form-input"
                value={payMethodFilter}
                onChange={(e) => setPayMethodFilter(e.target.value)}
              >
                <option value="all">All Payment Method</option>
                <option value="Bank">Bank Transfer</option>
                <option value="UPI">UPI / Instant</option>
                <option value="Cash">Cash Settlement</option>
              </select>

              <select
                className="form-input"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All status</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <select
                className="form-input"
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>

              <button
                type="button"
                onClick={() => setTimeFilter((v) => v)}
                style={{
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 24px',
                  fontSize: 13.5,
                  fontWeight: 700,
                  background: '#0891b2',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                Filter
              </button>
            </div>
          </div>

          {/* Total Disbursements Table Card */}
          <div className="sb-table-card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                  Total Disbursements
                </h2>
                <span
                  style={{
                    background: '#e2e8f0',
                    color: '#334155',
                    borderRadius: 6,
                    padding: '2px 8px',
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {disbursementSummary.rows.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="ym-search-group">
                  <input
                    type="text"
                    className="ym-search-input"
                    placeholder="Search by Id"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                  />
                  <button type="button" className="ym-search-btn" aria-label="Search Disbursements">
                    <Search size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(
                      `zu-disbursement-report-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Sl', 'Id', 'Store', 'Created At', 'Disburse Amount (€)', 'Payment Method', 'Status'],
                      disbursementSummary.rows.map((r, i) => [
                        i + 1,
                        r.id,
                        r.shopName,
                        r.date,
                        Number(r.amount || 0).toFixed(2),
                        r.method || 'Bank transfer',
                        r.status || 'Completed',
                      ])
                    )
                  }
                  style={{
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0e7490',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 13,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={14} /> Export
                </button>
              </div>
            </div>

            <div className="sb-table-scroll">
              <table className="sb-data-table">
                <thead>
                  <tr>
                    <th>Sl</th>
                    <th>Id</th>
                    <th>Created At</th>
                    <th>Disburse Amount</th>
                    <th>Payment Method</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {disbursementSummary.rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 34, color: '#64748b' }}>
                        No disbursement payouts recorded yet for this filter. Record payouts in Vendor Withdrawals.
                      </td>
                    </tr>
                  ) : (
                    disbursementSummary.rows.map((w, idx) => (
                      <tr key={w.id || idx}>
                        <td>{idx + 1}</td>
                        <td>
                          <b>#{w.id}</b>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{w.shopName}</div>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#475569' }}>{w.date}</td>
                        <td style={{ fontWeight: 700 }}>€{Number(w.amount || 0).toFixed(2)}</td>
                        <td>{w.method || 'Bank Transfer'}</td>
                        <td>
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: 6,
                              background:
                                w.status === 'Cancelled' ? '#fef2f2' : '#ecfdf5',
                              color: w.status === 'Cancelled' ? '#dc2626' : '#059669',
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {w.status || 'Completed'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          REPORT 3: TRANSACTION REPORT (Screenshot 3)
         ========================================================= */}
      {activeSubPage === 'transaction' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <BarChart3 size={20} color="#0f172a" />
                <h1 className="sb-page-heading" style={{ margin: 0, fontSize: 20 }}>
                  Transaction Report
                </h1>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                Track your store earnings, completed order transactions and missing orders (store cancelled items).
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'missing' ? 'all' : 'missing'))
              }
              style={{
                border: '1px solid #fca5a5',
                background: statusFilter === 'missing' ? '#fef2f2' : '#ffffff',
                color: '#dc2626',
                borderRadius: 8,
                padding: '7px 14px',
                fontSize: 12.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} />
              View Missing Orders ({transactionSummary.missingCount})
            </button>
          </div>

          {/* 4 Colored KPI Cards matching Screenshot 3 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 14,
              marginBottom: 18,
            }}
          >
            {/* Card 1: Total Earnings */}
            <div
              style={{
                ...cardStyle,
                marginBottom: 0,
                borderLeft: '4px solid #10b981',
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: '#ecfdf5', color: '#059669', display: 'grid', placeItems: 'center' }}>
                  <BarChart3 size={17} />
                </div>
                <span style={{ background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999 }}>
                  Net Store Earnings
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#059669' }}>
                € {transactionSummary.totalEarnings.toFixed(2)}
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a', marginTop: 4 }}>
                Total earnings
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                From delivered orders (non-refunded)
              </div>
            </div>

            {/* Card 2: Missing Orders */}
            <div
              style={{
                ...cardStyle,
                marginBottom: 0,
                borderLeft: '4px solid #ef4444',
                background: '#fffafa',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: '#fef2f2', color: '#dc2626', display: 'grid', placeItems: 'center' }}>
                  <XCircle size={17} />
                </div>
                <span style={{ background: '#fee2e2', color: '#b91c1c', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999 }}>
                  {transactionSummary.missingCount} Orders
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#dc2626' }}>
                € {transactionSummary.missingTotal.toFixed(2)}
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a', marginTop: 4 }}>
                Missing Orders (Store Cancelled)
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginTop: 2 }}>
                <span style={{ color: '#64748b' }}>Store cancelled item total price</span>
                <button
                  type="button"
                  onClick={() => setStatusFilter('missing')}
                  style={{ border: 'none', background: 'transparent', color: '#dc2626', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  View Details »
                </button>
              </div>
            </div>

            {/* Card 3: Completed Orders */}
            <div
              style={{
                ...cardStyle,
                marginBottom: 0,
                borderLeft: '4px solid #0284c7',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: '#ecfeff', color: '#0891b2', display: 'grid', placeItems: 'center' }}>
                  <Store size={17} />
                </div>
                <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999 }}>
                  Completed
                </span>
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a' }}>
                {transactionSummary.completedCount}
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a', marginTop: 4 }}>
                Completed orders
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                Successfully processed transactions
              </div>
            </div>

            {/* Card 4: Total Item Amount */}
            <div
              style={{
                ...cardStyle,
                marginBottom: 0,
                borderLeft: '4px solid #f59e0b',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: '#fef3c7', color: '#d97706', display: 'grid', placeItems: 'center' }}>
                  <Receipt size={17} />
                </div>
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: '#d97706' }}>
                € {transactionSummary.totalItemAmount.toFixed(2)}
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a', marginTop: 4 }}>
                Total item amount
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                Gross item value of transaction orders
              </div>
            </div>
          </div>

          {/* Filter Card */}
          <div style={cardStyle}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 14,
                alignItems: 'end',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                  Time Filter
                </label>
                <select
                  className="form-input"
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                  Status
                </label>
                <select
                  className="form-input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All status</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Pending">Pending</option>
                  <option value="Preparing">Preparing</option>
                  <option value="missing">Missing / Cancelled / Rejected</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setTimeFilter((v) => v)}
                style={{
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 24px',
                  fontSize: 13.5,
                  fontWeight: 700,
                  background: '#0891b2',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  height: 41,
                }}
              >
                <Filter size={14} /> Filter
              </button>
            </div>
          </div>

          {/* Transaction List Table Card */}
          <div className="sb-table-card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                  Transaction List
                </h2>
                <span
                  style={{
                    background: '#e2e8f0',
                    color: '#334155',
                    borderRadius: 6,
                    padding: '2px 8px',
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {transactionSummary.rows.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="ym-search-group">
                  <input
                    type="text"
                    className="ym-search-input"
                    placeholder="Search by Order ID"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                  />
                  <button type="button" className="ym-search-btn" aria-label="Search Transactions">
                    <Search size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(
                      `zu-transaction-report-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Order Id', 'Store Name', 'Status', 'Total Item Amount (€)', 'Item Discount (€)', 'Vat/Tax (€)', 'Store Discount (€)', 'Net Commission (€)', 'Store Earning (€)'],
                      transactionSummary.rows.map((r) => [
                        r.id,
                        r.storeName,
                        r.status,
                        r.itemAmount.toFixed(2),
                        r.itemDiscount.toFixed(2),
                        r.vatTax.toFixed(2),
                        r.storeDiscount.toFixed(2),
                        r.netCommission.toFixed(2),
                        r.storeEarning.toFixed(2),
                      ])
                    )
                  }
                  style={{
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0e7490',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 13,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={14} /> Export
                </button>
              </div>
            </div>

            <div className="sb-table-scroll">
              <table className="sb-data-table">
                <thead>
                  <tr>
                    <th>Order Id</th>
                    <th>Store Name</th>
                    <th>Total Item Amount</th>
                    <th>Item Discount</th>
                    <th>Vat/Tax</th>
                    <th>Store Discount</th>
                    <th>Net Commission</th>
                    <th>Store Earning</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionSummary.rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: 34, color: '#64748b' }}>
                        No transactions found for the selected filter.
                      </td>
                    </tr>
                  ) : (
                    transactionSummary.rows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <b>#{row.id}</b>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{row.status}</div>
                        </td>
                        <td>{row.storeName}</td>
                        <td>€{row.itemAmount.toFixed(2)}</td>
                        <td>€{row.itemDiscount.toFixed(2)}</td>
                        <td>€{row.vatTax.toFixed(2)}</td>
                        <td>€{row.storeDiscount.toFixed(2)}</td>
                        <td>€{row.netCommission.toFixed(2)}</td>
                        <td style={{ fontWeight: 800, color: '#059669' }}>
                          €{row.storeEarning.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
