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
          <span className="z-shop-emoji">{shop.emoji || '🍽️'}</span>
        )}

        {/* Rating badge — bottom-right overlay */}
        <span className="z-rating-badge">
          <Star size={11} fill="#fff" color="#fff" /> {shop.rating}
        </span>

        {!shop.isOpen && (
          <div className="z-shop-closed-overlay">
            <Lock size={14} /> CURRENTLY CLOSED
          </div>
        )}
      </div>

      <div className="z-shop-body">
        <h3 className="z-shop-name">{shop.name}</h3>

        <div className="z-shop-meta">
          {shop.freeDelivery ? (
            <span className="z-shop-meta-free">Free Delivery</span>
          ) : (
            <span className="z-shop-meta-fee">
              <Star size={10} fill="currentColor" /> {shop.distanceKm ? `€${shop.distanceKm}` : '€1.50'} delivery
            </span>
          )}
          <span className="z-shop-meta-dot">•</span>
          <span className="z-shop-meta-time">
            <Clock size={11} /> {shop.time}
          </span>
        </div>

        {/* Special badge — "Bolt's Finest" style */}
        {(shop.offerBadge || shop.hasTopOffer || shop.isBranded) && (
          <div className="z-shop-special-row">
            {shop.isBranded && <span className="z-finest-badge">✦ zu's Finest</span>}
            {shop.hasTopOffer && shop.offerBadge && (
              <span className="z-offer-pill">{shop.offerBadge}</span>
            )}
            {shop.specialMention && (
              <span className="z-shop-special-mention">{shop.specialMention}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
