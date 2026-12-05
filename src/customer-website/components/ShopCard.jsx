import { useNavigate } from 'react-router-dom';
import { Clock, Lock, Star } from 'lucide-react';

export function getShopHeroPhoto(shop, foodItems = []) {
  if (shop.mainImage) return shop.mainImage;
  const itemWithImg = foodItems.find((f) => f.shopId === shop.id && f.image);
  return itemWithImg?.image || '';
}

export default function ShopCard({ shop, foodItems = [] }) {
  const navigate = useNavigate();
  const heroPhoto = getShopHeroPhoto(shop, foodItems);

  return (
    <div
      role={shop.isOpen ? 'button' : undefined}
      tabIndex={shop.isOpen ? 0 : undefined}
      className={`z-shop-card ${shop.isOpen ? '' : 'closed'}`}
      onClick={() => {
        if (shop.isOpen) navigate(`/food/shop/${shop.id}`);
      }}
      onKeyDown={(e) => {
        if (shop.isOpen && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          navigate(`/food/shop/${shop.id}`);
        }
      }}
    >
      <div className="z-shop-media">
        {heroPhoto ? (
          <img src={heroPhoto} alt={shop.name} className="z-shop-img" loading="lazy" />
        ) : (
          <span style={{ fontSize: 54 }}>{shop.emoji}</span>
        )}
        <div className="z-shop-scrim" />

        <span className="z-shop-time-pill">
          <Clock size={12} /> {shop.time} • {shop.distanceKm} km
        </span>

        <div className="z-shop-offer-text">
          {shop.isOpen ? (
            shop.offerBadge || 'GREAT OFFERS'
          ) : (
            <>
              <Lock size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              CURRENTLY CLOSED
            </>
          )}
        </div>
      </div>

      <div className="z-shop-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <h3 className="z-shop-name">{shop.name}</h3>
          <span className="z-rating-badge">
            {shop.rating} <Star size={11} fill="#fff" color="#fff" />
          </span>
        </div>

        <p className="z-shop-cuisine">
          {shop.cuisine} • {shop.zone}
        </p>

        {shop.specialMention && (
          <div className="z-special-mention">{shop.specialMention}</div>
        )}

        <div className="z-shop-footer">
          <span style={{ color: shop.freeDelivery ? '#16a34a' : '#64748b', fontWeight: 700 }}>
            {shop.freeDelivery ? 'Free Delivery' : `${shop.zone} Delivery`}
          </span>
          <span style={{ color: shop.isOpen ? '#0284c7' : '#64748b', fontWeight: 800 }}>
            {shop.isOpen ? 'Order Now →' : 'Closed'}
          </span>
        </div>
      </div>
    </div>
  );
}
