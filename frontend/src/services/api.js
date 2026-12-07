import { getAccessToken, getAuthSession } from './auth.js';
import {
  mockPopularTimes,
  mockStatistics,
} from '../data/mockData.js';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const USE_DEMO_TREND =
  import.meta.env.VITE_USE_DEMO_TREND === 'true';

async function request(path) {
  const headers = { Accept: 'application/json' };
  const token = getAccessToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { headers });

  if (!response.ok) {
    let message = `API ${path} returned ${response.status}`;

    try {
      const body = await response.json();
      message = body.detail || body.message || message;
    } catch {
      // Gunakan pesan HTTP jika respons bukan JSON.
    }

    throw new Error(message);
  }

  return response.json();
}

function normalizeStatus(status) {
  const value = String(status ?? '').toLowerCase();

  if (['available', 'free', 'empty'].includes(value)) {
    return 'Available';
  }

  if (['occupied', 'full', 'unavailable'].includes(value)) {
    return 'Occupied';
  }

  return status || 'Unknown';
}

function inferParkingArea(slotCode) {
  const prefix = String(slotCode ?? '').trim().toUpperCase()[0];

  return (
    {
      L: 'Left Section',
      M: 'Middle Section',
      R: 'Right Section',
    }[prefix] ?? 'Parking Area'
  );
}

function normalizeSlot(slot, index) {
  const slotCode =
    slot.slot_code ??
    slot.slotCode ??
    slot.slot_id ??
    slot.slotId ??
    slot.id ??
    `Slot ${index + 1}`;

  return {
    ...slot,
    slotId: slotCode,
    slotCode,
    area: slot.area_name ?? slot.area ?? inferParkingArea(slotCode),
    status: normalizeStatus(
      slot.status ?? slot.current_status ?? slot.occupancy_status
    ),
    lastUpdated:
      slot.updated_at ??
      slot.last_updated ??
      slot.lastUpdated ??
      '—',
    nearby: slot.nearby ?? [],
  };
}

function normalizeSummary(summary = {}) {
  const totalSlots = Number(
    summary.total_slots ?? summary.totalSlots ?? summary.total ?? 0
  );

  const available = Number(
    summary.available_slots ?? summary.available ?? 0
  );

  const occupied = Number(
    summary.occupied_slots ??
      summary.occupied ??
      Math.max(totalSlots - available, 0)
  );

  const rawRate =
    summary.occupancy_rate ??
    summary.occupancyRate;

  const occupancyRate =
    rawRate == null
      ? totalSlots > 0
        ? (occupied / totalSlots) * 100
        : 0
      : Number(rawRate);

  return {
    totalSlots,
    available,
    occupied,
    occupancyRate: Math.round(occupancyRate * 100) / 100,
  };
}

function normalizeStatistics(payload = {}) {
  const occupancyTrend = (
    payload.occupancy_trend ??
    payload.occupancyTrend ??
    []
  ).map((row) => ({
    label:
      row.label ??
      row.timestamp_label ??
      row.time ??
      row.date ??
      '',
    occupancyRate: Number(
      row.occupancy_rate ??
        row.occupancyRate ??
        row.rate ??
        0
    ),
  }));

  const areaUtilization = (
    payload.area_utilization ??
    payload.areaUtilization ??
    []
  ).map((row) => ({
    area: row.area_name ?? row.area ?? 'Unknown area',
    occupancyRate: Number(
      row.occupancy_rate ??
        row.occupancyRate ??
        row.rate ??
        0
    ),
    available: Number(
      row.available_slots ??
        row.available ??
        0
    ),
    occupied: Number(
      row.occupied_slots ??
        row.occupied ??
        0
    ),
  }));

  return { occupancyTrend, areaUtilization };
}

function normalizePopularTimes(payload = {}) {
  return {
    hours: payload.hours ?? [],
    days: (payload.days ?? []).map((row) => ({
      day: row.day ?? row.name ?? '',
      values: row.values ?? row.occupancy ?? [],
    })),
  };
}

export function getAdminDashboard() {
  return request('/api/admin/dashboard');
}

export function getAdminUsers() {
  return request('/api/admin/users');
}

export async function getParkingSummary() {
  const payload = await request('/api/parking-summary');
  return normalizeSummary(payload);
}

export async function getParkingSlots() {
  const payload = await request('/api/parking-slots');

  const rows = Array.isArray(payload)
    ? payload
    : payload.slots ?? payload.items ?? [];

  return rows.map(normalizeSlot);
}

export async function getStatistics() {
  try {
    const payload = await request('/api/statistics');
    const statistics = normalizeStatistics(payload);

    return {
      ...statistics,
      // Gunakan tren bergelombang contoh saat opsi demo diaktifkan.
      occupancyTrend: USE_DEMO_TREND
        ? mockStatistics.occupancyTrend
        : statistics.occupancyTrend,
    };
  } catch {
    // Endpoint statistik belum tersedia: gunakan data contoh untuk demo.
    return {
      occupancyTrend: mockStatistics.occupancyTrend,
      areaUtilization: mockStatistics.areaUtilization,
    };
  }
}

export async function getPopularTimes() {
  try {
    const payload = await request('/api/statistics/popular-times');
    return normalizePopularTimes(payload);
  } catch {
    // Endpoint popular-times belum tersedia: gunakan data contoh.
    return mockPopularTimes;
  }
}

export async function getUserProfile() {
  const user = getAuthSession()?.user;

  if (!user) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
  }

  const fullName =
    user.fullName ??
    user.full_name ??
    user.name ??
    'ParkVision User';

  const name =
    user.name ??
    fullName.split(/\s+/)[0];

  return {
    ...user,
    name,
    fullName,
    email: user.email ?? '',
    role: user.role ?? 'Student',
    memberSince:
      user.memberSince ??
      user.member_since ??
      '—',
    initials:
      user.initials ??
      fullName
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
  };
}

export async function getRecentActivity({ allowEmptyOnError = true } = {}) {
  try {
    const payload = await request('/api/parking-activity');

    const rows = Array.isArray(payload)
      ? payload
      : payload.activities ?? payload.items ?? [];

    return rows.map((item, index) => {
      const slotId =
        item.slot_code ??
        item.slot_id ??
        item.slotId ??
        item.slot ??
        'Unknown slot';

      const status = normalizeStatus(
        item.status ??
          item.new_status ??
          item.current_status
      );

      const timestamp =
        item.changed_at ??
        item.created_at ??
        item.timestamp ??
        item.time ??
        '';

      return {
        ...item,
        id: item.id ?? `${slotId}-${timestamp || index}`,
        slotId,
        status,
        label: item.label ?? `${slotId} is ${status.toLowerCase()}`,
        time: item.time_label ?? item.time ?? timestamp,
      };
    });
  } catch (error) {
    if (!allowEmptyOnError) throw error;
    // Aktivitas kosong jika endpoint backend gagal.
    return [];
  }
}

export const usesMockData = false;
export const usesDemoTrend = USE_DEMO_TREND;