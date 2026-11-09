import { useState } from 'react';
import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

const DEMO_CREDENTIALS = {
  student: { email: 'student@parkvision.demo', password: 'Student123!' },
  admin: { email: 'admin@parkvision.demo', password: 'Admin123!' },
};

export default function AuthPage({ onLogin, onRegister, isBusy = false, authMode = true }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  const fillDemo = (account) => {
    setMode('login');
    setEmail(account.email);
    setPassword(account.password);
    setError('');
    setSuccess('Demo credentials filled in. Select Sign in to continue.');
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'register') {
      if (password.length < 8) {
        setError('Password must contain at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('The passwords do not match.');
        return;
      }
      try {
        const result = await onRegister({ fullName, email, password });
        setSuccess(result?.message || 'Student account created. Please log in.');
        setMode('login');
        setFullName('');
        setPassword('');
        setConfirmPassword('');
      } catch (submitError) {
        setError(submitError.message || 'Registration failed. Please try again.');
      }
      return;
    }

    try {
      await onLogin({ email, password });
    } catch (submitError) {
      setError(submitError.message || 'Unable to sign in. Please check your credentials.');
    }
  };

  return (
    <main className="auth-screen">
      <section className="auth-showcase">
        <div className="auth-brand">
          <span className="auth-brand-icon"><CarFront size={24} /></span>
          <span><strong>ParkVision</strong><small>SMART PARKING MONITOR</small></span>
        </div>

        <div className="auth-showcase-copy">
          <span className="auth-eyebrow"><span /> CAMPUS PARKING, MADE CLEAR</span>
          <h1>Find your space.<br /><em>Keep moving.</em></h1>
          <p>See parking availability across campus with one clear view of every parking block.</p>
        </div>

        <div className="auth-illustration" aria-label="Illustration of three parking sections">
          <div className="auth-illustration-road road-one"><span /><span /><span /></div>
          <div className="auth-illustration-road road-two"><span /><span /><span /></div>
          {[0, 1, 2].map((section) => (
            <div className="auth-illustration-block" key={section}>
              {Array.from({ length: 10 }, (_, index) => (
                <span className={(index + section) % 4 === 0 ? 'space-free' : 'space-full'} key={index}><CarFront size={13} /></span>
              ))}
            </div>
          ))}
          <div className="auth-illustration-label"><i /> LIVE PARKING OVERVIEW <span>3 AREAS</span></div>
        </div>

        <div className="auth-showcase-foot"><ShieldCheck size={15} /> Role-based access for the ParkVision community</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-card-wrap">
          <div className="auth-mobile-brand"><span className="auth-brand-icon"><CarFront size={22} /></span><strong>ParkVision</strong></div>
          <div className="auth-heading">
            <span className="eyebrow">WELCOME TO PARKVISION</span>
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your Student account'}</h2>
            <p>{mode === 'login' ? 'Enter your details to access the campus parking overview.' : 'Register as a Student to view parking information.'}</p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication options">
            <button type="button" className={mode === 'login' ? 'auth-tab-active' : ''} onClick={() => switchMode('login')}>Sign in</button>
            <button type="button" className={mode === 'register' ? 'auth-tab-active' : ''} onClick={() => switchMode('register')}>Student registration</button>
          </div>

          {error && <div className="auth-alert auth-alert-error" role="alert">{error}</div>}
          {success && <div className="auth-alert auth-alert-success" role="status"><CheckCircle2 size={15} />{success}</div>}

          <form className="auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <label className="auth-field">
                <span>Full name</span>
                <div className="auth-input-wrap"><UserRound size={17} /><input autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Enter your full name" required maxLength={100} /></div>
              </label>
            )}
            <label className="auth-field">
              <span>Email address</span>
              <div className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required /></div>
            </label>
            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} required minLength={8} /><button type="button" className="auth-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
            </label>
            {mode === 'register' && (
              <label className="auth-field">
                <span>Confirm password</span>
                <div className="auth-input-wrap"><KeyRound size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" required minLength={8} /></div>
              </label>
            )}

            {mode === 'register' && (
              <div className="auth-role-note"><ShieldCheck size={16} /><span><strong>Student role</strong><small>Public registration always creates a Student account. Admin accounts are assigned by the system manager.</small></span></div>
            )}

            <button className="button button-primary auth-submit" type="submit" disabled={isBusy}>
              {isBusy ? 'Please wait…' : mode === 'login' ? 'Sign in to ParkVision' : 'Create Student account'}
              {!isBusy && <ArrowRight size={16} />}
            </button>
          </form>

          {mode === 'login' && authMode && (
            <div className="auth-demo-panel">
              <div className="auth-demo-title"><span>DEMO ACCESS</span><small>Mock authentication enabled</small></div>
              <div className="auth-demo-account"><div><strong>Student</strong><small>Read parking information</small></div><button type="button" onClick={() => fillDemo(DEMO_CREDENTIALS.student)}>Use demo</button></div>
              <div className="auth-demo-account"><div><strong>Admin</strong><small>Admin role preview</small></div><button type="button" onClick={() => fillDemo(DEMO_CREDENTIALS.admin)}>Use demo</button></div>
              <p>Demo passwords: <code>Student123!</code> and <code>Admin123!</code>. These accounts are for local UI testing only.</p>
            </div>
          )}

          <div className="auth-security-note"><ShieldCheck size={15} /><span>Protected access is verified by the backend. This frontend is currently using mock authentication for development.</span></div>
          <p className="auth-copyright">© 2026 ParkVision · Mobile Pervasive Computing</p>
        </div>
      </section>
    </main>
  );
}
