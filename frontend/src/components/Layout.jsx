import { useAuth } from '../context/AuthContext';

export default function Layout({ title, children, badge }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--serif)', fontSize: '1.75rem', marginBottom: '0.25rem' }}>{title}</h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
            {user.fullName} · <span style={{ color: user.role === 'admin' ? 'var(--admin)' : 'var(--accent)' }}>{user.role}</span>
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {badge}
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
