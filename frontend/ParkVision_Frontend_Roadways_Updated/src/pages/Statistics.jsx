import { Activity, ArrowDownRight, ArrowUpRight, CalendarDays, ChartColumnIncreasing, Download } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import { PageHeading, SectionTitle, StatCard } from '../components/Shared.jsx';

export default function Statistics({ summary, statistics, isDemo }) {
  const exportCsv = () => {
    const lines = ['Time,Occupancy Rate', ...statistics.occupancyTrend.map((row) => `${row.label},${row.occupancyRate}`)];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'parkvision-occupancy-trend.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-stack">
      <PageHeading eyebrow="PARKING INSIGHTS" title="Statistics" description="Understand parking occupancy over time and compare each area." action={<button className="button button-secondary" onClick={exportCsv}><Download size={15} /> Export trend</button>} />
      <div className="stat-grid stat-grid-three">
        <StatCard title="Current occupancy" value={`${summary.occupancyRate}%`} subtitle="Of all tracked spaces" icon={Activity} tone="green" />
        <StatCard title="Available spaces" value={summary.available} subtitle="Ready for incoming vehicles" icon={ArrowDownRight} tone="neutral" />
        <StatCard title="Occupied spaces" value={summary.occupied} subtitle="Currently in use" icon={ArrowUpRight} tone="red" />
      </div>
      <section className="panel chart-panel">
        <SectionTitle title="Occupancy over time" subtitle="Hourly occupancy rate · sample data" action={<span className="chart-period"><CalendarDays size={14} /> Today</span>} />
        <div className="large-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={statistics.occupancyTrend} margin={{ top: 16, right: 14, left: -12, bottom: 0 }}><defs><linearGradient id="occupancyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#398653" stopOpacity={0.18} /><stop offset="100%" stopColor="#398653" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="4 5" vertical={false} stroke="#e9eee7" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#778177', fontSize: 11 }} dy={10} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: '#778177', fontSize: 11 }} tickFormatter={(value) => `${value}%`} /><Tooltip formatter={(value) => [`${value}%`, 'Occupancy']} contentStyle={{ borderRadius: 10, borderColor: '#e4e9e1', fontSize: 12 }} /><Area type="monotone" dataKey="occupancyRate" stroke="#398653" strokeWidth={3} fill="url(#occupancyFill)" activeDot={{ r: 5, strokeWidth: 0 }} /></AreaChart></ResponsiveContainer></div>
      </section>
      <section className="panel chart-panel">
        <SectionTitle title="Area comparison" subtitle="Percentage of spaces currently occupied by area" />
        <div className="area-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={statistics.areaUtilization} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}><CartesianGrid strokeDasharray="4 5" vertical={false} stroke="#e9eee7" /><XAxis dataKey="area" tickLine={false} axisLine={false} tick={{ fill: '#778177', fontSize: 12 }} dy={9} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: '#778177', fontSize: 11 }} tickFormatter={(value) => `${value}%`} /><Tooltip formatter={(value) => [`${value}%`, 'Occupancy']} contentStyle={{ borderRadius: 10, borderColor: '#e4e9e1', fontSize: 12 }} /><Bar dataKey="occupancyRate" fill="#398653" radius={[7, 7, 0, 0]} maxBarSize={54} /></BarChart></ResponsiveContainer></div>
        <div className="area-summary-grid">{statistics.areaUtilization.map((area) => <div className="area-summary-item" key={area.area}><span className="area-summary-dot" /><div><strong>{area.area}</strong><small>{area.available} available · {area.occupied} occupied</small></div><b>{area.occupancyRate}%</b></div>)}</div>
      </section>
      <div className="small-footnote">{isDemo ? 'Statistics are based on sample data in demo mode. Actual history requires occupancy records from the backend database.' : 'Statistics reflect the records returned by the backend. Verify history coverage before using these trends as measured results.'}</div>
    </div>
  );
}
