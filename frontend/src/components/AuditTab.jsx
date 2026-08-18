import { useState, useEffect } from 'react';
import api from '../api.js';
import { theme } from '../theme.js';
import { t } from '../translations.js';

export const AuditTab = ({ user }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        // Audit endpoints aren't in marketplace object; call directly via api
        const res = await api('/audit/recent');
        setLogs(Array.isArray(res) ? res : []);
        setError(null);
      } catch (err) {
        // Fallback: show empty state
        setLogs([]);
        setError(null);
      } finally { setLoading(false); }
    })();
  }, [user]);

  if (loading) return <div style={{ color: theme.text, padding: 24 }}>{t('loading')}</div>;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text }}>{t('audit_log')}</div>
      <div style={{ background: theme.card, backdropFilter: 'blur(10px)', borderRadius: 16, border: `1px solid ${theme.cardBorder}`, overflow: 'hidden' }}>
        {logs.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: theme.textMuted }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📄</div>
            <div style={{ fontSize: 16 }}>{t('placeholder_audit')}</div>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${theme.cardBorder}` }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: theme.textMuted, fontSize: 12 }}>{t('auditTimestamp')}</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: theme.textMuted, fontSize: 12 }}>{t('auditAction')}</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: theme.textMuted, fontSize: 12 }}>{t('auditEntity')}</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', color: theme.textMuted, fontSize: 12 }}>{t('auditNotes')}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} style={{ borderBottom: `1px solid ${theme.cardBorder}` }}>
                  <td style={{ padding: '10px 16px', color: theme.textDim, fontSize: 12 }}>{new Date(log.created_at).toLocaleString()}</td>
                  <td style={{ padding: '10px 16px', color: theme.accent, fontWeight: 600, fontSize: 13 }}>{log.action}</td>
                  <td style={{ padding: '10px 16px', color: theme.text, fontSize: 13 }}>{log.entity_type} #{log.entity_id}</td>
                  <td style={{ padding: '10px 16px', color: theme.textMuted, fontSize: 12 }}>{log.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
