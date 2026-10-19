import { CarFront, Filter, MapPin, Search } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { Legend, PageHeading, StatusPill } from '../components/Shared.jsx';

const SECTIONS = [
  { key: 'L', name: 'Left Section', subtitle: 'Block L', count: 24 },
  { key: 'M', name: 'Middle Section', subtitle: 'Block M', count: 22 },
  { key: 'R', name: 'Right Section', subtitle: 'Block R', count: 23 },
];

function sectionKeyFor(slot) {
  const idPrefix = String(slot.slotId ?? '').trim().toUpperCase().match(/^([LMR])/);
  if (idPrefix) return idPrefix[1];
  const area = String(slot.area ?? '').toLowerCase();
  if (area.includes('left')) return 'L';
  if (area.includes('middle') || area.includes('center')) return 'M';
  if (area.includes('right')) return 'R';
  return 'L';
}

function sortSlots(a, b) {
  return String(a.slotId).localeCompare(String(b.slotId), undefined, { numeric: true });
}

function VideoParkingBay({ slot, onSelectSlot }) {
  const isAvailable = slot.status === 'Available';
  return (
    <button
      type="button"
      className={`video-parking-bay ${isAvailable ? 'video-bay-available' : 'video-bay-occupied'}`}
      title={`${slot.slotId} · ${slot.status}`}
      aria-label={`${slot.slotId}, ${slot.status}`}
      onClick={() => onSelectSlot?.(slot)}
    >
      <span className="video-bay-id">{slot.slotId}</span>
      {!isAvailable && <CarFront className="video-bay-car" size={18} strokeWidth={1.8} aria-hidden="true" />}
      <span className="video-bay-status" />
    </button>
  );
}

function EmptyBay() {
  return <span className="video-parking-bay video-bay-placeholder" aria-hidden="true" />;
}

function SectionPanel({ section, slots, visibleSlots, onSelectSlot }) {
  const byId = new Map(slots.map((slot) => [slot.slotId, slot]));
  const available = slots.filter((slot) => slot.status === 'Available').length;
  const occupied = slots.length - available;
  const visibleById = new Map(visibleSlots.map((slot) => [slot.slotId, slot]));
  const getVisible = (id) => byId.has(id) && visibleById.has(id) ? byId.get(id) : null;

  let layout;
  if (section.key === 'L') {
    layout = <div className="video-slot-grid video-slot-grid-left">
      {Array.from({ length: 24 }, (_, index) => `L${String(index + 1).padStart(2, '0')}`).map((id) => {
        const slot = getVisible(id);
        return slot ? <VideoParkingBay key={id} slot={slot} onSelectSlot={onSelectSlot} /> : <EmptyBay key={id} />;
      })}
    </div>;
  } else if (section.key === 'M') {
    layout = <>
      <div className="video-slot-grid video-slot-grid-middle-top">
        {Array.from({ length: 16 }, (_, index) => `M${String(index + 1).padStart(2, '0')}`).map((id) => {
          const slot = getVisible(id);
          return slot ? <VideoParkingBay key={id} slot={slot} onSelectSlot={onSelectSlot} /> : <EmptyBay key={id} />;
        })}
      </div>
      <div className="video-middle-lower-grid">
        <div className="video-slot-grid">
          {Array.from({ length: 6 }, (_, index) => `M${String(index + 17).padStart(2, '0')}`).map((id) => {
            const slot = getVisible(id);
            return slot ? <VideoParkingBay key={id} slot={slot} onSelectSlot={onSelectSlot} /> : <EmptyBay key={id} />;
          })}
        </div>
      </div>
    </>;
  } else {
    // The video labels R01-R12 down the left column. R13-R23 begin on row 2 of the right column.
    const rightLayoutIds = ['R01', null, ...Array.from({ length: 11 }, (_, index) => [`R${String(index + 2).padStart(2, '0')}`, `R${String(index + 13).padStart(2, '0')}`]).flat()];
    layout = <div className="video-slot-grid video-slot-grid-right">
      {rightLayoutIds.map((id, index) => {
        if (!id) return <EmptyBay key={`empty-${index}`} />;
        const slot = getVisible(id);
        return slot ? <VideoParkingBay key={id} slot={slot} onSelectSlot={onSelectSlot} /> : <EmptyBay key={id} />;
      })}
    </div>;
  }

  return (
    <section className={`video-parking-section video-section-${section.key.toLowerCase()}`}>
      <header className="video-section-header">
        <div className="video-section-heading">
          <span className="video-section-letter">{section.key}</span>
          <div><h3>{section.name}</h3><p>{section.subtitle}</p></div>
        </div>
        <span className="video-section-count">{slots.length} slots</span>
      </header>
      <div className="video-section-stats">
        <span><i className="video-status-indicator available-indicator" />{available} available</span>
        <span><i className="video-status-indicator occupied-indicator" />{occupied} occupied</span>
      </div>
      <div className="video-section-surface">{layout}</div>
    </section>
  );
}

