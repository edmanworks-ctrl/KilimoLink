import { useState, useEffect } from 'react';
import { marketplace as api } from '../api.js';
import { theme } from '../theme.js';
import { t } from '../translations.js';

export const QCTab = ({ user, notify }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    try { setLoading(true); const p = await api.listPendingProducts(); setProducts(Array.isArray(p) ? p : []); setError(null); }
    catch (err) { setError(err.body?.error || err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user) load(); }, [user]);

  const approve = async (id) => {
    try { await api.approveProduct(id); notify('Product approved!'); load(); }
    catch (err) { setError(err.body?.error || err.message); }
  };

  const reject = async (id) => {
    try { await api.rejectProduct(id); notify('Product rejected.'); load(); }
    catch (err) { setError(err.body?.error || err.message); }
  };

  if (loading) return <div style={{ color: theme.text, padding: 24 }}>{t('loading')}</div>;
  if (error) return <div style={{ color: theme.red, padding: 24 }}>{error} <button onClick={load} style={{ color: theme.accent, background: 'none', border: 'none', cursor: 'pointer' }}>{t('retry')}</button></div>;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>{t('qc_queue')}</div>

      {products.length === 0 ? (
        <div style={{ background: theme.card, backdropFilter: 'blur(10px)', borderRadius: 16, padding: 32, textAlign: 'center', border: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 48, marginBottom: 12, color: theme.textMuted }}>🔬</div>
          <div style={{ fontSize: 16, color: theme.textMuted }}>{t('placeholder_qc')}</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {products.map(p => (
            <div key={p.id} style={{ background: theme.card, backdropFilter: 'blur(10px)', borderRadius: 16, padding: 20, border: `1px solid ${theme.cardBorder}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16, color: theme.text }}>{p.product_name} <span style={{ fontSize: 12, color: theme.textMuted }}>({p.grade})</span></div>
                  <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>
                    {p.region} · {p.quantity_mt} MT · TZS {Number(p.price_tzs).toLocaleString()} · Moisture: {p.moisture}%
                  </div>
                  {p.certification && <div style={{ fontSize: 11, color: theme.gold, marginTop: 2 }}>{p.certification}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <button onClick={() => approve(p.id)} style={{ background: theme.accent, border: 'none', borderRadius: 8, padding: '8px 16px', color: theme.bg, fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>
                    {t('qcApprove')}
                  </button>
                  <button onClick={() => reject(p.id)} style={{ background: 'transparent', border: `1px solid ${theme.red}`, borderRadius: 8, padding: '8px 16px', color: theme.red, cursor: 'pointer', fontSize: 13 }}>
                    {t('qcReject')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
