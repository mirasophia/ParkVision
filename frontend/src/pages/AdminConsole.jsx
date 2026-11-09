import {
  Activity,
  ArrowRight,
  CarFront,
  CircleUserRound,
  Clock3,
  Database,
  KeyRound,
  LockKeyhole,
  MapPinned,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PageHeading } from '../components/Shared.jsx';

// Preview-only account rows. Real account records must come from protected FastAPI endpoints.
const demoAccounts = [
  { id: 'PV-001', name: 'Jordan Admin', email: 'admin@parkvision.demo', role: 'Admin', status: 'Active' },
  { id: 'PV-002', name: 'Alex Student', email: 'student@parkvision.demo', role: 'Student', status: 'Active' },
  { id: 'PV-003', name: 'Mira Student', email: 'mira@parkvision.demo', role: 'Student', status: 'Active' },
];

const roleRules = [
  { role: 'Student', access: 'Read parking data, map, and statistics', tone: 'student' },
  { role: 'Admin', access: 'Protected account and parking administration', tone: 'admin' },
  { role: 'CV Processing Service', access: 'Submit parking status updates with API Key', tone: 'service' },
];

export default function AdminConsole({ slots = [], summary, activity = [], onNavigate }) {
  const sectionCounts = [
    { label: 'Left Area', count: slots.filter((slot) => slot.sectionKey === 'L' || slot.area === 'Left Section').length },
    { label: 'Middle Area', count: slots.filter((slot) => slot.sectionKey === 'M' || slot.area === 'Middle Section').length },
    { label: 'Right Area', count: slots.filter((slot) => slot.sectionKey === 'R' || slot.area === 'Right Section').length },
  ];

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="ADMINISTRATION"
        title="Admin Console"
        description="Review account access, parking inventory, and the CV processing service."
      />

      <div className="admin-preview-banner">
        <span className="admin-preview-icon"><ShieldCheck size={18} /></span>
        <div>
          <strong>Administrator workspace · Preview mode</strong>
          <p>This page uses sample records. Account and parking changes will be connected to protected FastAPI endpoints when the backend is ready.</p>
        </div>
        <span className="admin-preview-badge">MOCK DATA</span>
      </div>

      <section className="admin-overview-grid">
        <article className="panel admin-overview-card">
          <span className="admin-overview-icon"><Users size={18} /></span>
          <div><strong>3</strong><span>Sample accounts</span></div>
          <small>1 Admin · 2 Student</small>
        </article>
        <article className="panel admin-overview-card">
          <span className="admin-overview-icon"><MapPinned size={18} /></span>
          <div><strong>{summary?.totalSlots ?? slots.length}</strong><span>Parking slots</span></div>
          <small>Across 3 parking areas</small>
        </article>
        <article className="panel admin-overview-card">
          <span className="admin-overview-icon"><Activity size={18} /></span>
          <div><strong>{activity.length}</strong><span>Recent sample events</span></div>
          <small>Preview activity feed</small>
        </article>
      </section>

      <section className="admin-console-grid">
        <article className="panel admin-section-panel">
          <div className="panel-header">
            <div><div className="panel-title-with-icon"><CircleUserRound size={17} /><h2>Account overview</h2></div><p className="panel-subtitle">Example records for role-based access</p></div>
            <span className="admin-coming-soon">API pending</span>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Role</th><th>Status</th></tr></thead>
              <tbody>
                {demoAccounts.map((account) => (
                  <tr key={account.id}>
                    <td><strong>{account.name}</strong><small>{account.email}</small></td>
                    <td><span className={`role-chip role-chip-${account.role.toLowerCase()}`}>{account.role}</span></td>
                    <td><span className="admin-active-state"><i />{account.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-panel-actions">
            <span>Admin accounts are assigned by the system manager.</span>
            <span className="admin-security-label"><LockKeyhole size={13} /> Management API pending</span>
          </div>
        </article>

        <article className="panel admin-section-panel">
          <div className="panel-header">
            <div><div className="panel-title-with-icon"><CarFront size={17} /><h2>Parking inventory</h2></div><p className="panel-subtitle">Current mock inventory by area</p></div>
            <span className="admin-coming-soon">API pending</span>
          </div>
          <div className="admin-area-list">
            {sectionCounts.map((section) => (
              <div className="admin-area-row" key={section.label}>
                <span className="admin-area-marker"><CarFront size={15} /></span>
                <div><strong>{section.label}</strong><small>{section.count} configured slots</small></div>
                <span className="admin-area-count">{section.count}</span>
              </div>
            ))}
          </div>
          <div className="admin-panel-actions">
            <span>Review slot status in the parking map.</span>
            <button className="button button-secondary button-small" type="button" onClick={() => onNavigate('parking-map')}>Open map <ArrowRight size={14} /></button>
          </div>
        </article>
      </section>

      <section className="admin-console-grid admin-console-grid-lower">
        <article className="panel service-auth-panel admin-service-card">
          <div className="panel-title-with-icon"><KeyRound size={17} /><h2>CV Processing Service</h2></div>
          <div className="admin-service-status"><span className="admin-service-status-dot" /><strong>API Key authentication scheme</strong><span>Integration to verify</span></div>
          <p>The CV Processing Service submits parking-status updates to a dedicated FastAPI endpoint. The API Key must remain in backend/service environment variables and must never be exposed in the React frontend.</p>
          <div className="service-key-note"><LockKeyhole size={14} /><span>Credential value is intentionally not displayed in this dashboard.</span></div>
        </article>

        <article className="panel admin-section-panel">
          <div className="panel-header">
            <div><div className="panel-title-with-icon"><ShieldCheck size={17} /><h2>Access policy</h2></div><p className="panel-subtitle">Role and service permissions</p></div>
          </div>
          <div className="admin-role-rules">
            {roleRules.map((rule) => (
              <div className="admin-role-rule" key={rule.role}>
                <span className={`admin-rule-dot admin-rule-${rule.tone}`} />
                <div><strong>{rule.role}</strong><small>{rule.access}</small></div>
              </div>
            ))}
          </div>
          <div className="admin-panel-actions"><span>Authorization is enforced by FastAPI.</span><span className="admin-security-label"><LockKeyhole size={13} /> Backend protected</span></div>
        </article>
      </section>

      <section className="panel admin-activity-panel">
        <div className="panel-header">
          <div><div className="panel-title-with-icon"><Clock3 size={17} /><h2>Recent parking updates</h2></div><p className="panel-subtitle">Sample CV processing activity</p></div>
          <button className="text-link" type="button" onClick={() => onNavigate('statistics')}>View statistics <ArrowRight size={14} /></button>
        </div>
        <div className="admin-update-list">
          {activity.slice(0, 4).map((item) => (
            <div className="admin-update-row" key={item.id}>
              <span className={`admin-update-dot ${item.status === 'Available' ? 'admin-update-available' : 'admin-update-occupied'}`} />
              <strong>{item.slotId}</strong>
              <span>{item.label}</span>
              <small>{item.time}</small>
            </div>
          ))}
          {activity.length === 0 && <div className="admin-empty-activity">No sample updates available.</div>}
        </div>
      </section>

      <div className="small-footnote"><Database size={13} /> All records on this screen are mock examples. FastAPI must validate the Admin JWT and enforce authorization before any real account or parking data can be changed.</div>
    </div>
  );
}
