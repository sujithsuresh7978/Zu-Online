import { useMemo, useState } from 'react';
import { X, Sparkles, Check, Minus, Plus, AlertCircle } from 'lucide-react';
import { buildCustomizedCartKey } from '../../shared/services/billing';

export default function ProductCustomizeModal({ item, onClose, onAddToCart }) {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  const addonGroups = Array.isArray(item.addonGroups) ? item.addonGroups : [];

  const [selectedVariantLabel, setSelectedVariantLabel] = useState(
    variants.length > 0 ? variants[0].label : ''
  );

  // Store selections per groupId: array of option objects
  const [groupSelections, setGroupSelections] = useState(() => {
    const initial = {};
    addonGroups.forEach((grp) => {
      // Preselect "No" or first option when non-optional only if single option; otherwise let user pick cleanly
      if (grp.required && !grp.multiSelect && grp.options?.length > 0) {
        const noOpt = grp.options.find((o) => o.label.toLowerCase() === 'no');
        initial[grp.id] = noOpt ? [noOpt] : [grp.options[0]];
      } else {
        initial[grp.id] = [];
      }
    });
    return initial;
  });

  const [qty, setQty] = useState(1);
  const [validationError, setValidationError] = useState('');

  const selectedVariantObj = useMemo(() => {
    if (!variants.length) return null;
    return variants.find((v) => v.label === selectedVariantLabel) || variants[0];
  }, [variants, selectedVariantLabel]);

  const baseUnitPrice = selectedVariantObj
    ? Number(selectedVariantObj.price)
    : Number(item.price || 0);

  const selectedAddonsFlat = useMemo(() => {
    const out = [];
    addonGroups.forEach((grp) => {
      const picked = groupSelections[grp.id] || [];
      picked.forEach((opt) => out.push(opt));
    });
    return out;
  }, [addonGroups, groupSelections]);

  const addonsUnitExtra = selectedAddonsFlat.reduce(
    (s, o) => s + Number(o.price || 0),
    0
  );
  const finalUnitPrice = Number((baseUnitPrice + addonsUnitExtra).toFixed(2));
  const totalPrice = Number((finalUnitPrice * qty).toFixed(2));

  const toggleOption = (grp, opt) => {
    setValidationError('');
    setGroupSelections((prev) => {
      const current = prev[grp.id] || [];
      if (!grp.multiSelect) {
        return { ...prev, [grp.id]: [opt] };
      }
      const exists = current.some((o) => (o.id || o.label) === (opt.id || opt.label));
      return {
        ...prev,
        [grp.id]: exists
          ? current.filter((o) => (o.id || o.label) !== (opt.id || opt.label))
          : [...current, opt],
      };
    });
  };

  const handleConfirmAdd = () => {
    const missingRequired = addonGroups.find(
      (grp) => grp.required && (!groupSelections[grp.id] || groupSelections[grp.id].length === 0)
    );
    if (missingRequired) {
      setValidationError(`Please select a required option under "${missingRequired.title}".`);
      return;
    }

    const cartKey = buildCustomizedCartKey(
      item.id,
      selectedVariantObj?.label || '',
      selectedAddonsFlat
    );
    onAddToCart(cartKey, qty);
    onClose();
  };

  const offerBadge =
    (item.offerType === 'percentage' || item.offerType === 'percent') && Number(item.offerValue) > 0
      ? `${item.offerValue}% OFF`
      : item.offerType === 'amount' && Number(item.offerValue) > 0
      ? `€${Number(item.offerValue).toFixed(2)} OFF`
      : null;

  return (
    <div className="pcm-backdrop" onClick={onClose}>
      <div className="pcm-card" onClick={(e) => e.stopPropagation()}>
        {/* Top Banner Image + Close Circle */}
        <div className="pcm-hero">
          {item.image ? (
            <img src={item.image} alt={item.name} className="pcm-hero-img" />
          ) : (
            <div className="pcm-hero-fallback">
              <span style={{ fontSize: 64 }}>{item.emoji || '🍽️'}</span>
            </div>
          )}
          <button
            type="button"
            className="pcm-close-btn"
            onClick={onClose}
            aria-label="Close product customization"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Details & Admin Suggestions */}
        <div className="pcm-body">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
            {(item.isPopular || item.isTopOffer) && (
              <span className="pcm-popular-pill">Popular</span>
            )}
            {item.isSignature && (
              <span className="pcm-sig-pill">
                <Sparkles size={11} /> Signature
              </span>
            )}
            {offerBadge && <span className="pcm-offer-pill">{offerBadge}</span>}
          </div>

          <h2 className="pcm-title">{item.name}</h2>

          <div className="pcm-price-row">
            <span className="pcm-price">€{baseUnitPrice.toFixed(2)}</span>
            {!selectedVariantObj && item.originalPrice > item.price && (
              <span className="pcm-price-orig">€{Number(item.originalPrice).toFixed(2)}</span>
            )}
          </div>

          {item.dietaryNote && (
            <div className="pcm-dietary-note">
              <Sparkles size={13} style={{ flexShrink: 0 }} />
              <span>{item.dietaryNote}</span>
            </div>
          )}

          {item.description && <p className="pcm-desc">{item.description}</p>}

          {/* Portion Variants (if defined) */}
          {variants.length > 0 && (
            <div className="pcm-group">
              <div className="pcm-group-head">
                <h4>Choose Portion Size</h4>
                <span className="pcm-req-badge">Required</span>
              </div>
              <div className="pcm-options-list">
                {variants.map((v) => {
                  const active = selectedVariantObj?.label === v.label;
                  return (
                    <button
                      key={v.label}
                      type="button"
                      className={`pcm-opt-row ${active ? 'active' : ''}`}
                      onClick={() => setSelectedVariantLabel(v.label)}
                    >
                      <span className="pcm-opt-left">
                        <span className={`pcm-radio ${active ? 'checked' : ''}`}>
                          {active && <span className="pcm-radio-dot" />}
                        </span>
                        <span className="pcm-opt-label">{v.label}</span>
                      </span>
                      <span className="pcm-opt-price">€{Number(v.price).toFixed(2)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Admin-Configured Add-on & Suggestion Groups */}
          {addonGroups.map((grp) => {
            const picked = groupSelections[grp.id] || [];
            return (
              <div key={grp.id} className="pcm-group">
                <div className="pcm-group-head">
                  <h4>{grp.title || 'Suggestions'}</h4>
                  {grp.required ? (
                    <span className="pcm-req-badge">Required</span>
                  ) : (
                    <span className="pcm-opt-badge">
                      {grp.multiSelect ? 'Choose multiple' : 'Optional'}
                    </span>
                  )}
                </div>

                <div className="pcm-options-list">
                  {(grp.options || []).map((opt) => {
                    const isPicked = picked.some(
                      (p) => (p.id || p.label) === (opt.id || opt.label)
                    );
                    return (
                      <button
                        key={opt.id || opt.label}
                        type="button"
                        className={`pcm-opt-row ${isPicked ? 'active' : ''}`}
                        onClick={() => toggleOption(grp, opt)}
                      >
                        <span className="pcm-opt-left">
                          {grp.multiSelect ? (
                            <span className={`pcm-check ${isPicked ? 'checked' : ''}`}>
                              {isPicked && <Check size={12} color="#fff" strokeWidth={3} />}
                            </span>
                          ) : (
                            <span className={`pcm-radio ${isPicked ? 'checked' : ''}`}>
                              {isPicked && <span className="pcm-radio-dot" />}
                            </span>
                          )}
                          <span className="pcm-opt-label">{opt.label}</span>
                        </span>
                        <span className="pcm-opt-price">
                          +€{Number(opt.price || 0).toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {validationError && (
            <div className="pcm-error">
              <AlertCircle size={14} /> {validationError}
            </div>
          )}
        </div>

        {/* Sticky Bottom Quantity & Add Button */}
        <div className="pcm-footer">
          <div className="pcm-stepper">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
            >
              <Minus size={16} />
            </button>
            <span>{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              aria-label="Increase quantity"
            >
              <Plus size={16} />
            </button>
          </div>

          <button type="button" className="pcm-add-btn" onClick={handleConfirmAdd}>
            <span>Add</span>
            <span>€{totalPrice.toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
