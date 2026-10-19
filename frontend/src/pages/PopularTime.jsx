import { Clock3, Info, TrendingUp } from 'lucide-react';
import { PageHeading, SectionTitle } from '../components/Shared.jsx';

function heatLevel(value) {
  if (value < 20) return 'heat-1';
  if (value < 40) return 'heat-2';
  if (value < 60) return 'heat-3';
  if (value < 75) return 'heat-4';
  return 'heat-5';
}

export default function PopularTime({ popularTimes, isDemo }) {
  const allValues = popularTimes.days.flatMap((row) => row.values);
  const peak = Math.max(...allValues, 0);
  const peakIndex = allValues.indexOf(peak);
  const peakDay = popularTimes.days[Math.floor(peakIndex / Math.max(popularTimes.hours.length, 1))]?.day ?? '—';
  const peakHour = popularTimes.hours[peakIndex % Math.max(popularTimes.hours.length, 1)] ?? '—';
  const average = allValues.length ? Math.round(allValues.reduce((sum, value) => sum + value, 0) / allValues.length) : 0;

  return (
    <div className="page-stack">
      <PageHeading eyebrow="PLAN AHEAD" title="Popular Time" description="Explore example parking patterns by day and time to spot busier periods." />
      <div className="popular-highlight-grid">
        <article className="popular-highlight"><span className="popular-highlight-icon"><TrendingUp size={19} /></span><div><small>Peak estimated occupancy</small><strong>{peak}%</strong><span className="muted-line">{peakDay} · {peakHour}</span></div></article>
        <article className="popular-highlight"><span className="popular-highlight-icon popular-icon-warm"><Clock3 size={19} /></span><div><small>Average occupancy</small><strong>{average}%</strong><span className="muted-line">Across all sample periods</span></div></article>
      </div>
      <section className="panel heatmap-panel">
        <div className="panel-header"><SectionTitle title="Weekly occupancy heatmap" subtitle="Cell color represents estimated occupancy at each time." /></div>
        <div className="heatmap-wrap">
          <div className="heatmap-table" role="table" aria-label="Occupancy heatmap by day and hour">
            <div className="heatmap-row heatmap-header" role="row"><div className="heatmap-day-label" role="columnheader">Day</div>{popularTimes.hours.map((hour) => <div key={hour} className="heatmap-hour" role="columnheader">{hour}</div>)}</div>
            {popularTimes.days.map((row) => <div className="heatmap-row" key={row.day} role="row"><div className="heatmap-day-label" role="rowheader">{row.day}</div>{row.values.map((value, index) => <div key={`${row.day}-${popularTimes.hours[index]}`} className={`heat-cell ${heatLevel(value)}`} title={`${row.day}, ${popularTimes.hours[index]}: ${value}%`} role="cell"><span>{value}%</span></div>)}</div>)}
          </div>
        </div>
        <div className="heatmap-legend"><span>Lower occupancy</span><div className="heat-legend-swatches"><i className="heat-1" /><i className="heat-2" /><i className="heat-3" /><i className="heat-4" /><i className="heat-5" /></div><span>Higher occupancy</span></div>
      </section>
      <div className="insight-note"><Info size={18} /><div><strong>How to read this page</strong><p>{isDemo ? 'Values are sample estimates for the frontend demo, not measured campus history. Once the backend stores timestamped occupancy snapshots, this page can show actual trends.' : 'Values come from the configured backend API. Check that enough timestamped occupancy snapshots exist before interpreting this trend as representative.'}</p></div></div>
    </div>
  );
}
