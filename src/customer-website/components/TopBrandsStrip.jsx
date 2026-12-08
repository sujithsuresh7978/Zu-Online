import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { getShopHeroPhoto } from './ShopCard';

export default function TopBrandsStrip({ shops = [], foodItems = [] }) {
  const navigate = useNavigate();
  const stripRef = useRef(null);
  // Only show shops that admin has explicitly marked as branded/featured.
  const openShops = shops.filter((s) => s.isOpen && s.isBranded);

  if (openShops.length === 0) return null;

  const scrollNext = () => {
    stripRef.current?.scrollBy({ left: 280, behavior: 'smooth' });
  };

  return (
    <section className="z-section-block">
      <h2 className="z-classic-heading">Top brands for you</h2>
      <div className="z-scroll-row-wrap">
        <div className="z-topbrands-strip" ref={stripRef}>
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

        <button
          type="button"
          className="z-scroll-arrow-btn"
          onClick={scrollNext}
          aria-label="Scroll Top Brands Right"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}
