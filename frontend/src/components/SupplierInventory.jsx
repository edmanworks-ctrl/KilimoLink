import { useState, useEffect } from 'react';
import api from '../api.js';
import { Icon } from './Icon.jsx';
import { theme } from '../theme.js';
import { t } from '../translations.js';



export const SupplierInventory = ({ user }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({
    quantityMt: 0,
    priceTzs: 0,
    description: ''
  });

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        const response = await api(`/products/supplier`);
        setProducts(response);
        setError(null);
      } catch (err) {
        console.error('Failed to load supplier products:', err);
        setError('Failed to load products. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadProducts();
    }
  }, [user]);

  const handleEdit = (product) => {
    setEditingProduct(product);
    setEditForm({
      quantityMt: product.quantity_mt,
      priceTzs: product.price_tzs,
      description: product.description
    });
  };

  const handleUpdate = async () => {
    try {
      await api(`/products/${editingProduct.id}/quantity`, {
        method: 'PATCH',
        body: JSON.stringify({ quantityMt: editForm.quantityMt })
      });

      // Update local state
      setProducts(products.map(p =>
        p.id === editingProduct.id
          ? { ...p, quantity_mt: editForm.quantityMt, price_tzs: editForm.priceTzs, description: editForm.description }
          : p
      ));

      setEditingProduct(null);
    } catch (err) {
      console.error('Failed to update product:', err);
      setError('Failed to update product. Please try again.');
    }
  };

  if (loading) {
    return <div style={{ padding: 24, color: theme.text }}>Loading inventory...</div>;
  }

  if (error) {
    return <div style={{ padding: 24, color: theme.red }}>{error}</div>;
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>
        🌾 Supplier Inventory Management
      </div>

      {products.length === 0 ? (
        <div style={{ background: theme.card, padding: 24, borderRadius: 16, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ textAlign: 'center', color: theme.textMuted }}>
            <div style={{ fontSize: 20, marginBottom: 16 }}>📦 No products found</div>
            <div style={{ fontSize: 14 }}>Your inventory is currently empty. Create new products to get started.</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 20 }}>
          {products.map(product => (
            <div key={product.id} style={{
              background: theme.card,
              borderRadius: 16,
              border: `1px solid ${theme.cardBorder}`,
              padding: 20,
              position: 'relative'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: theme.text }}>{product.product_name}</div>
                  <div style={{ fontSize: 12, color: theme.textMuted }}>{product.grade} · {product.region}</div>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: 20,
                  fontSize: 11,
                  background: product.status === 'approved' ? theme.accentGlow :
                              product.status === 'pending' ? theme.gold :
                              theme.red,
                  color: product.status === 'approved' ? theme.accent :
                         product.status === 'pending' ? theme.text :
                         'white'
                }}>
                  {product.status.toUpperCase()}
                </span>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 14, color: theme.textMuted, marginBottom: 8 }}>Quality Metrics</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: 12 }}>
                  <div><span style={{ color: theme.textMuted }}>Moisture:</span> <span style={{ color: theme.text }}>{product.moisture}%</span></div>
                  <div><span style={{ color: theme.textMuted }}>Foreign:</span> <span style={{ color: theme.text }}>{product.foreign_matter}%</span></div>
                  <div><span style={{ color: theme.textMuted }}>Broken:</span> <span style={{ color: theme.text }}>{product.broken_ratio}%</span></div>
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 14, color: theme.textMuted, marginBottom: 8 }}>Inventory Details</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: theme.accent }}>
                  {product.quantity_mt} MT available
                </div>
                <div style={{ fontSize: 12, color: theme.textMuted }}>
                  {Math.round(product.quantity_mt * 20)} × 50kg bags
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 14, color: theme.textMuted, marginBottom: 4 }}>Price</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: theme.gold }}>
                  TZS {Number(product.price_tzs).toLocaleString()} / MT
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button
                  onClick={() => handleEdit(product)}
                  style={{
                    flex: 1,
                    background: theme.accent,
                    border: 'none',
                    padding: '8px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    color: theme.bg,
                    cursor: 'pointer'
                  }}
                >
                  Edit Details
                </button>
                <button
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: `1px solid ${theme.cardBorder}`,
                    padding: '8px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    color: theme.text,
                    cursor: 'pointer'
                  }}
                >
                  View Orders
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingProduct && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 3000
        }}>
          <div style={{
            background: theme.card,
            borderRadius: 24,
            padding: 28,
            maxWidth: 500,
            width: '90%',
            border: `1px solid ${theme.cardBorder}`
          }}>
            <div style={{ fontWeight: 700, fontSize: 20, color: theme.text, marginBottom: 20 }}>
              Edit Product: {editingProduct.product_name}
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: theme.textMuted, display: 'block', marginBottom: 4 }}>
                Available Quantity (MT)
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={editForm.quantityMt}
                onChange={e => setEditForm({...editForm, quantityMt: parseFloat(e.target.value) || 0})}
                style={{
                  width: '100%',
                  background: theme.sidebar,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 8,
                  padding: 10,
                  color: 'white'
                }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: theme.textMuted, display: 'block', marginBottom: 4 }}>
                Price per MT (TZS)
              </label>
              <input
                type="number"
                min="1000"
                value={editForm.priceTzs}
                onChange={e => setEditForm({...editForm, priceTzs: parseInt(e.target.value) || 0})}
                style={{
                  width: '100%',
                  background: theme.sidebar,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 8,
                  padding: 10,
                  color: 'white'
                }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: theme.textMuted, display: 'block', marginBottom: 4 }}>
                Description
              </label>
              <textarea
                value={editForm.description}
                onChange={e => setEditForm({...editForm, description: e.target.value})}
                style={{
                  width: '100%',
                  background: theme.sidebar,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 8,
                  padding: 10,
                  color: 'white',
                  minHeight: 80,
                  resize: 'vertical'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={() => setEditingProduct(null)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 8,
                  padding: '10px',
                  color: theme.text,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                style={{
                  flex: 2,
                  background: theme.accent,
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px',
                  fontWeight: 600,
                  color: theme.bg,
                  cursor: 'pointer'
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
