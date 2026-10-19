import {
  mockPopularTimes,
  mockProfile,
  mockRecentActivity,
  mockSlots,
  mockStatistics,
  mockSummary,
} from '../data/mockData.js';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

async function request(path) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`API ${path} returned ${response.status}`);
  }

  return response.json();
}

function normalizeStatus(status) {
  const value = String(status ?? '').toLowerCase();

  if (value === 'available') return 'Available';
  if (value === 'occupied') return 'Occupied';

  return 'Unknown';
}

function inferParkingArea(slotCode) {
  const prefix = String(slotCode ?? '').trim().toUpperCase()[0];

  return (
    {
      L: 'Left Section',
      M: 'Middle Section',
      R: 'Right Section',
    }[prefix] ?? 'Outdoor Parking'
  );
}

function normalizeSlot(slot, index) {
  const slotId =
    slot.slot_code ??
    slot.slotId ??
    slot.slot_id ??
    slot.id ??
    `Slot ${index + 1}`;

  return {
    ...slot,
    slotId,
    area: slot.area ?? slot.area_name ?? inferParkingArea(slotId),
    status: normalizeStatus(
      slot.status ?? slot.current_status ?? slot.occupancy_status
    ),
    lastUpdated:
      slot.lastUpdated ??
      slot.updated_at ??
      slot.last_updated ??
      '—',
    nearby: slot.nearby ?? [],
  };
}

function normalizeSummary(summary) {
  const totalSlots = Number(
    summary.totalSlots ?? summary.total_slots ?? summary.total ?? 0
  );
  const available = Number(
    summary.available ?? summary.available_slots ?? 0
  );
  const occupied = Number(
    summary.occupied ??
      summary.occupied_slots ??
      Math.max(totalSlots - available, 0)
  );

  const rate = summary.occupancyRate ?? summary.occupancy_rate;

  return {
    totalSlots,
    available,
    occupied,
    occupancyRate:
      rate == null
        ? totalSlots
          ? Math.round((occupied / totalSlots) * 1000) / 10
          : 0
        : Math.round(Number(rate) * 10) / 10,
  };
}

export async function getParkingSummary() {
  if (USE_MOCK_DATA) {
    return mockSummary;
  }

  const payload = await request('/api/parking-summary');
  return normalizeSummary(payload);
}

export async function getParkingSlots() {
  if (USE_MOCK_DATA) {
    return mockSlots;
  }

  const payload = await request('/api/parking-slots');

  const rows = Array.isArray(payload)
    ? payload
    : payload.items ?? payload.slots ?? [];

  return rows.map(normalizeSlot);
}

// Endpoint statistik belum tersedia di backend.
// Pakai data contoh agar tidak dianggap sebagai kegagalan koneksi API.
export async function getStatistics() {
  return mockStatistics;
}

// Endpoint popular times belum tersedia di backend.
export async function getPopularTimes() {
  return mockPopularTimes;
}

// Endpoint profil belum tersedia di backend.
export async function getUserProfile() {
  return mockProfile;
}

// Activity masih memakai data contoh karena endpoint history gabungan
// untuk semua slot belum tersedia.
export async function getRecentActivity() {
  return mockRecentActivity;
}

export const usesMockData = USE_MOCK_DATA;