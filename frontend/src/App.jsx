import { t } from './translations.js';
import { useState, useEffect } from 'react';
import { auth, setTokens, clearTokens } from './api.js';
import { LoginPage } from './components/LoginPage.jsx';
import { Dashboard } from './components/Dashboard.jsx';
import { Marketplace } from './components/Marketplace.jsx';
import { SupplierInventory } from './components/SupplierInventory.jsx';
import { NewProductForm } from './components/NewProductForm.jsx';
import { OrdersPanel } from './components/OrdersPanel.jsx';
import { LogisticsTracking } from './components/LogisticsTracking.jsx';
import { EscrowTab } from './components/EscrowTab.jsx';
import { QCTab } from './components/QCTab.jsx';
import { AuditTab } from './components/AuditTab.jsx';
import { theme, tabBackgrounds, appBackground } from './theme.js';

const navMap = {
  supplier: ['dashboard', 'products', 'new_product', 'orders', 'escrow'],
  buyer: ['dashboard', 'marketplace', 'orders', 'tracking', 'escrow', 'disputes'],
  admin: ['dashboard', 'qc_queue', 'orders', 'escrow', 'audit_log']
};

const labels = {
  dashboard: t('dashboard'), marketplace: t('marketplace'), products: t('products'),
  new_product: t('new_product'), orders: t('orders'), tracking: t('tracking'),
  escrow: t('escrow'), disputes: t('disputes'), qc_queue: t('qc_queue'),
  audit_log: t('audit_log')
};

const icons = {
  dashboard: '??', marketplace: '??', products: '??', new_product: '?',
  orders: '??', tracking: '??', escrow: '??', disputes: '??',
  qc_queue: '??', audit_log: '??'
};

function TabPlaceholder({ title, icon, text }) {
  return React.createElement('div', null,
    React.createElement('div', { style: { fontSize: 24, fontWeight: 800, marginBottom: 24, color: theme.text } }, icon + ' ' + title),
    React.createElement('div', { style: { background: theme.card, backdropFilter: 'blur(10px)', padding: 32, borderRadius: 16, border: '1px solid ' + theme.cardBorder } },
      React.createElement('div', { style: { textAlign: 'center', color: theme.textMuted } },
        React.createElement('div', { style: { fontSize: 48, marginBottom: 16 } }, icon),
        React.createElement('div', { style: { fontSize: 16 } }, text)
      )
    )
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notification, setNotification] = useState(null);
  const notify = (msg) => { setNotification(msg); setTimeout(() => setNotification(null), 4000); };

  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem('kilimolink_access_token');
    if (!token) { setAuthLoading(false); return; }
    auth.me().then(data => { if (!cancelled) setUser(data.user); }).catch(() => { clearTokens(); }).finally(() => { if (!cancelled) setAuthLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleLogin = (userData) => { setUser(userData); setActiveTab('dashboard'); };
  const handleLogout = async () => { try { await auth.logout(); } catch {} clearTokens(); setUser(null); setActiveTab('dashboard'); };

  if (authLoading) return <div style={{ minHeight: '100vh', background: tabBackgrounds[activeTab] || appBackground, display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.accent, fontSize: 18 }}>{t('loading')}</div>;
  if (!user) return <LoginPage onLogin={handleLogin} />;

  const tabs = navMap[user.role] || ['dashboard'];

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard user={user} />;
      case 'marketplace': return <Marketplace user={user} notify={notify} />;
      case 'products': return <SupplierInventory user={user} />;
      case 'new_product': return <NewProductForm user={user} notify={notify} onCreated={() => setActiveTab('products')} />;
      case 'orders': case 'disputes': return <OrdersPanel user={user} notify={notify} />;
      case 'tracking': return <LogisticsTracking user={user} />;
      case 'escrow': return <EscrowTab user={user} />;
      case 'qc_queue': return <QCTab user={user} notify={notify} />;
      case 'audit_log': return <AuditTab user={user} />;
      default: return <Dashboard user={user} />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: tabBackgrounds[activeTab] || appBackground }}>
      <div style={{ width: 240, background: theme.sidebar, backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderRight: `1px solid ${theme.cardBorder}`, display: 'flex', flexDirection: 'column', height: '100vh', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ padding: '24px 20px', borderBottom: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: theme.accent }}>KilimoLink</div>
          <div style={{ fontSize: 10, color: theme.textMuted }}>Cross-border trade</div>
        </div>
        <div style={{ padding: '12px 16px', borderBottom: `1px solid ${theme.cardBorder}` }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: theme.text }}>{user.name}</div>
          <div><span style={{ background: theme.accentGlow, padding: '2px 10px', borderRadius: 20, fontSize: 10, color: theme.accent }}>{user.role.toUpperCase()}</span></div>
        </div>
        <nav style={{ flex: 1, padding: '16px 8px' }}>
          {tabs.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, border: 'none', background: activeTab === tab ? theme.accentGlow : 'transparent', color: activeTab === tab ? theme.accent : theme.textMuted, cursor: 'pointer', marginBottom: 4, textAlign: 'left', fontSize: 13 }}>
              <span style={{ fontSize: 16 }}>{icons[tab]}</span><span>{labels[tab]}</span>
            </button>
          ))}
        </nav>
        <div style={{ padding: 16, borderTop: `1px solid ${theme.cardBorder}` }}>
          <button onClick={handleLogout} style={{ width: '100%', background: 'transparent', border: `1px solid ${theme.accent}`, borderRadius: 8, padding: '8px', color: theme.accent, cursor: 'pointer' }}>{t('logout')}</button>
        </div>
      </div>
      <main style={{ flex: 1, padding: 24, overflowY: 'auto' }}>{renderTab()}</main>
      {notification && (
        <div onClick={() => setNotification(null)} style={{ position: 'fixed', bottom: 20, right: 20, background: theme.card, backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', border: `1px solid ${theme.accent}`, borderRadius: 12, padding: '12px 20px', zIndex: 10000, boxShadow: '0 8px 20px rgba(0,0,0,0.4)', cursor: 'pointer' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span style={{ fontSize: 16 }}>?</span><span style={{ fontSize: 13, color: theme.text }}>{notification}</span></div>
        </div>
      )}
    </div>
  );
}