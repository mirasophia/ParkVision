import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CarFront,
  CircleUserRound,
  Clock3,
  KeyRound,
  LockKeyhole,
  MapPinned,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PageHeading } from '../components/Shared.jsx';

import {
  getAdminDashboard,
  getAdminUsers,
  getParkingSlots,
  getRecentActivity,
} from '../services/api.js';

const roleRules = [
  { role: 'Student', access: 'Read parking data, map, and statistics', tone: 'student' },
  { role: 'Admin', access: 'Protected account and parking administration', tone: 'admin' },
  { role: 'CV Processing Service', access: 'Submit parking status updates with API Key', tone: 'service' },
];

export default function AdminConsole({ onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    Promise.all([
      getAdminDashboard(),
      getAdminUsers(),
      getParkingSlots(),
      getRecentActivity({ allowEmptyOnError: false }),
    ])
      .then(([{ summary }, { users }, slots, activity]) => {
        if (!ignore) setData({ summary, users, slots, activity });
      })
      .catch((error) => {
        if (!ignore) setError(error.message);
      });

    return () => { ignore = true; };
  }, []);

  const { summary, users, slots, activity } = data ?? {};
  const sectionCounts = data ? [
    { label: 'Left Area', count: slots.filter((slot) => slot.sectionKey === 'L' || slot.area === 'Left Section').length },
    { label: 'Middle Area', count: slots.filter((slot) => slot.sectionKey === 'M' || slot.area === 'Middle Section').length },
    { label: 'Right Area', count: slots.filter((slot) => slot.sectionKey === 'R' || slot.area === 'Right Section').length },
  ] : [];

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="ADMINISTRATION"
        title="Admin Console"
        description="Review account access, parking inventory, and the CV processing service."
      />

      {!data && (
        <div className="panel admin-section-panel" role={error ? 'alert' : 'status'}>
          {error ? `Could not load Admin Console. ${error}` : 'Loading Admin Console...'}
        </div>
      )}

      {data && <>
      <section className="admin-overview-grid">
        <article className="panel admin-overview-card">
          <span className="admin-overview-icon"><Users size={18} /></span>
          <div><strong>{summary.total_users}</strong><span>Accounts</span></div>
          <small>{summary.admin_users} Admin, {summary.student_users} Student</small>
        </article>
        <article className="panel admin-overview-card">
          <span className="admin-overview-icon"><MapPinned size={18} /></span>
          <div><strong>{summary.total_slots}</strong><span>Parking slots</span></div>
          <small>Across 3 parking areas</small>
        </article>
        <article className="panel admin-overview-card">
          <span className="admin-overview-icon"><Activity size={18} /></span>
          <div><strong>{activity.length}</strong><span>Recent parking updates</span></div>
          <small>Latest recorded status changes</small>
        </article>
      </section>

      <section className="admin-console-grid">
        <article className="panel admin-section-panel">
          <div className="panel-header">
            <div><div className="panel-title-with-icon"><CircleUserRound size={17} /><h2>Account overview</h2></div><p className="panel-subtitle">Account roles and status</p></div>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Role</th><th>Status</th></tr></thead>
              <tbody>
                {users.length === 0 && <tr><td colSpan={3}>No accounts found.</td></tr>}
                {users.map((account) => (
                  <tr key={account.user_id}>
                    <td><strong>{account.name}</strong><small>{account.email}</small></td>
                    <td><span className={`role-chip role-chip-${account.role.toLowerCase()}`}>{account.role === 'admin' ? 'Admin' : 'Student'}</span></td>
                    <td><span className={account.is_active ? 'admin-active-state' : 'admin-active-state admin-inactive-state'}><i />{account.is_active ? 'Active' : 'Inactive'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-panel-actions">
            <span>Admin accounts are assigned by the system manager.</span>
          </div>
        </article>

        <article className="panel admin-section-panel">
          <div className="panel-header">
            <div><div className="panel-title-with-icon"><CarFront size={17} /><h2>Parking inventory</h2></div><p className="panel-subtitle">Configured slots by area</p></div>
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
          <div><div className="panel-title-with-icon"><Clock3 size={17} /><h2>Recent parking updates</h2></div><p className="panel-subtitle">Latest parking status changes</p></div>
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
          {activity.length === 0 && <div className="admin-empty-activity">No parking updates recorded.</div>}
        </div>
      </section>

      </>}
    </div>
  );
}
