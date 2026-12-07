import { useState } from 'react';
import { Check, LogOut, Mail, ShieldCheck, UserRound, PencilLine, KeyRound } from 'lucide-react';
import { PageHeading } from '../components/Shared.jsx';

export default function Profile({ profile, onNotify, onSave, onLogout }) {
  const [editing, setEditing] = useState(false);
  const name = profile.fullName || profile.name || 'ParkVision User';
  const email = profile.email || '';
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleEditing = () => {
    setDraftName(name);
    setError('');
    setEditing(!editing);
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;

    const nextName = draftName.trim();
    if (!nextName) {
      setError('Enter your full name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(nextName);
      setEditing(false);
      onNotify?.('Profile name updated.');
    } catch (error) {
      setError(error.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <PageHeading eyebrow="YOUR ACCOUNT" title="Profile" description="View your ParkVision identity and access level." />
      <section className="profile-layout">
        <article className="panel profile-card">
          <div className="profile-cover"><div className="profile-cover-orb orb-one" /><div className="profile-cover-orb orb-two" /></div>
          <div className="profile-main-info"><div className="profile-avatar-large">{(name.split(' ').map((part) => part[0]).join('').slice(0, 2) || 'PV').toUpperCase()}</div><h2>{name}</h2><p>{profile.role || 'Campus Community'}</p><span className="profile-member-tag"><ShieldCheck size={13} /> {profile.role || 'User'} account</span></div>
          <div className="profile-detail-list"><div><span><Mail size={16} /> Email address</span><strong>{email}</strong></div><div><span><UserRound size={16} /> Full name</span><strong>{name}</strong></div><div><span><KeyRound size={16} /> Access role</span><strong>{profile.role || 'Student'}</strong></div></div>
          <button className="button button-secondary full-width" onClick={toggleEditing} disabled={saving}><PencilLine size={16} /> {editing ? 'Cancel editing' : 'Edit profile'}</button>
        </article>

        {editing && (
          <article className="panel profile-edit-panel">
            <div className="panel-title-with-icon"><PencilLine size={17} /><h2>Edit profile</h2></div>
            <form className="profile-form" onSubmit={save}>
              <label>
                Full name
                <input value={draftName} onChange={(event) => setDraftName(event.target.value)} maxLength={100} required disabled={saving} />
              </label>
              {error && <div className="auth-alert auth-alert-error" role="alert">{error}</div>}
              <button className="button button-primary" type="submit" disabled={saving}>
                <Check size={15} /> {saving ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </article>
        )}

        <article className="panel profile-signout"><div className="profile-signout-copy"><span className="signout-icon"><LogOut size={18} /></span><div><strong>Sign out</strong><p>End your current ParkVision session.</p></div></div><button className="button button-danger-outline" onClick={onLogout}><LogOut size={15} /> Sign out</button></article>
      </section>
    </div>
  );
}
