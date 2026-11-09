import { useCallback, useEffect, useState } from 'react';
import { Bell, CarFront, Check, ChevronDown, Menu, Search, ShieldCheck, X } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ParkingMap from './pages/ParkingMap.jsx';
import SlotDetails from './pages/SlotDetails.jsx';
import Statistics from './pages/Statistics.jsx';
import PopularTime from './pages/PopularTime.jsx';
import Profile from './pages/Profile.jsx';
import About from './pages/About.jsx';
import AdminConsole from './pages/AdminConsole.jsx';
import {
  getParkingSlots,
  getParkingSummary,
  getPopularTimes,
  getRecentActivity,
  getStatistics,
  getUserProfile,
  usesMockData,
} from './services/api.js';
import {
  getAuthSession,
  loginUser,
  logoutUser,
  registerStudent,
  usesMockAuth,
} from './services/auth.js';
import {
  mockPopularTimes,
  mockProfile,
  mockRecentActivity,
  mockSlots,
  mockStatistics,
  mockSummary,
} from './data/mockData.js';

const pageTitles = {
  dashboard: 'Dashboard',
  'parking-map': 'Parking Map',
  'slot-details': 'Slot Details',
  statistics: 'Statistics',
  'popular-time': 'Popular Time',
  profile: 'Profile',
  about: 'About ParkVision',
  'admin-console': 'Admin Console',
};

const allowedAppPages = new Set(Object.keys(pageTitles));

function profileFromSession(session) {
  const user = session?.user;
  if (!user) return mockProfile;
  return {
    ...mockProfile,
    ...user,
    name: user.name || user.fullName?.split(/\s+/)[0] || 'ParkVision User',
    fullName: user.fullName || user.name || 'ParkVision User',
    email: user.email || '',
    role: user.role,
    initials: user.initials || 'PV',
    memberSince: user.memberSince || '—',
  };
}

