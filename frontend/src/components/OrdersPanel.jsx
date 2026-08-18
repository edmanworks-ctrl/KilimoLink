import { useState, useEffect } from 'react';
import { marketplace as api } from '../api.js';
import { theme } from '../theme.js';
import { t } from '../translations.js';



export const OrdersPanel = ({ user, notify }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrders = async () => {
    try { setLoading(true); const data = await api.listOrders(); setOrders(Array.isArray(data) ? data : []); setError(null); }
    catch (err) { setError('Failed to load orders.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user) loadOrders(); }, [user]);

  const handleStatus = async (orderId, status) => {
    try { await api.updateOrderStatus(orderId, status); notify('Order status updated.'); loadOrders(); }
    catch (err) { notify('Error: ' + (err.body?.error || err.message)); }
  };

  const handleConfirm = async (orderId) => {
    try { await api.confirmDelivery(orderId); notify('Delivery confirmed! Escrow released.'); loadOrders(); }
    catch (err) { notify('Error: ' + (err.body?.error || err.message)); }
  };

  const handleDispute = async (orderId) => {
    try { await api.raiseDispute(orderId); notify('Dispute filed.'); loadOrders(); }
    catch (err) { notify('Error: ' + (err.body?.error || err.message)); }
  };

  if (loading) return <div style={{ padding: 24, color: theme.text }}>Loading orders...</div>;
  if (error) return <div style={{ padding: 24, color: theme.red }}>{error} <button onClick={loadOrders} style={{ color: theme.accent, background: 'none', border: 'none', cursor: 'pointer' }}>Retry</button></div>;

  const statusColor = (s) => { const m = { processing: theme.accent, in_transit: theme.blue, delivered: theme.gold, disputed: theme.red, cancelled: theme.textDim }; return m[s] || theme.textMuted; };

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>Order Ledger</div>

      {orders.length === 0 ? (
        <div style={{ background: theme.card, padding: 32, borderRadius: 16, border: `1px solid ${theme.cardBorder}`, textAlign: 'center', color: theme.textMuted }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>??</div>
          <div style={{ fontSize: 18 }}>No orders yet</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map(o => (
            <div key={o.id} style={{ background: theme.card, borderRadius: 16, padding: 20, border: `1px solid ${theme.cardBorder}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: theme.text }}>Order #{o.id} - {o.quantity_mt} MT</div>
                  <div style={{ fontSize: 12, color: theme.textMuted }}>KES {Number(o.total_kes || 0).toLocaleString()} � {new Date(o.created_at).toLocaleDateString()}</div>
                </div>
                <span style={{ padding: '4px 14px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: statusColor(o.status) + '20', color: statusColor(o.status) }}>{o.status?.replace('_', ' ').toUpperCase()}</span>
              </div>

              <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {user.role !== 'buyer' && o.status === 'processing' && (
                  <button onClick={() => handleStatus(o.id, 'in_transit')} style={{ background: theme.blue, border: 'none', borderRadius: 8, padding: '6px 14px', color: 'white', fontSize: 12, cursor: 'pointer' }}>Mark In Transit</button>
                )}
                {user.role !== 'buyer' && o.status === 'in_transit' && (
                  <button onClick={() => handleStatus(o.id, 'delivered')} style={{ background: theme.gold, border: 'none', borderRadius: 8, padding: '6px 14px', color: theme.bg, fontSize: 12, cursor: 'pointer' }}>Mark Delivered</button>
                )}
                {user.role === 'buyer' && o.status === 'delivered' && !o.accepted && (
                  <button onClick={() => handleConfirm(o.id)} style={{ background: theme.accent, border: 'none', borderRadius: 8, padding: '6px 14px', color: theme.bg, fontSize: 12, cursor: 'pointer' }}>Confirm & Release Funds</button>
                )}
                {!o.dispute_active && !o.accepted && o.status !== 'disputed' && (
                  <button onClick={() => handleDispute(o.id)} style={{ background: 'transparent', border: `1px solid ${theme.red}`, borderRadius: 8, padding: '6px 14px', color: theme.red, fontSize: 12, cursor: 'pointer' }}>Raise Dispute</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};