// Shared theme for KilimoLink — single source of truth
export const theme = {
  bg: "#0A0F0D",
  card: "rgba(17, 25, 22, 0.58)",
  cardBorder: "rgba(30, 46, 36, 0.7)",
  accent: "#2ECC71",
  accentDark: "#27AE60",
  accentGlow: "rgba(46, 204, 113, 0.15)",
  gold: "#F39C12",
  red: "#E74C3C",
  blue: "#3498DB",
  text: "#E8F5E9",
  textMuted: "#7A9E85",
  textDim: "#4A6B52",
  sidebar: "rgba(9, 15, 12, 0.75)",
};

// Dark overlay for all backgrounds
const overlay = `linear-gradient(rgba(10,15,13,0.85), rgba(10,15,13,0.92))`;

// Per-tab crop backgrounds (set to 'cover' with dark overlay)
export const tabBackgrounds = {
  dashboard: `${overlay}, url('/images/crops/wheat.jpg') center/cover no-repeat fixed`,
  marketplace: `${overlay}, url('/images/crops/rice.jpg') center/cover no-repeat fixed`,
  products: `${overlay}, url('/images/crops/wheat.jpg') center/cover no-repeat fixed`,
  new_product: `${overlay}, url('/images/crops/maize.jpg') center/cover no-repeat fixed`,
  orders: `${overlay}, url('/images/crops/sorghum.jpg') center/cover no-repeat fixed`,
  disputes: `${overlay}, url('/images/crops/sorghum.jpg') center/cover no-repeat fixed`,
  tracking: `${overlay}, url('/images/crops/sunflower.jpg') center/cover no-repeat fixed`,
  escrow: `${overlay}, url('/images/crops/coffee.jpg') center/cover no-repeat fixed`,
  qc_queue: `${overlay}, url('/images/crops/beans.jpg') center/cover no-repeat fixed`,
  audit_log: `${overlay}, url('/images/crops/maize-field.jpg') center/cover no-repeat fixed`,
};

// Default app background (used on load and login)
export const appBackground = tabBackgrounds.dashboard;

// Glassmorphism helpers
export const glass = {
  card: {
    background: theme.card,
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    borderRadius: 16,
    border: `1px solid ${theme.cardBorder}`,
  },
  sidebar: {
    background: theme.sidebar,
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
  },
};

export const inputStyle = {
  width: '100%',
  background: 'rgba(13, 20, 16, 0.7)',
  border: `1px solid rgba(30, 46, 36, 0.7)`,
  borderRadius: 8,
  padding: '10px 12px',
  color: theme.text,
  fontSize: 13,
};

export const labelStyle = {
  fontSize: 12,
  color: theme.textMuted,
  display: 'block',
  marginBottom: 4,
};