export default function ParkingMap({ slots, onSelectSlot, globalSearch = '', isDemo }) {
  const [sectionFilter, setSectionFilter] = useState('All sections');
  const [status, setStatus] = useState('All spaces');
  const [localSearch, setLocalSearch] = useState('');
  const searchTerm = (localSearch || globalSearch).trim().toLowerCase();

  const preparedSlots = useMemo(() => slots.map((slot) => ({ ...slot, sectionKey: sectionKeyFor(slot) })), [slots]);
  const filteredSlots = preparedSlots.filter((slot) => {
    const statusMatches = status === 'All spaces' || slot.status === status;
    const queryMatches = !searchTerm || String(slot.slotId).toLowerCase().includes(searchTerm) || String(slot.area).toLowerCase().includes(searchTerm) || sectionKeyFor(slot).toLowerCase() === searchTerm;
    const sectionMatches = sectionFilter === 'All sections' || sectionKeyFor(slot) === sectionFilter;
    return statusMatches && queryMatches && sectionMatches;
  });
  const allAvailable = preparedSlots.filter((slot) => slot.status === 'Available').length;
  const allOccupied = preparedSlots.length - allAvailable;
  const occupancyRate = preparedSlots.length ? Math.round((allOccupied / preparedSlots.length) * 1000) / 10 : 0;
  const shownSectionCount = SECTIONS.filter((section) => sectionFilter === 'All sections' || section.key === sectionFilter).length;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="VIDEO-BASED OCCUPANCY"
        title="Parking Map"
        description="The same three parking blocks marked in the computer-vision output. Select a slot to view its details."
        action={<div className="area-select-wrap"><MapPin size={16} /><select value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)} aria-label="Filter parking section"><option value="All sections">All sections</option>{SECTIONS.map((section) => <option key={section.key} value={section.key}>{section.name}</option>)}</select></div>}
      />

      <section className="video-map-summary-card">
        <div className="video-summary-title"><span className="video-summary-icon"><MapPin size={21} /></span><div><span className="eyebrow">PARKVISION OCCUPANCY MONITOR</span><h2>Outdoor parking lot <span>· Video snapshot</span></h2></div></div>
        <div className="video-summary-metrics">
          <div><strong>{preparedSlots.length}</strong><span>Total slots</span></div>
          <div><strong className="video-text-available">{allAvailable}</strong><span>Available</span></div>
          <div><strong className="video-text-occupied">{allOccupied}</strong><span>Occupied</span></div>
          <div><strong>{occupancyRate.toFixed(1)}%</strong><span>Occupancy</span></div>
        </div>
      </section>

      <section className="panel video-map-panel">
        <div className="panel-header panel-header-wrap">
          <div><div className="panel-title-with-icon"><MapPin size={17} /><h2>Parking layout · 3 sections</h2></div><p className="panel-subtitle">L: 24 slots · M: 22 slots · R: 23 slots, following the final notebook mapping.</p></div>
          <Legend />
        </div>
        <div className="map-control-row video-map-controls">
          <label className="map-search"><Search size={15} /><input value={localSearch} onChange={(event) => setLocalSearch(event.target.value)} placeholder="Search slot (e.g. M08)..." aria-label="Search slot ID" /></label>
          <div className="filter-pills" aria-label="Filter slot status">
            {['All spaces', 'Available', 'Occupied'].map((value) => <button key={value} className={`filter-pill ${status === value ? 'filter-pill-active' : ''}`} onClick={() => setStatus(value)}><span className={value === 'Available' ? 'green-dot' : value === 'Occupied' ? 'red-dot' : ''} />{value}</button>)}
          </div>
        </div>
        <div className={`video-parking-layout ${shownSectionCount === 1 ? 'video-parking-layout-single' : ''}`}>
          <div className="video-edge-road video-edge-road-left" aria-hidden="true">
            <span className="video-road-edge-label">ENTRY</span>
            <span className="video-road-arrow">↑</span>
            <span className="video-road-arrow">↓</span>
          </div>
          {SECTIONS.filter((section) => sectionFilter === 'All sections' || section.key === sectionFilter).map((section, index) => {
            const sectionSlots = preparedSlots.filter((slot) => slot.sectionKey === section.key).sort(sortSlots);
            const sectionVisibleSlots = filteredSlots.filter((slot) => slot.sectionKey === section.key);
            return (
              <Fragment key={section.key}>
                {index > 0 && (
                  <div className="video-drive-lane" role="img" aria-label="Two-way drive aisle between parking sections">
                    <span className="video-road-arrow road-arrow-up">↑</span>
                    <span className="video-road-sign">TWO-WAY</span>
                    <span className="video-road-arrow road-arrow-down">↓</span>
                  </div>
                )}
                <SectionPanel section={section} slots={sectionSlots} visibleSlots={sectionVisibleSlots} onSelectSlot={onSelectSlot} />
              </Fragment>
            );
          })}
          <div className="video-edge-road video-edge-road-right" aria-hidden="true">
            <span className="video-road-edge-label">EXIT</span>
            <span className="video-road-arrow">↓</span>
            <span className="video-road-arrow">↑</span>
          </div>
        </div>
        <div className="map-panel-footer"><span><Filter size={14} /> Showing {filteredSlots.length} of {preparedSlots.length} slots</span><span>Click any slot to open Slot Details</span></div>
      </section>
      <div className="small-footnote">{isDemo ? 'Demo statuses are prepared to mirror the supplied video snapshot. Once the backend is ready, this layout can use the slot status records returned by FastAPI.' : 'Slot positions and statuses are provided by the configured backend API; verify that the backend uses the L, M, and R slot IDs from the final video mapping.'}</div>
    </div>
  );
}
