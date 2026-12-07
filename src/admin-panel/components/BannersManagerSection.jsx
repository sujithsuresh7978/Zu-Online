import { useMemo, useState } from 'react';
import { Image, PlusCircle, Trash2 } from 'lucide-react';
import { cropImageTo500x500 } from '../../shared/services/imageCrop';

export const BANNER_SUB_PAGES = [
  { id: 'home_banner', label: 'Home Page Banner' },
  { id: 'category_banner', label: 'Category Page Banner' },
];

export default function BannersManagerSection({
  activeSubPage = 'home_banner',
  onChangeSubPage,
  banners = [],
  onAddBanner,
  onDeleteBanner,
}) {
  const isHomeMode = activeSubPage === 'home_banner';
  const [offerSource, setOfferSource] = useState('Company Offer');
  const [tag, setTag] = useState('Company Offer');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [categoryPlacement, setCategoryPlacement] = useState('category');
  const [imageUrl, setImageUrl] = useState('');
  const [confirmDeleteBanner, setConfirmDeleteBanner] = useState(null);

  const homeBanners = useMemo(
    () => banners.filter((b) => b.placement === 'home' || b.placement === 'all'),
    [banners]
  );

  const categoryBanners = useMemo(
    () =>
      banners.filter((b) =>
        ['category', 'food', 'food-top', 'food-mid', 'all'].includes(b.placement)
      ),
    [banners]
  );

  const visibleBanners = isHomeMode ? homeBanners : categoryBanners;

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cropped = await cropImageTo500x500(file);
      setImageUrl(cropped);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setImageUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const effectivePlacement = isHomeMode ? 'home' : categoryPlacement;
    onAddBanner?.({
      id: `ban-${Date.now()}`,
      tag: tag.trim() || offerSource,
      offerSource,
      title: title.trim(),
      subtitle: subtitle.trim(),
      placement: effectivePlacement,
      image:
        imageUrl.trim() ||
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=80',
    });
    setTitle('');
    setSubtitle('');
    setImageUrl('');
  };

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <h1 className="sb-page-heading" style={{ marginBottom: 4 }}>
          <Image size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          Banners & Offer Promos
        </h1>
        <p className="section-subtitle">
          Separately manage Home Page Banners and Category Page Banners shown across zu online.
        </p>
      </div>

      <div className="subtab-bar" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={`nav-btn ${isHomeMode ? 'active' : ''}`}
          onClick={() => onChangeSubPage?.('home_banner')}
        >
          Home Page Banner ({homeBanners.length})
        </button>
        <button
          type="button"
          className={`nav-btn ${!isHomeMode ? 'active' : ''}`}
          onClick={() => onChangeSubPage?.('category_banner')}
        >
          Category Page Banner ({categoryBanners.length})
        </button>
      </div>

      <div className="admin-grid" style={{ marginTop: 0 }}>
        <div className="panel-card">
          <h3 style={{ marginBottom: 12 }}>
            {isHomeMode ? 'Create Home Page Banner' : 'Create Category Page Banner'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Offer Type</label>
              <select
                className="form-input"
                value={offerSource}
                onChange={(e) => {
                  setOfferSource(e.target.value);
                  setTag(e.target.value);
                }}
              >
                <option value="Company Offer">Company Offer</option>
                <option value="Shop Offer">Shop / Vendor Offer</option>
                <option value="Festival Deal">Festival Deal</option>
                <option value="Flat Discount">Flat Discount</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Badge Tag</label>
              <input
                type="text"
                className="form-input"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Banner Title *</label>
              <input
                type="text"
                className="form-input"
                placeholder={
                  isHomeMode
                    ? 'e.g. Weekend Super Saver — Up to 50% OFF'
                    : 'e.g. Mandhi & Biryani Feast — Free Delivery'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Subtitle</label>
              <input
                type="text"
                className="form-input"
                placeholder="Short offer subtitle"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>

            {!isHomeMode && (
              <div className="form-group">
                <label className="form-label">Category Placement</label>
                <select
                  className="form-input"
                  value={categoryPlacement}
                  onChange={(e) => setCategoryPlacement(e.target.value)}
                >
                  <option value="category">Category Page & Category Products Page</option>
                  <option value="food-top">Food Home — Top Carousel</option>
                  <option value="food-mid">Food Home — Mid-Feed Banner</option>
                  <option value="all">Both Home & Category Pages</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Banner Image (URL or Upload)</label>
              <input
                type="url"
                className="form-input"
                placeholder="https://..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <input type="file" accept="image/*" onChange={handleImageFile} style={{ fontSize: 13 }} />
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt="Preview"
                  style={{
                    width: '100%',
                    maxHeight: 140,
                    objectFit: 'cover',
                    borderRadius: 10,
                    marginTop: 8,
                  }}
                />
              )}
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              <PlusCircle size={16} />{' '}
              {isHomeMode ? 'Publish Home Page Banner' : 'Publish Category Page Banner'}
            </button>
          </form>
        </div>

        <div className="panel-card">
          <h3 style={{ marginBottom: 12 }}>
            {isHomeMode
              ? `Active Home Page Banners (${homeBanners.length})`
              : `Active Category Page Banners (${categoryBanners.length})`}
          </h3>
          {visibleBanners.length === 0 ? (
            <p className="section-subtitle">
              No banners configured in this section yet. Create one using the form on the left.
            </p>
          ) : (
            visibleBanners.map((b) => (
              <div key={b.id} className="banner-list-item">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  {b.image && (
                    <img
                      src={b.image}
                      alt={b.title}
                      style={{ width: 64, height: 42, borderRadius: 8, objectFit: 'cover' }}
                    />
                  )}
                  <div>
                    <b>{b.title}</b>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {b.offerSource || b.tag} • Placement: <b>{b.placement}</b>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => setConfirmDeleteBanner(b)}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {confirmDeleteBanner && (
        <div className="modal-backdrop" onClick={() => setConfirmDeleteBanner(null)}>
          <div className="modal-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>Delete Banner?</h3>
            <p className="section-subtitle" style={{ marginBottom: 16 }}>
              Remove banner <b>{confirmDeleteBanner.title}</b>?
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="nav-btn"
                onClick={() => setConfirmDeleteBanner(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  onDeleteBanner?.(confirmDeleteBanner.id);
                  setConfirmDeleteBanner(null);
                }}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
