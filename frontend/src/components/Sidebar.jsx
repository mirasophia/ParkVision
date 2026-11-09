import {
  Activity,
  CarFront,
  BarChart3,
  Clock3,
  CircleHelp,
  LayoutDashboard,
  Map,
  UserRound,
  X,
  ShieldCheck,
  Users,
} from 'lucide-react';

const studentNavItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'parking-map', label: 'Parking Map', icon: Map },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'popular-time', label: 'Popular Time', icon: Clock3 },
];

const adminNavItems = [
  ...studentNavItems,
  { id: 'admin-console', label: 'Admin Console', icon: Users, adminOnly: true },
];

export default function Sidebar({ activePage, user, onNavigate, isOpen, onClose }) {
  const navItems = user?.role === 'Admin' ? adminNavItems : studentNavItems;
  const accountItems = [
    { id: 'about', label: 'About ParkVision', icon: CircleHelp },
    { id: 'profile', label: 'Profile', icon: UserRound },
  ];

  const renderItem = (item) => {
    const Icon = item.icon;
    return (
      <button
        className={`nav-item ${activePage === item.id ? 'active' : ''} ${item.adminOnly ? 'nav-item-admin' : ''}`}
        key={item.id}
        type="button"
        onClick={() => {
          onNavigate(item.id);
          onClose?.();
        }}
      >
        <Icon size={18} strokeWidth={1.9} />
        <span>{item.label}</span>
        {item.adminOnly && <small className="nav-admin-tag">ADMIN</small>}
      </button>
    );
  };

  const isAdmin = user?.role === 'Admin';

  return (
    <>
      {isOpen && <button aria-label="Close navigation" className="sidebar-scrim" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-wrap">
          <div className="brand-icon"><CarFront size={24} strokeWidth={2.2} /></div>
          <div className="brand-copy">
            <span className="brand-name">ParkVision</span>
            <span className="brand-tagline">Smarter Parking</span>
          </div>
          <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu"><X size={19} /></button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map(renderItem)}
        </nav>

        {isAdmin && (
          <div className="sidebar-admin-note"><ShieldCheck size={13} /><span>Administrator tools are shown in preview mode.</span></div>
        )}

        <div className="sidebar-divider" />
        <div className="sidebar-label">YOUR ACCOUNT</div>
        <nav className="nav-list" aria-label="Account navigation">
          {accountItems.map(renderItem)}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-role-card">
            <span className="sidebar-role-icon"><ShieldCheck size={16} /></span>
            <span><strong>{user?.role || 'User'}</strong><small>{user?.email || 'Authenticated session'}</small></span>
            <i className={`role-status-dot ${isAdmin ? 'role-status-admin' : ''}`} />
          </div>
          <div className="sidebar-illustration" aria-hidden="true">
            <div className="illustration-sun" />
            <div className="illustration-road"><span /><span /><span /></div>
            <CarFront className="illustration-car" size={34} />
          </div>
          <p className="sidebar-motto">Park smarter,<br />go further.</p>
          <span className="sidebar-version">PARKVISION • {user?.role?.toUpperCase() || 'DEMO'}</span>
        </div>
      </aside>
    </>
  );
}
