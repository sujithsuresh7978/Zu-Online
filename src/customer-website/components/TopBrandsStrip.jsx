import { useNavigate } from 'react-router-dom';
import { getShopHeroPhoto } from './ShopCard';

export default function TopBrandsStrip({ shops = [], foodItems = [] }) {
  const navigate = useNavigate();
  const openShops = shops.filter((s) => s.isOpen);

  if (openShops.length === 0) return null;

  return (
    <section className="z-section-block">
      <h2 className="z-classic-heading">Top brands for you</h2>
      <div className="z-topbrands-strip">
        {openShops.map((shop) => {
          const heroPhoto = getShopHeroPhoto(shop, foodItems);
          return (
            <button
              key={shop.id}
              type="button"
              className="z-brand-circle-card"
              onClick={() => navigate(`/food/shop/${shop.id}`)}
            >
              <div className="z-brand-circle">
                {heroPhoto ? (
                  <img
                    src={heroPhoto}
                    alt={shop.name}
                    className="z-brand-circle-img"
                    loading="lazy"
                  />
                ) : (
                  <span style={{ fontSize: 34 }}>{shop.emoji || '🍽️'}</span>
                )}
              </div>
              <div className="z-brand-name">{shop.name}</div>
              <div className="z-brand-time">{shop.time}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
