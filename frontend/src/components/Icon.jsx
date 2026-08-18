export function Icon({ name, size = 18 }) {
  const map = {
    dashboard: '📊',
    marketplace: '🛒',
    products: '🌾',
    new_product: '➕',
    orders: '📦',
    tracking: '🚚',
    escrow: '💰',
    disputes: '⚖️',
    qc_queue: '🔬',
    audit_log: '📄',
    logout: '🚪',
    check: '✅'
  };
  return <span style={{ fontSize: size }}>{map[name] || '•'}</span>;
}
