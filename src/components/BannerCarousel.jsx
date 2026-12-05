import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function BannerCarousel({ banners, placement = 'home' }) {
  const visibleBanners = banners.filter((b) => {
    if (placement === 'home') return b.placement === 'all' || b.placement === 'home';
    if (placement === 'food-top')
      return b.placement === 'all' || b.placement === 'food-top' || b.placement === 'food';
    if (placement === 'food-mid') return b.placement === 'food-mid';
    return b.placement === 'all' || b.placement === placement;
  });

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (visibleBanners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % visibleBanners.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [visibleBanners.length]);

  useEffect(() => {
    if (index >= visibleBanners.length) {
      setIndex(0);
    }
  }, [index, visibleBanners.length]);

  if (visibleBanners.length === 0) {
    return null;
  }

  const current = visibleBanners[index] || visibleBanners[0];

  const goPrev = () => {
    setIndex((prev) => (prev - 1 + visibleBanners.length) % visibleBanners.length);
  };

  const goNext = () => {
    setIndex((prev) => (prev + 1) % visibleBanners.length);
  };

  return (
    <section className="banner-section">
      <div className="banner-carousel">
        {current.imageUrl && (
          <img
            src={current.imageUrl}
            alt={current.title}
            className="banner-bg-image"
          />
        )}

        <div className="banner-content">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {current.tag && <span className="banner-tag" style={{ marginBottom: 0 }}>{current.tag}</span>}
            {current.offerSource && current.offerSource !== current.tag && (
              <span className="banner-tag" style={{ marginBottom: 0, background: 'rgba(15, 23, 42, 0.35)' }}>
                {current.offerSource}
              </span>
            )}
          </div>
          <h2 className="banner-title">{current.title}</h2>
          <p className="banner-subtitle">{current.subtitle}</p>
        </div>

        {visibleBanners.length > 1 && (
          <>
            <button
              type="button"
              className="banner-nav-btn prev"
              onClick={goPrev}
              aria-label="Previous banner"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="banner-nav-btn next"
              onClick={goNext}
              aria-label="Next banner"
            >
              <ChevronRight size={18} />
            </button>

            <div className="banner-dots">
              {visibleBanners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  className={`banner-dot ${i === index ? 'active' : ''}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Go to banner ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
