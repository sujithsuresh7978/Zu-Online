import { useState } from 'react';
import OrdersAutoRefreshBar from './OrdersAutoRefreshBar';

export default function CodSettlementSection({
  orders,
  currentEmployee,
  onMarkCodReceived,
  onRefreshOrders,
}) {
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const codOrders = orders.filter((o) =>
    (o.paymentMethod || '').toUpperCase().includes('COD')
  );

  const totalPages = Math.max(1, Math.ceil(codOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const visibleRows = codOrders.slice(startIdx, startIdx + pageSize);

  return (
    <div>
      <h1 className="sb-page-heading">Cash On Delivery View</h1>

      <OrdersAutoRefreshBar
        orders={codOrders}
        onRefreshOrders={onRefreshOrders}
        scopeLabel="COD Orders Page Only"
      />

      <div className="sb-table-card">
        <div className="sb-table-card-header">Order List</div>

        <div className="sb-table-scroll">
          <table className="sb-data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Service Type</th>
                <th>Pick Up No</th>
                <th>Order No</th>
                <th>Amount</th>
                <th>Amt Received Date</th>
                <th>Received By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>
                    No Cash On Delivery orders yet. Place a COD order on the Food page to see it here!
                  </td>
                </tr>
              ) : (
                visibleRows.map((ord, idx) => {
                  const isReceived = Boolean(ord.codReceivedDate);
                  return (
                    <tr key={ord.id}>
                      <td>{startIdx + idx + 1}</td>
                      <td>{ord.vertical ? ord.vertical.toUpperCase() : 'Order'}</td>
                      <td>{ord.deliveryBoyId || 'NA'}</td>
                      <td style={{ fontWeight: 700, color: '#0369a1' }}>{ord.id}</td>
                      <td style={{ fontWeight: 700 }}>€{Number(ord.total).toFixed(2)}</td>
                      <td>{ord.codReceivedDate || 'Not received'}</td>
                      <td>{ord.codReceivedBy || ''}</td>
                      <td>
                        {isReceived ? (
                          <span className="sb-action-received">Received</span>
                        ) : (
                          <button
                            type="button"
                            className="sb-action-receive"
                            onClick={() =>
                              onMarkCodReceived(ord.id, currentEmployee?.name || currentEmployee?.id || 'admin')
                            }
                          >
                            Receive
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Pagination (Matching Screenshot) */}
        <div className="sb-table-footer">
          <select
            className="sb-page-size-select"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>

          <div className="sb-pagination">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                className={`sb-page-btn ${safePage === p ? 'active' : ''}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              className="sb-page-btn"
              onClick={() => setPage(Math.min(totalPages, safePage + 1))}
            >
              &gt;
            </button>
            <button
              type="button"
              className="sb-page-btn"
              onClick={() => setPage(totalPages)}
            >
              &gt;&gt;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
