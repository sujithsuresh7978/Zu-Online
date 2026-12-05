import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2, ChevronUp, ChevronDown, X } from 'lucide-react';
import { resolveCartItems } from '../../shared/services/billing';

export default function BottomCartBar({
  cart = {},
  shops = [],
  foodItems = [],
  onAddToCart,
  onRemoveFromCart,
  onDeleteCartItem,
  onClearCart,
}) {
  const [expanded, setExpanded] = useState(false);
  const cartItemsList = resolveCartItems(cart, foodItems);

  // Only render bottom cart popup when items are actually booked/added!
  if (cartItemsList.length === 0) return null;

  const totalCount = cartItemsList.reduce((s, it) => s + it.qty, 0);
  const subtotal = cartItemsList.reduce((s, it) => s + Number(it.price) * it.qty, 0);
  const primaryShop = shops.find((s) => s.id === cartItemsList[0]?.shopId);

  return (
    <>
      {expanded && (
        <div
          className="bottom-cart-backdrop"
          onClick={() => setExpanded(false)}
          aria-hidden="true"
        />
      )}

      <div className="bottom-cart-dock">
        {expanded && (
          <div className="bottom-cart-sheet">
            <div className="bottom-cart-sheet-head">
              <div>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  {primaryShop?.name || cartItemsList[0]?.restaurant || 'Your Cart'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
                  Single-shop order • {totalCount} item{totalCount > 1 ? 's' : ''}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {onClearCart && (
                  <button
                    type="button"
                    className="danger-btn"
                    style={{ padding: '5px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    onClick={() => {
                      onClearCart();
                      setExpanded(false);
                    }}
                  >
                    <Trash2 size={13} /> Clear
                  </button>
                )}
                <button
                  type="button"
                  className="nav-btn"
                  style={{ padding: '5px 8px' }}
                  onClick={() => setExpanded(false)}
                  aria-label="Close cart popup"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="bottom-cart-items-scroll">
              {cartItemsList.map((item) => (
                <div key={item.cartKey} className="bottom-cart-item-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--slate-500)' }}>
                      €{Number(item.price).toFixed(2)} each
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="qty-control">
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => onRemoveFromCart(item.cartKey)}
                      >
                        -
                      </button>
                      <span style={{ fontWeight: 800, fontSize: 13 }}>{item.qty}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => onAddToCart(item.cartKey)}
                      >
                        +
                      </button>
                    </div>

                    <div style={{ fontWeight: 800, fontSize: 13, minWidth: 52, textAlign: 'right' }}>
                      €{(Number(item.price) * item.qty).toFixed(2)}
                    </div>

                    {onDeleteCartItem && (
                      <button
                        type="button"
                        className="bottom-cart-del-btn"
                        onClick={() => onDeleteCartItem(item.cartKey)}
                        title="Remove item"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bottom-cart-pill-bar">
          <button
            type="button"
            className="bottom-cart-summary-btn"
            onClick={() => setExpanded((prev) => !prev)}
          >
            <div>
              <div style={{ fontSize: 12, opacity: 0.92 }}>
                {totalCount} item{totalCount > 1 ? 's' : ''} • {primaryShop?.name || 'Shop Cart'}
              </div>
              <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                €{subtotal.toFixed(2)}
                {expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
              </div>
            </div>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onClearCart && !expanded && (
              <button
                type="button"
                className="bottom-cart-clear-icon"
                onClick={onClearCart}
                title="Remove all items"
                aria-label="Clear Cart"
              >
                <Trash2 size={15} />
              </button>
            )}
            <Link
              to="/cart"
              className="btn-primary"
              style={{ background: '#ffffff', color: '#0284c7', textDecoration: 'none', padding: '9px 14px', fontSize: 13 }}
            >
              <ShoppingBag size={15} /> View Cart →
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
