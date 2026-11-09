import { useState } from 'react';
import { Bell, Check, ChevronRight, LogOut, Mail, ShieldCheck, UserRound, PencilLine, LockKeyhole, KeyRound } from 'lucide-react';
import { PageHeading } from '../components/Shared.jsx';

export default function Profile({ profile, onNotify, onLogout }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.fullName || profile.name || 'ParkVision User');
  const [email, setEmail] = useState(profile.email || 'user@parkvision.demo');
  const [notifications, setNotifications] = useState(true);
  const [saved, setSaved] = useState(false);
  const isAdmin = profile.role === 'Admin';

  const save = (event) => {
    event.preventDefault();
    setEditing(false);
    setSaved(true);
    onNotify?.('Profile changes are saved for this demo session only.');
  };

  return (
    <div className="page-stack">
      <PageHeading eyebrow="YOUR ACCOUNT" title="Profile" description="View your ParkVision identity and access level." />
      <section className="profile-layout">
        <article className="panel profile-card">
          <div className="profile-cover"><div className="profile-cover-orb orb-one" /><div className="profile-cover-orb orb-two" /></div>
          <div className="profile-main-info"><div className="profile-avatar-large">{(name.split(' ').map((part) => part[0]).join('').slice(0, 2) || 'PV').toUpperCase()}</div><h2>{name}</h2><p>{profile.role || 'Campus Community'}</p><span className="profile-member-tag"><ShieldCheck size={13} /> {profile.role || 'User'} account</span></div>
          <div className="profile-detail-list"><div><span><Mail size={16} /> Email address</span><strong>{email}</strong></div><div><span><UserRound size={16} /> Full name</span><strong>{name}</strong></div><div><span><ShieldCheck size={16} /> Member since</span><strong>{profile.memberSince || '—'}</strong></div><div><span><KeyRound size={16} /> Access role</span><strong>{profile.role || 'Student'}</strong></div></div>
          <button className="button button-secondary full-width" onClick={() => { setEditing((value) => !value); setSaved(false); }}><PencilLine size={16} /> {editing ? 'Cancel editing' : 'Edit profile'}</button>
          {saved && <div className="save-confirmation"><Check size={15} /> Saved for this session</div>}
        </article>

        <div className="profile-side-stack">
          {editing && <article className="panel profile-edit-panel"><div className="panel-title-with-icon"><PencilLine size={17} /><h2>Edit profile</h2></div><form className="profile-form" onSubmit={save}><label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required /></label><label>Email address<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required /></label><button className="button button-primary" type="submit"><Check size={15} /> Save changes</button></form></article>}

          <article className="panel access-policy-panel">
            <div className="panel-title-with-icon"><LockKeyhole size={17} /><h2>Access permissions</h2></div>
            <div className="access-role-banner"><span className={`role-chip role-chip-${isAdmin ? 'admin' : 'student'}`}>{profile.role || 'Student'}</span><strong>{isAdmin ? 'Administrative role' : 'Read-only access'}</strong></div>
            {isAdmin ? (
              <p>Your account is identified as an Admin. The Admin Console preview is available in the sidebar. Real account and parking changes must be handled by protected FastAPI endpoints and are not performed by this mock frontend.</p>
            ) : (
              <p>Student accounts can view the dashboard, parking map, slot details, statistics, and available history. Student access does not include administrative changes.</p>
            )}
            <div className="access-policy-foot"><ShieldCheck size={14} /> The backend must enforce these permissions on every protected endpoint.</div>
          </article>

          <article className="panel service-auth-panel">
            <div className="panel-title-with-icon"><KeyRound size={17} /><h2>CV Processing Service</h2></div>
            <p>The Computer Vision service sends parking-status updates using an API Key to a dedicated backend endpoint.</p>
            <div className="service-key-note"><LockKeyhole size={14} /><span>Service API Keys stay in backend/service environment variables. Never place them in React or a <code>VITE_</code> variable.</span></div>
          </article>

          <article className="panel preferences-panel"><div className="panel-title-with-icon"><Bell size={17} /><h2>Preferences</h2></div><div className="preference-row"><div><strong>Parking status notifications</strong><p>Get updates when a slot status changes.</p></div><button type="button" role="switch" aria-checked={notifications} className={`toggle-switch ${notifications ? 'toggle-on' : ''}`} onClick={() => setNotifications((value) => !value)}><span /></button></div><div className="preference-row"><div><strong>Saved locations</strong><p>Quickly return to your favorite areas.</p></div><ChevronRight size={18} className="muted-icon" /></div></article>

          <article className="panel profile-signout"><div className="profile-signout-copy"><span className="signout-icon"><LogOut size={18} /></span><div><strong>Sign out</strong><p>End your current ParkVision session.</p></div></div><button className="button button-danger-outline" onClick={onLogout}><LogOut size={15} /> Sign out</button></article>
        </div>
      </section>
      <div className="small-footnote">Account login and role assignment are simulated in mock mode. FastAPI must verify JWT tokens, check roles, and hash stored passwords using Argon2 when authentication is connected.</div>
    </div>
  );
}
