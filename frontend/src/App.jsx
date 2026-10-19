import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CarFront, Check, ChevronDown, Menu, Search, X } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ParkingMap from './pages/ParkingMap.jsx';
import SlotDetails from './pages/SlotDetails.jsx';
import Statistics from './pages/Statistics.jsx';
import PopularTime from './pages/PopularTime.jsx';
import Profile from './pages/Profile.jsx';
import About from './pages/About.jsx';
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
};

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slots, setSlots] = useState(mockSlots);
  const [summary, setSummary] = useState(mockSummary);
  const [statistics, setStatistics] = useState(mockStatistics);
  const [popularTimes, setPopularTimes] = useState(mockPopularTimes);
  const [profile, setProfile] = useState(mockProfile);
  const [activity, setActivity] = useState(mockRecentActivity);
  const [loading, setLoading] = useState(false);
  const [apiWarning, setApiWarning] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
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
    if (profileResult.status === 'fulfilled') setProfile(profileResult.value); else failures += 1;
    if (activityResult.status === 'fulfilled') setActivity(activityResult.value);
    if (failures > 0) {
      setApiWarning(`${failures} API request${failures > 1 ? 's' : ''} could not be loaded. Existing sample data stays visible; check that the backend is running and its endpoints match README_ID.md.`);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(showToast.timeoutId);
    showToast.timeoutId = window.setTimeout(() => setToast(''), 3600);
  }, []);

  const navigate = (page) => {
    setActivePage(page);
    setNotificationsOpen(false);
    if (page !== 'slot-details') setSelectedSlot((current) => current);
  };

  const selectSlot = (slot) => {
    setSelectedSlot(slot);
    setActivePage('slot-details');
    setNotificationsOpen(false);
  };

  const title = pageTitles[activePage] || 'Dashboard';
  const page = useMemo(() => {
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
        return <Profile profile={profile} onNotify={showToast} />;
      case 'about':
        return <About onNavigate={navigate} />;
      case 'dashboard':
      default:
        return <Dashboard summary={summary} slots={slots} activity={activity} statistics={statistics} onNavigate={navigate} onSelectSlot={selectSlot} onRefresh={loadData} loading={loading} isDemo={usesMockData} />;
    }
  }, [activePage, slots, globalSearch, selectedSlot, summary, statistics, popularTimes, profile, activity, loading, loadData, showToast]);

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={navigate} isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu-button" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><span>ParkVision</span><span className="breadcrumb-slash">/</span><strong>{title}</strong></div>
          </div>
          <div className="topbar-actions">
            <form className="global-search" onSubmit={(event) => { event.preventDefault(); setActivePage('parking-map'); }}>
              <Search size={16} />
              <input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search parking area..." aria-label="Search parking" />
              {globalSearch && <button type="button" aria-label="Clear search" className="search-clear" onClick={() => setGlobalSearch('')}><X size={14} /></button>}
              <kbd>↵</kbd>
            </form>
            <div className="notification-wrap">
              <button className={`icon-button notification-button ${notificationsOpen ? 'icon-button-selected' : ''}`} aria-label="Notifications" onClick={() => setNotificationsOpen((value) => !value)}><Bell size={18} /><i /></button>
              {notificationsOpen && <div className="notification-popover"><div className="notification-popover-head"><strong>Notifications</strong><span>Sample</span></div>{activity.slice(0, 3).map((item) => <div className="notification-item" key={item.id}><span className={`notification-dot ${item.status === 'Available' ? 'green-dot' : 'red-dot'}`} /><div><strong>{item.slotId}</strong><p>{item.label}</p><small>{item.time}</small></div></div>)}<button className="notification-footer" onClick={() => { setNotificationsOpen(false); navigate('statistics'); }}>View activity summary <ChevronDown size={14} /></button></div>}
            </div>
            <button className="topbar-profile" onClick={() => navigate('profile')} aria-label="Open profile"><span className="avatar-small">{profile.initials || 'MS'}</span><span className="topbar-profile-name">{profile.name || 'Mira'}</span><ChevronDown size={14} /></button>
          </div>
        </header>
        <div className="page-content">
          {!usesMockData && apiWarning && <div className="api-warning"><span><CarFront size={17} /></span><div><strong>Backend connection needs attention</strong><p>{apiWarning}</p></div><button aria-label="Dismiss warning" onClick={() => setApiWarning('')}><X size={16} /></button></div>}
          {page}
        </div>
        <footer className="app-footer"><span>© 2026 ParkVision</span><span className="footer-status"><span className={`live-dot ${usesMockData ? 'demo-dot' : ''}`} /> {usesMockData ? 'Demo data mode' : 'API mode'}</span></footer>
      </main>
      {toast && <div className="toast-message"><span><Check size={16} /></span>{toast}</div>}
    </div>
  );
}
