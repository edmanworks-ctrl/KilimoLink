import { t } from '../translations.js';
import { useState } from 'react';
import { auth, setTokens } from '../api.js';
import { Icon } from './Icon.jsx';
import { theme } from '../theme.js';



export const LoginPage = ({ onLogin }) => {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('buyer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Email validation
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Password validation
  const isValidPassword = (password) => {
    return password.length >= 8;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Validate inputs
    if (!email || !isValidEmail(email)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    if (!password || !isValidPassword(password)) {
      setError('Password must be at least 8 characters');
      setLoading(false);
      return;
    }

    if (mode === 'register' && !name.trim()) {
      setError('Please enter your name');
      setLoading(false);
      return;
    }

    try {
      if (mode === 'login') {
        const data = await auth.login({ email, password });
        setTokens(data.accessToken, data.refreshToken);
        onLogin(data.user);
      } else {
        const data = await auth.register({ email, name, password, role });
        setTokens(data.accessToken, data.refreshToken);
        onLogin(data.user);
      }
    } catch (err) {
      console.error('Authentication error:', err);
      const details = err.body?.details;
      const msg = details?.length
        ? details.join('; ')
        : (err.body?.error || err.message || 'Authentication failed. Please check your credentials.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Quick one-click demo login
  const demoLogin = async (demoEmail, demoPassword, demoName, demoRole) => {
    setMode("login");
    setError(null);
    setLoading(true);
    setEmail(demoEmail);
    setPassword(demoPassword);
    try {
      const data = await auth.login({ email: demoEmail, password: demoPassword });
      setTokens(data.accessToken, data.refreshToken);
      onLogin(data.user);
    } catch (err) {
      const msg = err.body?.error || err.message;
      setError(msg + " — please register a " + demoName + " (" + demoRole + ") account first, or use the form above.");
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: "Admin", sw: "Msimamizi", icon: "??", email: "admin@kilimo.com", password: "AdminPass123!", name: "Admin", role: "admin", bg: "rgba(243, 156, 18, 0.15)", color: "#F39C12" },
    { label: "Supplier", sw: "Muuzaji", icon: "??", email: "supplier@demo.com", password: "supplier123", name: "Supplier", role: "supplier", bg: "rgba(46, 204, 113, 0.15)", color: "#2ECC71" },
    { label: "Buyer", sw: "Mnunuzi", icon: "??", email: "buyer@demo.com", password: "buyer12345", name: "Buyer", role: "buyer", bg: "rgba(52, 152, 219, 0.15)", color: "#3498DB" },
  ];

  return (
    <div style={{
      minHeight: "100vh",
      background: `linear-gradient(rgba(10,15,13,0.3), rgba(10,15,13,0.4)), url('/images/crops/maize-grain.jpg') center/cover no-repeat`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20
    }}>
      <div style={{ maxWidth: 440, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 56 }}>🌾</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: theme.accent }}>KilimoLink</div>
          <div style={{ color: theme.textMuted }}>Tanzania → Nairobi Grain Exchange</div>
        </div>

        <div style={{
          background: theme.card,
          borderRadius: 20,
          padding: 32,
          border: `1px solid ${theme.cardBorder}`
        }}>
          <div style={{
            fontWeight: 700,
            marginBottom: 24,
            fontSize: 18,
            color: theme.text
          }}>
            {mode === 'login' ? t('login_title') : t('register_title')}
          </div>

          {error && (
            <div style={{
              background: "rgba(231, 76, 60, 0.1)",
              border: `1px solid ${theme.red}`,
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
              color: theme.red,
              fontSize: 13
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{
            display: "flex",
            flexDirection: "column",
            gap: 14
          }}>
            <div>
              <label style={{
                fontSize: 12,
                color: theme.textMuted,
                display: "block",
                marginBottom: 4
              }}>Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                style={{
                  width: "100%",
                  background: theme.sidebar,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 8,
                  padding: 10,
                  color: "white"
                }}
              />
              {!isValidEmail(email) && email && (
                <div style={{
                  fontSize: 11,
                  color: theme.red,
                  marginTop: 4
                }}>Please enter a valid email</div>
              )}
            </div>

            {mode === 'register' && (
              <div>
                <label style={{
                  fontSize: 12,
                  color: theme.textMuted,
                  display: "block",
                  marginBottom: 4
                }}>Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  style={{
                    width: "100%",
                    background: theme.sidebar,
                    border: `1px solid ${theme.cardBorder}`,
                    borderRadius: 8,
                    padding: 10,
                    color: "white"
                  }}
                />
              </div>
            )}

            <div>
              <label style={{
                fontSize: 12,
                color: theme.textMuted,
                display: "block",
                marginBottom: 4
              }}>Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
                style={{
                  width: "100%",
                  background: theme.sidebar,
                  border: `1px solid ${theme.cardBorder}`,
                  borderRadius: 8,
                  padding: 10,
                  color: "white"
                }}
              />
              {!isValidPassword(password) && password && (
                <div style={{
                  fontSize: 11,
                  color: theme.red,
                  marginTop: 4
                }}>Password must be at least 8 characters</div>
              )}
            </div>

            {mode === 'register' && (
              <div>
                <label style={{
                  fontSize: 12,
                  color: theme.textMuted,
                  display: "block",
                  marginBottom: 4
                }}>Account Type</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{
                    width: "100%",
                    background: theme.sidebar,
                    border: `1px solid ${theme.cardBorder}`,
                    borderRadius: 8,
                    padding: 10,
                    color: "white"
                  }}
                >
                  <option value="buyer">Buyer (Nairobi Depot)</option>
                  <option value="supplier">Supplier (Tanzania Farm)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isValidEmail(email) || !isValidPassword(password) || (mode === 'register' && !name.trim())}
              style={{
                width: "100%",
                background: theme.accent,
                border: "none",
                borderRadius: 10,
                padding: "12px",
                fontWeight: 600,
                color: theme.bg,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'Please wait...' : (mode === 'login' ? t('signin') : t('createAccount'))}
            </button>
          </form>

          {mode === 'login' && (
            <div style={{
              marginTop: 16,
              padding: 14,
              background: 'rgba(255,255,255,0.03)',
              borderRadius: 12,
              border: `1px solid ${theme.cardBorder}`
            }}>
              <div style={{ fontSize: 12, color: theme.textMuted, marginBottom: 10, textAlign: 'center', fontWeight: 600 }}>
                Demo Accounts / Akaunti za Majaribio
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {demoAccounts.map(demo => (
                  <button key={demo.role} type="button"
                    onClick={() => demoLogin(demo.email, demo.password, demo.name, demo.role)}
                    disabled={loading}
                    style={{
                      flex: 1,
                      background: demo.bg,
                      border: `1px solid ${demo.color}`,
                      borderRadius: 8,
                      padding: '8px 6px',
                      color: demo.color,
                      cursor: loading ? 'not-allowed' : 'pointer',
                      opacity: loading ? 0.5 : 1,
                      fontSize: 12,
                      fontWeight: 600
                    }}>
                    <div style={{ fontSize: 20, marginBottom: 2 }}>{demo.icon}</div>
                    <div>{demo.label} / {demo.sw}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{
            textAlign: "center",
            marginTop: 20,
            fontSize: 13,
            color: theme.textMuted
          }}>
            {mode === 'login' ? (
              <>
                New here? <button
                  onClick={() => { setMode('register'); setError(null); }}
                  style={{
                    background: "none",
                    border: "none",
                    color: theme.accent,
                    cursor: "pointer",
                    fontWeight: 600
                  }}
                >Create an account</button>
              </>
            ) : (
              <>
                Already have an account? <button
                  onClick={() => { setMode('login'); setError(null); }}
                  style={{
                    background: "none",
                    border: "none",
                    color: theme.accent,
                    cursor: "pointer",
                    fontWeight: 600
                  }}
                >Sign in</button>
              </>
            )}
          </div>

          <div style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: `1px solid ${theme.cardBorder}`,
            fontSize: 11,
            color: theme.textDim,
            textAlign: "center"
          }}>
            🔒 Secured by JWT authentication · All sessions encrypted
          </div>
        </div>
      </div>
    </div>
  );
};