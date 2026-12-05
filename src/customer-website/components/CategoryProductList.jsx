import { useNavigate } from 'react-router-dom';
import { Store, ChevronRight, Star } from 'lucide-react';

export default function CategoryProductList({
  title,
  items = [],
  shops = [],
  cart = {},
  onAddToCart,
  onRemoveFromCart,
}) {
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="panel-card" style={{ marginTop: 14, textAlign: 'center', padding: 24 }}>
        <p className="section-subtitle">
          No open shop items currently listed under {title}.
        </p>
      </div>
    );
  }

  return (
    <section className="z-section-block" style={{ marginTop: 18 }}>
      <h2 className="z-classic-heading" style={{ marginBottom: 12 }}>
        {title} ({items.length})
      </h2>

      <div className="cat-food-list">
        {items.map((item) => {
          const shop = shops.find((s) => s.id === item.shopId);
          const qty = cart[item.id] || 0;

          return (
            <div key={item.id} className="cat-food-row">
              <div
                style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 12,
                      objectFit: 'cover',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 12,
                      background: '#e0f2fe',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 32,
                      flexShrink: 0,
                    }}
                  >
                    {item.emoji || '🍽️'}
                  </div>
                )}

                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span>{item.name}</span>
                    {item.rating && (
                      <span className="z-rating-badge" style={{ fontSize: 11, padding: '1px 6px' }}>
                        {item.rating} <Star size={10} fill="#fff" color="#fff" />
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    {item.subCategory || item.category}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, fontSize: 15, color: '#0369a1' }}>
                      €{Number(item.price).toFixed(2)}
                    </span>

                    {qty === 0 ? (
                      <button
                        type="button"
                        className="add-btn"
                        style={{ padding: '4px 12px', fontSize: 12 }}
                        onClick={() => onAddToCart(item.id)}
                      >
                        + Add
                      </button>
                    ) : (
                      <div className="qty-control">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => onRemoveFromCart(item.id)}
                        >
                          -
                        </button>
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => onAddToCart(item.id)}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Side: Clickable Shop Name belonging to this exact Product */}
              <button
                type="button"
                className="cat-food-shop-right"
                onClick={() => navigate(`/food/shop/${item.shopId}`)}
              >
                <Store size={14} color="#0284c7" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 800, fontSize: 13, color: '#0369a1' }}>
                    {shop?.name || item.restaurant}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    {shop?.time || item.time} • {shop?.zone || 'Open'}
                  </div>
                </div>
                <ChevronRight size={15} color="#0284c7" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