export default function App() {
  const [session, setSession] = useState(() => getAuthSession());
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slots, setSlots] = useState(mockSlots);
  const [summary, setSummary] = useState(mockSummary);
  const [statistics, setStatistics] = useState(mockStatistics);
  const [popularTimes, setPopularTimes] = useState(mockPopularTimes);
  const [profile, setProfile] = useState(() => profileFromSession(getAuthSession()));
  const [activity, setActivity] = useState(mockRecentActivity);
  const [loading, setLoading] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [apiWarning, setApiWarning] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setApiWarning('');
    const results = await Promise.allSettled([
      getParkingSummary(),
      getParkingSlots(),
      getStatistics(),
      getPopularTimes(),
      getUserProfile(),
      getRecentActivity(),
    ]);
    const [summaryResult, slotsResult, statisticsResult, popularResult, profileResult, activityResult] = results;
    let failures = 0;
    if (summaryResult.status === 'fulfilled') setSummary(summaryResult.value); else failures += 1;
    if (slotsResult.status === 'fulfilled') setSlots(slotsResult.value); else failures += 1;
    if (statisticsResult.status === 'fulfilled') setStatistics(statisticsResult.value); else failures += 1;
    if (popularResult.status === 'fulfilled') setPopularTimes(popularResult.value); else failures += 1;
    if (profileResult.status === 'fulfilled' && !usesMockData) {
      setProfile({ ...profileResult.value, role: session.user.role });
    }
    if (activityResult.status === 'fulfilled') setActivity(activityResult.value);
    if (failures > 0) {
      setApiWarning(`${failures} API request${failures > 1 ? 's' : ''} could not be loaded. Existing sample data stays visible; check that the backend is running and its endpoints match README_ID.md.`);
    }
    setLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) {
      setProfile(profileFromSession(session));
      loadData();
    }
  }, [session, loadData]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => setToast(''), 3600);
  }, []);

  const handleLogin = async (credentials) => {
    setAuthBusy(true);
    try {
      const nextSession = await loginUser(credentials);
      setSession(nextSession);
      setProfile(profileFromSession(nextSession));
      setActivePage('dashboard');
      setSelectedSlot(null);
      setApiWarning('');
      showToast(`Welcome to ParkVision, ${nextSession.user.name}.`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (details) => {
    setAuthBusy(true);
    try {
      return await registerStudent(details);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    setSession(null);
    setActivePage('dashboard');
    setSelectedSlot(null);
    setNotificationsOpen(false);
    setGlobalSearch('');
    setProfile(mockProfile);
    showToast('You have signed out of ParkVision.');
  };

  const navigate = (page) => {
    // MVP app pages are available only after a valid Student/Admin session.
    if (!session || !allowedAppPages.has(page)) return;
    if (!['Student', 'Admin'].includes(session.user.role)) {
      showToast('Your account does not have permission to open this page.');
      return;
    }
    if (page === 'admin-console' && session.user.role !== 'Admin') {
      showToast('Admin Console is available to Admin accounts only.');
      return;
    }
    setActivePage(page);
    setNotificationsOpen(false);
    if (page !== 'slot-details') setSelectedSlot((current) => current);
  };

  const selectSlot = (slot) => {
    if (!session || !['Student', 'Admin'].includes(session.user.role)) return;
    setSelectedSlot(slot);
    setActivePage('slot-details');
    setNotificationsOpen(false);
  };

  if (!session) {
    return (
      <AuthPage
        onLogin={handleLogin}
        onRegister={handleRegister}
        isBusy={authBusy}
        authMode={usesMockAuth()}
      />
    );
  }

  const title = pageTitles[activePage] || 'Dashboard';
  const page = (() => {
    switch (activePage) {
      case 'parking-map':
        return <ParkingMap slots={slots} onSelectSlot={selectSlot} globalSearch={globalSearch} isDemo={usesMockData} />;
      case 'slot-details':
        return <SlotDetails slot={selectedSlot} slots={slots} onBack={() => setActivePage('parking-map')} onSelectSlot={selectSlot} />;
      case 'statistics':
        return <Statistics summary={summary} statistics={statistics} isDemo={usesMockData} />;
      case 'popular-time':
        return <PopularTime popularTimes={popularTimes} isDemo={usesMockData} />;
      case 'profile':
        return <Profile profile={profile} onNotify={showToast} onLogout={handleLogout} />;
      case 'about':
        return <About onNavigate={navigate} />;
      case 'admin-console':
        return session.user.role === 'Admin'
          ? <AdminConsole slots={slots} summary={summary} activity={activity} onNavigate={navigate} onNotify={showToast} />
          : <Dashboard summary={summary} slots={slots} activity={activity} statistics={statistics} user={session.user} onNavigate={navigate} onSelectSlot={selectSlot} onRefresh={loadData} loading={loading} isDemo={usesMockData} />;
      case 'dashboard':
      default:
        return <Dashboard summary={summary} slots={slots} activity={activity} statistics={statistics} user={session.user} onNavigate={navigate} onSelectSlot={selectSlot} onRefresh={loadData} loading={loading} isDemo={usesMockData} />;
    }
  })();

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} user={session.user} onNavigate={navigate} isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu-button" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><span>ParkVision</span><span className="breadcrumb-slash">/</span><strong>{title}</strong></div>
          </div>
          <div className="topbar-actions">
            <form className="global-search" onSubmit={(event) => { event.preventDefault(); navigate('parking-map'); }}>
              <Search size={16} />
              <input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search parking area..." aria-label="Search parking" />
              {globalSearch && <button type="button" aria-label="Clear search" className="search-clear" onClick={() => setGlobalSearch('')}><X size={14} /></button>}
              <kbd>↵</kbd>
            </form>
            <div className="notification-wrap">
              <button className={`icon-button notification-button ${notificationsOpen ? 'icon-button-selected' : ''}`} aria-label="Notifications" onClick={() => setNotificationsOpen((value) => !value)}><Bell size={18} /><i /></button>
              {notificationsOpen && <div className="notification-popover"><div className="notification-popover-head"><strong>Notifications</strong><span>Sample</span></div>{activity.slice(0, 3).map((item) => <div className="notification-item" key={item.id}><span className={`notification-dot ${item.status === 'Available' ? 'green-dot' : 'red-dot'}`} /><div><strong>{item.slotId}</strong><p>{item.label}</p><small>{item.time}</small></div></div>)}<button className="notification-footer" onClick={() => { setNotificationsOpen(false); navigate('statistics'); }}>View activity summary <ChevronDown size={14} /></button></div>}
            </div>
            <button className="topbar-profile" onClick={() => navigate('profile')} aria-label="Open profile"><span className="avatar-small">{profile.initials || 'PV'}</span><span className="topbar-profile-name">{profile.name || 'ParkVision User'}</span><span className={`role-chip role-chip-${session.user.role.toLowerCase()}`}>{session.user.role}</span><ChevronDown size={14} /></button>
          </div>
        </header>
        <div className="page-content">
          {!usesMockData && apiWarning && <div className="api-warning"><span><CarFront size={17} /></span><div><strong>Backend connection needs attention</strong><p>{apiWarning}</p></div><button aria-label="Dismiss warning" onClick={() => setApiWarning('')}><X size={16} /></button></div>}
          {usesMockData && <div className="auth-session-notice"><ShieldCheck size={15} /><span>Signed in as <strong>{session.user.role}</strong></span><span className="notice-separator">·</span><span>Mock authentication and sample parking data</span></div>}
          {page}
        </div>
        <footer className="app-footer"><span>© 2026 ParkVision</span><span className="footer-status"><span className={`live-dot ${usesMockData ? 'demo-dot' : ''}`} /> {usesMockData ? 'Demo data mode' : 'API mode'} · {session.user.role} session</span></footer>
      </main>
      {toast && <div className="toast-message"><span><Check size={16} /></span>{toast}</div>}
    </div>
  );
}
