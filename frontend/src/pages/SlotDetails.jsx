import { ArrowLeft, CarFront, Clock3, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { PageHeading, ParkingSlotButton, StatusPill } from '../components/Shared.jsx';

export default function SlotDetails({ slot, slots, onBack, onSelectSlot }) {
  if (!slot) {
    return <div className="page-stack"><PageHeading title="Slot Details" description="Select a slot from Parking Map to view its details." /><button className="button button-primary" onClick={onBack}>Go to Parking Map</button></div>;
  }
  const slotPrefix = String(slot.slotId).match(/^([A-Za-z]+)/)?.[1] ?? '';
  const slotNumber = Number(String(slot.slotId).replace(/\D/g, '')) || 1;
  const sectionSlots = slots
    .filter((item) => String(item.slotId).startsWith(slotPrefix))
    .sort((a, b) => String(a.slotId).localeCompare(String(b.slotId), undefined, { numeric: true }));
  const neighbors = [slotNumber - 1, slotNumber + 1, slotNumber - 2, slotNumber + 2]
    .filter((number) => number > 0)
    .map((number) => sectionSlots.find((item) => item.slotId === `${slotPrefix}${String(number).padStart(2, '0')}`))
    .filter(Boolean);

  return (
    <div className="page-stack">
      <button className="back-link" onClick={onBack}><ArrowLeft size={16} /> Back to Parking Map</button>
      <PageHeading eyebrow="PARKING SPACE" title="Slot Details" description="View the current status and information about this parking space." />
      <section className="slot-detail-grid">
        <article className="panel slot-detail-main">
          <div className={`slot-status-banner ${slot.status === 'Available' ? 'banner-available' : 'banner-occupied'}`}>
            <div className="slot-status-icon"><CarFront size={32} /></div>
            <div className="slot-status-text"><span>Parking slot</span><h2>{slot.slotId}</h2><StatusPill status={slot.status} /></div>
          </div>
          <div className="detail-information">
            <div className="detail-info-row"><span><MapPin size={16} /> Parking area</span><strong>{slot.area}</strong></div>
            <div className="detail-info-row"><span><Navigation size={16} /> Location</span><strong>Outdoor ground level</strong></div>
            <div className="detail-info-row"><span><Clock3 size={16} /> Last updated</span><strong>{slot.lastUpdated || '—'}</strong></div>
            <div className="detail-info-row"><span><ShieldCheck size={16} /> Detection source</span><strong>Computer vision</strong></div>
          </div>
          <div className="slot-detail-note"><ShieldCheck size={17} /><p>Status is based on the latest available detection result. Confirm the space visually when arriving.</p></div>
        </article>
        <article className="panel nearby-panel">
          <div className="panel-header"><div><div className="panel-title-with-icon"><MapPin size={17} /><h2>Nearby slots</h2></div><p className="panel-subtitle">Other spaces in {slot.area}</p></div></div>
          {neighbors.length ? <div className="nearby-slot-list">{neighbors.map((nearby) => <button key={nearby.slotId} className="nearby-slot-row" onClick={() => onSelectSlot(nearby)}><span className={`nearby-car-icon ${nearby.status === 'Available' ? 'activity-green' : 'activity-red'}`}><CarFront size={17} /></span><span className="nearby-slot-copy"><strong>{nearby.slotId}</strong><small>{nearby.area}</small></span><StatusPill status={nearby.status} /></button>)}</div> : <p className="empty-inline">No neighboring slots available.</p>}
          <button className="button button-secondary full-width" onClick={onBack}>View full parking map</button>
        </article>
      </section>
    </div>
  );
}
