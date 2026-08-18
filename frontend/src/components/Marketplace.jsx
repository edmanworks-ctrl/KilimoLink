import { useState, useEffect } from 'react';
import { marketplace as api } from '../api.js';
import { theme } from '../theme.js';
import { t } from '../translations.js';

const EXCHANGE = { TZS_KES: 0.0493 };
const toKES = (tzs) => Number((tzs * EXCHANGE.TZS_KES).toFixed(0));

// Map product names to crop images
const cropImages = {
  maize: '/images/crops/maize.jpg', rice: '/images/crops/rice.jpg',
  sorghum: '/images/crops/sorghum.jpg', beans: '/images/crops/beans.jpg',
  sesame: '/images/crops/sesame.jpg', coffee: '/images/crops/coffee.jpg',
  groundnuts: '/images/crops/groundnuts.jpg', sunflower: '/images/crops/sunflower.jpg',
  millet: '/images/crops/millet.jpg', wheat: '/images/crops/wheat.jpg'
};

function getCropImage(productName) {
  if (!productName) return null;
  const name = productName.toLowerCase();
  for (const [key, url] of Object.entries(cropImages)) {
    if (name.includes(key)) return url;
  }
  return null;
}

// Seller-uploaded photos take priority, then stock crop image, then emoji
function getProductImage(p) {
  const uploaded = Array.isArray(p.images) ? p.images.find(img => img.startsWith('http')) : null;
  if (uploaded) return { type: 'upload', url: uploaded };
  const crop = getCropImage(p.product_name);
  if (crop) return { type: 'crop', url: crop };
  return null;
}



export const Marketplace = ({ user, notify }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [qty, setQty] = useState(5);
  const [ordering, setOrdering] = useState(false);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await api.listProducts();
      setProducts(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError('Failed to load marketplace.');
    } finally { setLoading(false); }
  };

  useEffect(() => { if (user) loadProducts(); }, [user]);

  const handlePurchase = async () => {
    if (!selected || qty <= 0 || qty > selected.quantity_mt) return;
    setOrdering(true);
    try {
      await api.createOrder({ productId: selected.id, quantityMt: qty });
      notify('Order placed! Escrow funded.');
      setSelected(null);
      loadProducts();
    } catch (err) {
      setError(err.body?.error || err.message || 'Order failed.');
    } finally { setOrdering(false); }
  };

  if (loading) return <div style={{ padding: 24, color: theme.text }}>Loading marketplace...</div>;
  if (error) return <div style={{ padding: 24, color: theme.red }}>{error} <button onClick={loadProducts} style={{ color: theme.accent, background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>Grain Hub Marketplace</div>

      {products.length === 0 ? (
        <div style={{ background: theme.card, padding: 32, borderRadius: 16, border: `1px solid ${theme.cardBorder}`, textAlign: 'center', color: theme.textMuted }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>??</div>
          <div style={{ fontSize: 18, marginBottom: 8 }}>No products available</div>
          <div style={{ fontSize: 14 }}>Check back later or list your own commodities.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {products.filter(p => p.quantity_mt > 0).map(p => (
            <div key={p.id} style={{ background: theme.card, borderRadius: 16, border: `1px solid ${theme.cardBorder}`, overflow: 'hidden', transition: '0.2s', cursor: 'pointer' }} onClick={() => { setSelected(p); setQty(1); }}>
              <div style={{ height: 160, background: theme.sidebar, position: 'relative', overflow: 'hidden' }}>
                {(() => {
                  const image = getProductImage(p);
                  if (image) return <img src={image.url} alt={p.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.style.display = 'none'} />;
                  if (p.images?.[0]) return <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>{p.images[0]}</span>;
                  return <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>🌾</span>;
                })()}
                <span style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(46,204,113,0.2)', color: theme.accent, padding: '3px 10px', borderRadius: 10, fontSize: 11, fontWeight: 600 }}>✓ QC PASS</span>
              </div>
              <div style={{ padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: theme.text }}>{p.product_name} <span style={{ fontSize: 12, color: theme.textMuted }}>({p.grade})</span></div>
                <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>{p.region}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: theme.accent }}>KES {toKES(p.price_tzs).toLocaleString()}/MT</div>
                    <div style={{ fontSize: 11, color: theme.textMuted }}>TZS {Number(p.price_tzs).toLocaleString()}</div>
                  </div>
                  <div style={{ fontSize: 12, color: theme.textMuted }}>{p.quantity_mt} MT</div>
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {p.moisture != null && <span style={{ fontSize: 10, background: theme.accentGlow, color: theme.accent, padding: '2px 8px', borderRadius: 10 }}>Moist {p.moisture}%</span>}
                  {p.certification && <span style={{ fontSize: 10, background: theme.accentGlow, color: theme.gold, padding: '2px 8px', borderRadius: 10 }}>{p.certification}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }} onClick={() => setSelected(null)}>
          <div style={{ background: theme.card, borderRadius: 20, padding: 28, maxWidth: 440, width: '90%', border: `1px solid ${theme.cardBorder}` }} onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 20, color: theme.text, marginBottom: 16 }}>Purchase: {selected.product_name}</div>
            {(() => {
              const modalImg = getProductImage(selected);
              if (modalImg) return (
                <div style={{ height: 140, borderRadius: 12, overflow: 'hidden', background: theme.sidebar, marginBottom: 12 }}>
                  <img src={modalImg.url} alt={selected.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.style.display = 'none'} />
                </div>
              );
              return null;
            })()}
            <div style={{ fontSize: 13, color: theme.textMuted, marginBottom: 8 }}>Available: {selected.quantity_mt} MT � Price: KES {toKES(selected.price_tzs).toLocaleString()}/MT</div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: theme.textMuted, display: 'block', marginBottom: 4 }}>Quantity (MT)</label>
              <input type="number" min="1" max={selected.quantity_mt} value={qty} onChange={e => setQty(Math.min(selected.quantity_mt, Math.max(1, Number(e.target.value) || 1)))}
                style={{ width: '100%', background: theme.sidebar, border: `1px solid ${theme.cardBorder}`, borderRadius: 8, padding: 10, color: theme.text }} />
            </div>
            <div style={{ background: theme.accentGlow, padding: 16, borderRadius: 12, marginBottom: 20 }}>
              <div style={{ fontSize: 14, color: theme.text }}>Total: <strong style={{ color: theme.accent }}>KES {(toKES(selected.price_tzs) * qty).toLocaleString()}</strong></div>
              <div style={{ fontSize: 11, color: theme.gold, marginTop: 4 }}>Funds held in escrow until delivery confirmed.</div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => setSelected(null)} style={{ flex: 1, background: 'transparent', border: `1px solid ${theme.cardBorder}`, borderRadius: 10, padding: 12, color: theme.text, cursor: 'pointer' }}>Cancel</button>
              <button onClick={handlePurchase} disabled={ordering} style={{ flex: 2, background: ordering ? theme.textDim : theme.accent, border: 'none', borderRadius: 10, padding: 12, fontWeight: 600, color: theme.bg, cursor: ordering ? 'not-allowed' : 'pointer' }}>
                {ordering ? t('processing') : t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};