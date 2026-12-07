import { ArrowRight, CarFront, Clock3 } from 'lucide-react';

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function StatusPill({ status }) {
  const available = String(status).toLowerCase() === 'available';
  return <span className={`status-pill ${available ? 'status-available' : 'status-occupied'}`}><span />{status}</span>;
}

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'green', corner }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className="stat-topline">
        <div className="stat-icon"><Icon size={20} strokeWidth={1.9} /></div>
        {corner && <span className="stat-corner">{corner}</span>}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{title}</div>
      {subtitle && <div className="stat-subtitle">{subtitle}</div>}
    </article>
  );
}

export function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="panel-header section-title-row">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </div>
  );
}

export function ParkingSlotButton({ slot, selected, compact = false, onClick }) {
  const available = slot.status === 'Available';
  return (
    <button
      type="button"
      title={`${slot.slotId} · ${slot.status}`}
      className={`parking-slot ${available ? 'slot-available' : 'slot-occupied'} ${selected ? 'slot-selected' : ''} ${compact ? 'slot-compact' : ''}`}
      onClick={() => onClick?.(slot)}
    >
      <CarFront size={compact ? 18 : 21} strokeWidth={1.85} />
      <span>{slot.slotId}</span>
    </button>
  );
}

export function Legend() {
  return (
    <div className="map-legend">
      <span><i className="legend-dot legend-green" /> Available</span>
      <span><i className="legend-dot legend-red" /> Occupied</span>
    </div>
  );
}

export function RecentActivity({ items }) {
  return (
    <div className="activity-list">
      {items.slice(0, 4).map((item) => {
        const available = item.status === 'Available';
        return (
          <div className="activity-row" key={item.id}>
            <span className={`activity-icon ${available ? 'activity-green' : 'activity-red'}`}><CarFront size={17} /></span>
            <div className="activity-copy"><span>{item.label}</span><small><Clock3 size={12} /> {item.time}</small></div>
            <ArrowRight size={15} className="activity-arrow" />
          </div>
        );
      })}
    </div>
  );
}
