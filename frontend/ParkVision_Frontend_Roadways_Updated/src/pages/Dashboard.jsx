import { ArrowRight, ArrowUpRight, CarFront, CheckCircle2, Clock3, MapPin, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts';
import { Legend, ParkingSlotButton, RecentActivity, SectionTitle, StatCard } from '../components/Shared.jsx';

function formatDate() {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date());
}

export default function Dashboard({ summary, slots, activity, statistics, onNavigate, onSelectSlot, onRefresh, loading, isDemo }) {
  const previewSlots = slots.filter((slot) => slot.area === 'Left Section').slice(0, 16);
  const lastTrend = statistics.occupancyTrend?.slice(-6) ?? [];

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="eyebrow welcome-eyebrow"><span className="live-dot" /> CAMPUS PARKING OVERVIEW</div>
          <h1>Good morning, Mira!</h1>
          <p>Find your parking space and get on with your day.</p>
        </div>
        <div className="welcome-meta">
          <div className="date-chip"><Clock3 size={15} /> {formatDate()}</div>
          <button className="button button-secondary button-small" onClick={onRefresh} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh data</button>
        </div>
      </section>

      {isDemo && <div className="demo-notice"><span className="notice-mark"><CheckCircle2 size={16} /></span><span>Demo preview</span><span className="notice-separator">·</span><span>Showing sample parking data until the backend is connected.</span></div>}

      <section className="stat-grid" aria-label="Parking summary">
        <StatCard title="Total Slots" value={summary.totalSlots} subtitle="Across all parking areas" icon={CarFront} tone="neutral" corner={<ArrowUpRight size={15} />} />
        <StatCard title="Available" value={summary.available} subtitle="Spaces ready to use" icon={CarFront} tone="green" corner={<span className="tiny-status-dot green-dot" />} />
        <StatCard title="Occupied" value={summary.occupied} subtitle="Currently in use" icon={CarFront} tone="red" corner={<span className="tiny-status-dot red-dot" />} />
        <article className="stat-card stat-rate">
          <div className="stat-topline"><div className="stat-icon"><span className="rate-ring-mini">%</span></div><span className="stat-corner trend-up"><ArrowUpRight size={15} /> Live snapshot</span></div>
          <div className="stat-value">{summary.occupancyRate}%</div>
          <div className="stat-label">Occupancy Rate</div>
          <div className="rate-meter"><span style={{ width: `${summary.occupancyRate}%` }} /></div>
        </article>
      </section>

      <section className="dashboard-main-grid">
        <article className="panel parking-preview-panel">
          <div className="panel-header">
            <div><div className="panel-title-with-icon"><MapPin size={17} /><h2>Parking Map</h2></div><p className="panel-subtitle">A quick look at the left block</p></div>
            <button className="text-link" onClick={() => onNavigate('parking-map')}>View full map <ArrowRight size={15} /></button>
          </div>
          <div className="map-preview-toolbar"><span className="area-label"><span className="area-marker" /> Left Section · Outdoor</span><Legend /></div>
          <div className="mini-map-layout">
            <div className="tree-strip"><span /><span /><span /><span /></div>
            <div className="mini-map-content">
              <div className="slot-grid slot-grid-preview">
                {previewSlots.map((slot) => <ParkingSlotButton key={slot.slotId} slot={slot} compact onClick={onSelectSlot} />)}
              </div>
              <div className="mini-road"><span /> <b>DRIVE AISLE</b> <span /></div>
              <div className="map-bottom-note"><span>← Entry lane</span><span>Main entrance →</span></div>
            </div>
            <div className="tree-strip"><span /><span /><span /><span /></div>
          </div>
          <div className="panel-footer"><span><span className="live-dot" /> Updated from latest available snapshot</span><button onClick={() => onNavigate('parking-map')}>Explore all spaces <ArrowRight size={14} /></button></div>
        </article>

        <article className="panel activity-panel">
          <div className="panel-header"><div><div className="panel-title-with-icon"><Clock3 size={17} /><h2>Recent Activity</h2></div><p className="panel-subtitle">Latest status changes</p></div><button className="more-button" aria-label="More activity">···</button></div>
          <RecentActivity items={activity} />
          <div className="activity-panel-footer"><span>Sample activity log</span><button className="text-link" onClick={() => onNavigate('statistics')}>View statistics <ArrowRight size={14} /></button></div>
        </article>
      </section>

      <section className="panel trend-panel">
        <div className="panel-header"><div><div className="panel-title-with-icon"><ArrowUpRight size={17} /><h2>Occupancy at a glance</h2></div><p className="panel-subtitle">Example trend throughout the day</p></div><button className="text-link" onClick={() => onNavigate('statistics')}>View report <ArrowRight size={15} /></button></div>
        <div className="trend-chart-wrap">
          <div className="trend-callout"><span>Current occupancy</span><strong>{summary.occupancyRate}%</strong><small><span className="tiny-status-dot green-dot" /> Sample data</small></div>
          <div className="trend-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={lastTrend} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}><defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#398653" stopOpacity={0.18} /><stop offset="100%" stopColor="#398653" stopOpacity={0.01} /></linearGradient></defs><Tooltip formatter={(value) => [`${value}%`, 'Occupancy']} contentStyle={{ borderRadius: 10, borderColor: '#e5eae3', fontSize: 12 }} /><Area type="monotone" dataKey="occupancyRate" stroke="#398653" strokeWidth={2.5} fill="url(#trendFill)" /></AreaChart></ResponsiveContainer></div>
        </div>
      </section>
      <div className="small-footnote">ParkVision Smart Parking · {isDemo ? 'Occupancy values shown here are mock data for frontend development.' : 'Occupancy values are provided by the backend API.'}</div>
    </div>
  );
}
