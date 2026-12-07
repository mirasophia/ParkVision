const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const USE_MOCK_AUTH = import.meta.env.VITE_USE_MOCK_AUTH !== 'false';
const SESSION_KEY = 'parkvision.auth.session.v1';
const DEMO_USERS_KEY = 'parkvision.auth.demo-users.v1';

// These accounts exist only to preview the interface before the FastAPI auth endpoints are ready.
// They are not real accounts and must never be used as production credentials.
const DEMO_ACCOUNTS = [
  {
    id: 'demo-student-001',
    fullName: 'Alex Student',
    email: 'student@parkvision.demo',
    password: 'Student123!',
    role: 'Student',
    memberSince: 'November 2026',
  },
  {
    id: 'demo-admin-001',
    fullName: 'Jordan Admin',
    email: 'admin@parkvision.demo',
    password: 'Admin123!',
    role: 'Admin',
    memberSince: 'November 2026',
  },
];

function initialsFromName(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'PV';
}

function normalizeRole(role) {
  const value = String(role || '').trim().toLowerCase();
  if (value === 'admin' || value === 'administrator') return 'Admin';
  if (value === 'student') return 'Student';
  return '';
}

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function storeSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function readRegisteredDemoUsers() {
  try {
    const raw = localStorage.getItem(DEMO_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeRegisteredDemoUsers(users) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}

async function hashDemoPassword(password) {
  // Demo-only hash to avoid persisting a plain-text password in this browser prototype.
  // Production password hashing is performed by FastAPI using Argon2 as specified in Week 8.
  if (!globalThis.crypto?.subtle) {
    throw new Error('Browser password hashing is unavailable. Open the Vite app on localhost and try again.');
  }
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function readError(response) {
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json();
    message = body.detail || body.message || body.error || message;
  } catch {
    // Keep the HTTP status message when the backend response is not JSON.
  }
  return new Error(typeof message === 'string' ? message : JSON.stringify(message));
}

function normalizeUser(user = {}, fallback = {}) {
  const fullName = user.full_name || user.fullName || user.name || fallback.fullName || 'ParkVision User';
  const email = user.email || fallback.email || '';
  const role = normalizeRole(user.role || user.user_role || fallback.role);
  if (!role) {
    throw new Error('The login response must include a Student or Admin role. Please check the FastAPI response contract.');
  }
  return {
    id: user.id ?? user.user_id ?? user.sub ?? fallback.id ?? email,
    fullName,
    name: fullName.split(/\s+/)[0],
    email,
    role,
    memberSince: user.member_since || user.memberSince || fallback.memberSince || '—',
    initials: user.initials || initialsFromName(fullName),
  };
}

function decodeJwtPayload(token) {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return {};
    const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
  } catch {
    return {};
  }
}

export function getAuthSession() {
  const session = readSession();
  if (!session?.user || !normalizeRole(session.user.role)) return null;
  if (!session.isMock && session.accessToken) {
    const claims = decodeJwtPayload(session.accessToken);
    if (claims.exp && Number(claims.exp) <= Math.floor(Date.now() / 1000)) {
      logoutUser();
      return null;
    }
  }
  return session;
}

export function getAccessToken() {
  const session = getAuthSession();
  return session?.isMock ? null : (session?.accessToken || null);
}

export async function updateProfileName(name) {
  const session = getAuthSession();
  if (!session?.accessToken || session.isMock) {
    throw new Error('Sign in with a ParkVision account to update your profile.');
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`,
    },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw await readError(response);

  const { user } = await response.json();
  if (getAccessToken() !== session.accessToken) {
    throw new Error('Your session changed. Please sign in again.');
  }

  return storeSession({ ...session, user: normalizeUser(user, session.user) });
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  if (USE_MOCK_AUTH) {
    const seeded = DEMO_ACCOUNTS.find((account) => account.email === normalizedEmail && account.password === password);
    if (seeded) {
      const { password: _password, ...safeUser } = seeded;
      return storeSession({ user: normalizeUser(safeUser), accessToken: null, isMock: true });
    }

    const passwordDigest = await hashDemoPassword(password);
    const registered = readRegisteredDemoUsers().find((account) => account.email === normalizedEmail && account.passwordDigest === passwordDigest);
    if (!registered) {
      throw new Error('Email or password is incorrect.');
    }
    const { passwordDigest: _passwordDigest, ...safeUser } = registered;
    return storeSession({ user: normalizeUser(safeUser), accessToken: null, isMock: true });
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email: normalizedEmail, password }),
  });
  if (!response.ok) throw await readError(response);
  const body = await response.json();
  const accessToken = body.access_token || body.accessToken;
  if (!accessToken) throw new Error('Login response is missing access_token. Please check the FastAPI response contract.');
  const claims = decodeJwtPayload(accessToken);
  const user = normalizeUser(body.user || body.account || claims, { email: normalizedEmail });
  return storeSession({ user, accessToken, tokenType: body.token_type || 'bearer', isMock: false });
}

export async function registerStudent({ fullName, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const name = fullName.trim();

  // The registration form intentionally does not accept a role field: public registration always creates Student.
  if (USE_MOCK_AUTH) {
    const alreadySeeded = DEMO_ACCOUNTS.some((account) => account.email === normalizedEmail);
    const registeredUsers = readRegisteredDemoUsers();
    const alreadyRegistered = registeredUsers.some((account) => account.email === normalizedEmail);
    if (alreadySeeded || alreadyRegistered) throw new Error('An account with this email already exists.');

    const passwordDigest = await hashDemoPassword(password);
    const user = {
      id: `demo-student-${Date.now()}`,
      fullName: name,
      name: name.split(/\s+/)[0],
      email: normalizedEmail,
      role: 'Student',
      memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      initials: initialsFromName(name),
      passwordDigest,
    };
    writeRegisteredDemoUsers([...registeredUsers, user]);
    return { message: 'Student account created. You can now sign in.', isMock: true };
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    // Role is deliberately omitted; the backend must assign Student to public registrations.
    body: JSON.stringify({ name, email: normalizedEmail, password }),
  });
  if (!response.ok) throw await readError(response);
  const body = await response.json().catch(() => ({}));
  return { message: body.message || 'Student account created. Please log in.', isMock: false };
}

export function logoutUser() {
  sessionStorage.removeItem(SESSION_KEY);
}
