import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  client: 'Client', moderator: 'Moderator', admin: 'Admin', super_admin: 'Super Admin',
};
const ROLE_COLORS = {
  client: 'bg-slate-100 text-slate-600',
  moderator: 'bg-amber-100 text-amber-700',
  admin: 'bg-brand-100 text-brand-700',
  super_admin: 'bg-purple-100 text-purple-700',
};

export default function Layout({ children }) {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const role = user?.role;
  const dashPath = role === 'moderator' ? '/moderator'
    : (role === 'admin' || role === 'super_admin') ? '/admin'
    : '/dashboard';

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`;

  const handleLogout = () => { logout(); navigate('/'); setMenuOpen(false); };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Sticky Header ── */}
      <header className="border-b bg-white/90 backdrop-blur-md sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-extrabold text-xl">
            <span className="text-2xl">⚡</span>
            <span className="bg-clip-text text-transparent bg-hero-gradient">AdFlow Pro</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/explore"  className={navLinkClass}>Explore</NavLink>
            <NavLink to="/packages" className={navLinkClass}>Packages</NavLink>

            {isAuthenticated && (
              <NavLink to={dashPath} className={navLinkClass}>
                {role === 'moderator' ? '🔍 Moderation' : role === 'admin' || role === 'super_admin' ? '⚙️ Admin' : '📋 Dashboard'}
              </NavLink>
            )}

            {/* Moderator gets direct queue link */}
            {role === 'moderator' && (
              <NavLink to="/moderator" className={navLinkClass}>Queue</NavLink>
            )}

            {/* Admin extras */}
            {(role === 'admin' || role === 'super_admin') && (
              <>
                <NavLink to="/admin/analytics" className={navLinkClass}>📊 Analytics</NavLink>
                <NavLink to="/admin/health"    className={navLinkClass}>🩺 Health</NavLink>
              </>
            )}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {/* Role badge */}
                <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${ROLE_COLORS[role] || 'bg-slate-100 text-slate-600'}`}>
                  {ROLE_LABELS[role] || role}
                </span>
                {/* User email */}
                <span className="hidden lg:block text-xs text-slate-400 max-w-[160px] truncate">{user?.email}</span>
                <button onClick={handleLogout} className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-slate-600">
                  Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link to="/register" className="text-sm px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors font-medium">Register</Link>
                <Link to="/login"    className="text-sm px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium transition-colors shadow-sm">Login</Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600">
              {menuOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden border-t bg-white px-4 py-3 space-y-1 animate-fade-in">
            {[
              { to: '/explore',   label: 'Explore' },
              { to: '/packages',  label: 'Packages' },
              ...(isAuthenticated ? [{ to: dashPath, label: 'Dashboard' }] : []),
              ...(role==='admin'||role==='super_admin' ? [{ to:'/admin/analytics',label:'Analytics'},{to:'/admin/health',label:'System Health'}] : []),
              ...(role==='moderator' ? [{to:'/moderator',label:'Moderation Queue'}] : []),
            ].map(link => (
              <NavLink key={link.to} to={link.to} onClick={() => setMenuOpen(false)}
                className={({ isActive }) => `block px-3 py-2 rounded-lg text-sm font-medium ${isActive?'bg-brand-600 text-white':'text-slate-600 hover:bg-slate-100'}`}>
                {link.label}
              </NavLink>
            ))}
            {isAuthenticated && (
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50">
                Logout ({user?.name})
              </button>
            )}
          </div>
        )}
      </header>

      {/* ── Main ── */}
      <main className="flex-1">{children}</main>

      {/* ── Footer ── */}
      <footer className="border-t py-10 mt-auto bg-slate-900 text-slate-400">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 font-extrabold text-xl text-white mb-2">
                <span>⚡</span> AdFlow Pro
              </div>
              <p className="text-sm text-slate-500 max-w-xs">Production-grade sponsored listing marketplace with moderation, payments &amp; scheduling.</p>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <div className="space-y-1">
                <p className="font-semibold text-slate-300 uppercase text-xs tracking-wide mb-2">Platform</p>
                <Link to="/explore"  className="block hover:text-white transition-colors">Explore Ads</Link>
                <Link to="/packages" className="block hover:text-white transition-colors">Packages</Link>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-300 uppercase text-xs tracking-wide mb-2">Legal</p>
                <Link to="/faq"     className="block hover:text-white transition-colors">FAQ</Link>
                <Link to="/terms"   className="block hover:text-white transition-colors">Terms</Link>
                <Link to="/privacy" className="block hover:text-white transition-colors">Privacy</Link>
                <Link to="/contact" className="block hover:text-white transition-colors">Contact</Link>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-6 text-xs text-center text-slate-600">
            © {new Date().getFullYear()} AdFlow Pro — Advanced MERN Final-Term Project
          </div>
        </div>
      </footer>
    </div>
  );
}
