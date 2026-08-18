import { useState, useEffect } from 'react';
import api from '../api.js';
import { Icon } from './Icon.jsx';
import { theme } from '../theme.js';
import { t } from '../translations.js';



export const LogisticsTracking = ({ user }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingUpdates, setTrackingUpdates] = useState([]);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        setLoading(true);
        const response = await api('/orders');
        // Filter orders that are in transit or processing
        const activeOrders = response.filter(order =>
          order.status === 'processing' || order.status === 'in_transit'
        );
        setOrders(activeOrders);
        setError(null);
      } catch (err) {
        console.error('Failed to load orders:', err);
        setError('Failed to load tracking data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadOrders();
    }
  }, [user]);

  const handleOrderSelect = (order) => {
    setSelectedOrder(order);
    // Initialize tracking updates with current tracking data
    setTrackingUpdates(order.tracking || []);
  };

  const handleTrackingUpdate = async (stageIndex) => {
    try {
      // Update local state first for immediate feedback
      const updatedTracking = trackingUpdates.map((stage, index) =>
        index === stageIndex ? { ...stage, done: true, ts: new Date().toISOString() } : stage
      );
      setTrackingUpdates(updatedTracking);

      // Send update to backend
      await api(`/orders/${selectedOrder.id}/tracking`, {
        method: 'PATCH',
        body: JSON.stringify({ tracking: updatedTracking })
      });

      // Update the order in the list
      setOrders(orders.map(order =>
        order.id === selectedOrder.id
          ? { ...order, tracking: updatedTracking }
          : order
      ));
    } catch (err) {
      console.error('Failed to update tracking:', err);
      setError('Failed to update tracking. Please try again.');
    }
  };

  const getNextStage = () => {
    if (!trackingUpdates) return null;
    const nextIndex = trackingUpdates.findIndex(stage => !stage.done);
    return nextIndex !== -1 ? nextIndex : null;
  };

  if (loading) {
    return <div style={{ padding: 24, color: theme.text }}>Loading tracking data...</div>;
  }

  if (error) {
    return <div style={{ padding: 24, color: theme.red }}>{error}</div>;
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>
        🚚 Logistics & Freight Tracking
      </div>

      {orders.length === 0 ? (
        <div style={{ background: theme.card, padding: 24, borderRadius: 16, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ textAlign: 'center', color: theme.textMuted }}>
            <div style={{ fontSize: 20, marginBottom: 16 }}>📦 No active shipments</div>
            <div style={{ fontSize: 14 }}>All your orders have been delivered or are not yet in transit.</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: 20, marginBottom: 24 }}>
          {orders.map(order => (
            <div
              key={order.id}
              style={{
                background: theme.card,
                borderRadius: 16,
                border: `1px solid ${theme.cardBorder}`,
                padding: 20,
                cursor: 'pointer'
              }}
              onClick={() => handleOrderSelect(order)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: theme.text }}>
                    Order #{order.id} - {order.product_name}
                  </div>
                  <div style={{ fontSize: 12, color: theme.textMuted }}>
                    {order.quantity_mt} MT · {order.status.toUpperCase()}
                  </div>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: 20,
                  fontSize: 11,
                  background: order.status === 'in_transit' ? theme.accentGlow :
                              order.status === 'processing' ? theme.gold :
                              theme.red,
                  color: order.status === 'in_transit' ? theme.accent :
                         order.status === 'processing' ? theme.text :
                         'white'
                }}>
                  {order.status.toUpperCase()}
                </span>
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 14, color: theme.textMuted, marginBottom: 8 }}>Tracking Progress</div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                  {order.tracking?.map((stage, index) => (
                    <div key={index} style={{
                      flex: 1,
                      height: 8,
                      borderRadius: 4,
                      background: stage.done ? theme.accent : theme.cardBorder
                    }}></div>
                  )) || <div style={{ color: theme.textMuted, fontSize: 12 }}>No tracking data</div>}
                </div>
                <div style={{ fontSize: 12, color: theme.textMuted }}>
                  {order.tracking?.filter(s => s.done).length || 0} of {order.tracking?.length || 0} stages completed
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={(e) => { e.stopPropagation(); handleOrderSelect(order); }}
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
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div style={{
          background: theme.card,
          borderRadius: 16,
          border: `1px solid ${theme.cardBorder}`,
          padding: 24,
          marginTop: 24
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: theme.text }}>
                Order #{selectedOrder.id} Tracking Details
              </div>
              <div style={{ fontSize: 14, color: theme.textMuted }}>
                {selectedOrder.product_name} · {selectedOrder.quantity_mt} MT
              </div>
            </div>
            <button
              onClick={() => setSelectedOrder(null)}
              style={{
                background: 'transparent',
                border: `1px solid ${theme.cardBorder}`,
                borderRadius: 8,
                padding: '6px 12px',
                color: theme.text,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>

          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, color: theme.text }}>
              Shipment Progress
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {trackingUpdates?.map((stage, index) => (
                <div key={index} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: stage.done ? theme.accentGlow : 'transparent',
                  border: `1px solid ${stage.done ? 'transparent' : theme.cardBorder}`
                }}>
                  <div style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: stage.done ? theme.accent : theme.cardBorder,
                    color: stage.done ? theme.bg : theme.textDim,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    flexShrink: 0
                  }}>
                    {stage.done ? '✓' : index + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: theme.text }}>{stage.stage}</div>
                    {stage.done && stage.ts && (
                      <div style={{ fontSize: 11, color: theme.textMuted }}>
                        Completed: {new Date(stage.ts).toLocaleString()}
                      </div>
                    )}
                  </div>
                  {!stage.done && user.role === 'supplier' && index === getNextStage() && (
                    <button
                      onClick={() => handleTrackingUpdate(index)}
                      style={{
                        background: theme.blue,
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: 6,
                        fontSize: 12,
                        color: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: theme.accentGlow, padding: 16, borderRadius: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8, color: theme.accent }}>
              Next Steps
            </div>
            <div style={{ fontSize: 13, color: theme.text }}>
              {getNextStage() !== null ? (
                `Ready to mark "${trackingUpdates[getNextStage()].stage}" as complete when the shipment reaches this stage.`
              ) : (
                'All tracking stages completed! Order should be delivered soon.'
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
