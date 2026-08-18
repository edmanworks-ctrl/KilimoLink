import { useState, useEffect } from 'react';
import { marketplace as api } from '../api.js';
import { theme } from '../theme.js';
import { t } from '../translations.js';

export const EscrowTab = ({ user }) => {
  const [summary, setSummary] = useState(null);
  const [escrows, setEscrows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const s = await api.getEscrowSummary();
        setSummary(s);
        const list = await api.listEscrowsByStatus('held');
        setEscrows(Array.isArray(list) ? list : []);
        setError(null);
      } catch (err) {
        setError(err.body?.error || err.message);
      } finally { setLoading(false); }
    })();
  }, [user]);

  if (loading) return <div style={{ color: theme.text, padding: 24 }}>{t('loading')}</div>;
  if (error) return <div style={{ color: theme.red, padding: 24 }}>{error}</div>;

  const totalHeld = summary?.totalHeld || 0;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>{t('escrow')}</div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ background: theme.card, backdropFilter: 'blur(10px)', borderRadius: 20, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>Total Held (KES)</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: theme.gold }}>KES {Number(totalHeld).toLocaleString()}</div>
        </div>
        <div style={{ background: theme.card, backdropFilter: 'blur(10px)', borderRadius: 20, padding: 24, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>Active Escrows</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: theme.accent }}>{summary?.activeEscrowsCount || 0}</div>
        </div>
      </div>

      {escrows.length > 0 && (
        <div style={{ background: theme.card, backdropFilter: 'blur(10px)', borderRadius: 16, padding: 20, border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: theme.text, marginBottom: 16 }}>Active Escrow Records</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {escrows.map(e => (
              <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: theme.accentGlow, borderRadius: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, color: theme.text }}>Escrow #{e.id} — Order #{e.order_id}</div>
                  <div style={{ fontSize: 12, color: theme.textMuted }}>Supplier: {e.supplier_pct}% | Platform: {e.platform_pct}%</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: theme.accent }}>KES {Number(e.balance_kes).toLocaleString()}</div>
                  <div style={{ fontSize: 11, color: theme.gold, textTransform: 'uppercase' }}>{e.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
