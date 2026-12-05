import { useState } from 'react';
import { PlusCircle, Trash2, Image as ImageIcon, Layers } from 'lucide-react';

export default function AdminPage({
  banners,
  onAddBanner,
  onDeleteBanner,
  categories,
  onAddCategory,
  onToggleCategory,
}) {
  // Banner Form State
  const [tag, setTag] = useState('Special Offer');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [placement, setPlacement] = useState('all');
  const [imageUrl, setImageUrl] = useState('');

  // Future Category Form State
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('✨');
  const [catDesc, setCatDesc] = useState('');

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBannerSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddBanner({
      id: `banner-${Date.now()}`,
      tag: tag.trim() || 'Offer',
      title: title.trim(),
      subtitle: subtitle.trim(),
      placement,
      imageUrl: imageUrl.trim(),
    });

    setTitle('');
    setSubtitle('');
    setImageUrl('');
  };

  const handleCategorySubmit = (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = catName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    onAddCategory({
      id: `${slug}-${Date.now()}`,
      name: catName.trim(),
      description: catDesc.trim() || 'New service coming soon on zu online',
      icon: catIcon.trim() || '✨',
      route: `/${slug}`,
      isActive: false,
      badge: 'Coming Soon',
    });

    setCatName('');
    setCatDesc('');
  };

  return (
    <main className="app-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Admin Panel — zu online</h1>
          <p className="section-subtitle">
            Manage top offer banners & future categories (saved automatically in your browser)
          </p>
        </div>
      </div>

      <div className="admin-grid">
        {/* Add Offer Banner Form */}
        <section className="panel-card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <ImageIcon size={18} color="#0284c7" />
            Add Offer Banner
          </h3>

          <form onSubmit={handleBannerSubmit}>
            <div className="form-group">
              <label className="form-label">Offer Tag</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Weekend Deal"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Banner Title *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 50% OFF on Pizza & Burgers"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Subtitle / Description</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Use code ZU50 on orders above €12"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Where to Show Banner</label>
              <select
                className="form-input"
                value={placement}
                onChange={(e) => setPlacement(e.target.value)}
              >
                <option value="all">Both Home & Food Pages</option>
                <option value="home">Home (Categories) Page Only</option>
                <option value="food">Food Page Only</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Banner Image URL (optional)</label>
              <input
                type="url"
                className="form-input"
                placeholder="https://example.com/offer.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Or Upload Image from Computer</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFile}
                style={{ fontSize: 13 }}
              />
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%' }}>
              <PlusCircle size={17} />
              Publish Banner
            </button>
          </form>
        </section>

        {/* Active Banners List + Scalable Category Setup */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <section className="panel-card">
            <h3 style={{ marginBottom: 14 }}>
              Live Banners ({banners.length})
            </h3>

            {banners.length === 0 ? (
              <p className="section-subtitle">No banners added yet.</p>
            ) : (
              banners.map((b) => (
                <div key={b.id} className="banner-list-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {b.imageUrl ? (
                      <img src={b.imageUrl} alt={b.title} className="banner-preview-thumb" />
                    ) : (
                      <div className="banner-preview-thumb" />
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{b.title}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Tag: {b.tag} • Show on: <b>{b.placement.toUpperCase()}</b>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="danger-btn"
                    onClick={() => onDeleteBanner(b.id)}
                  >
                    <Trash2 size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    Delete
                  </button>
                </div>
              ))
            )}
          </section>

          <section className="panel-card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Layers size={18} color="#0284c7" />
              Scalable Categories Setup
            </h3>
            <p className="section-subtitle" style={{ marginBottom: 14 }}>
              Add new categories for future expansion or preview their status. Currently only <b>Food</b> is open by default.
            </p>

            <div style={{ marginBottom: 18 }}>
              {categories.map((cat) => (
                <div key={cat.id} className="banner-list-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 22 }}>{cat.icon}</span>
                    <div>
                      <div style={{ fontWeight: 700 }}>{cat.name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{cat.description}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="nav-btn"
                    onClick={() => onToggleCategory(cat.id)}
                  >
                    {cat.isActive ? 'Open (Click to Lock)' : 'Coming Soon'}
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleCategorySubmit} style={{ display: 'grid', gap: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Add Future Category</div>
              <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: 10 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Icon"
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Category name (e.g. Pet Care)"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                />
              </div>
              <input
                type="text"
                className="form-input"
                placeholder="Short description"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
              <button type="submit" className="btn-secondary">
                + Add Category (Coming Soon)
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
