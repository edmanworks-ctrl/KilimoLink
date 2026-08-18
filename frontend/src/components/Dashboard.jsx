import { theme } from '../theme.js';
import { t } from '../translations.js';

export function Dashboard({ user }) {
  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 8, color: theme.text }}>
        Control Hub Dashboard
      </div>
      <div style={{ color: theme.textMuted, fontSize: 14 }}>
        Account Scope: {user.name} ({user.role})
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginTop: 24 }}>
        <div style={{
          background: theme.card, backdropFilter: 'blur(10px)',
          borderRadius: 20, padding: 24, border: `1px solid ${theme.cardBorder}`
        }}>
          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>Network Rate Parity</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: theme.accent }}>1 TZS = 0.0493 KES</div>
          <div style={{ fontSize: 11, color: theme.textDim, marginTop: 4 }}>Live cross-border exchange</div>
        </div>
        <div style={{
          background: theme.card, backdropFilter: 'blur(10px)',
          borderRadius: 20, padding: 24, border: `1px solid ${theme.cardBorder}`
        }}>
          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>Nairobi Liquidity Base</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: theme.blue }}>USD/KES 129.5</div>
          <div style={{ fontSize: 11, color: theme.textDim, marginTop: 4 }}>Clearing network pool</div>
        </div>
        <div style={{
          background: theme.card, backdropFilter: 'blur(10px)',
          borderRadius: 20, padding: 24, border: `1px solid ${theme.cardBorder}`
        }}>
          <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>Your Role</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: theme.gold }}>{user.role.toUpperCase()}</div>
          <div style={{ fontSize: 11, color: theme.textDim, marginTop: 4 }}>{user.email}</div>
        </div>
      </div>
    </div>
  );
}
