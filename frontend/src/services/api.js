import { getAccessToken } from './auth.js';
import {
  mockPopularTimes,
  mockProfile,
  mockRecentActivity,
  mockSlots,
  mockStatistics,
  mockSummary,
} from '../data/mockData.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

async function request(path) {
  const token = getAccessToken();
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE_URL}${path}`, { headers });
  if (!response.ok) {
    throw new Error(`API ${path} returned ${response.status}`);
  }
  return response.json();
}

function normalizeStatus(status) {
  const value = String(status ?? '').toLowerCase();
  if (['available', 'free', 'empty'].includes(value)) return 'Available';
  if (['occupied', 'full', 'unavailable'].includes(value)) return 'Occupied';
  return status || 'Unknown';
}

function inferParkingArea(slotId) {
  const prefix = String(slotId ?? '').trim().toUpperCase()[0];
  return ({ L: 'Left Section', M: 'Middle Section', R: 'Right Section' })[prefix] ?? 'Outdoor Parking';
}

function normalizeSlot(slot, index) {
  const slotId = slot.slotId ?? slot.slot_id ?? slot.id ?? `Slot ${index + 1}`;
  return {
    ...slot,
    slotId,
    area: slot.area ?? slot.area_name ?? inferParkingArea(slotId),
    status: normalizeStatus(slot.status ?? slot.occupancy_status),
    lastUpdated: slot.lastUpdated ?? slot.last_updated ?? '—',
    nearby: slot.nearby ?? [],
  };
}

function normalizeSummary(summary) {
  const totalSlots = Number(summary.totalSlots ?? summary.total_slots ?? summary.total ?? 0);
  const available = Number(summary.available ?? summary.available_slots ?? 0);
  const occupied = Number(summary.occupied ?? summary.occupied_slots ?? Math.max(totalSlots - available, 0));
  const rate = summary.occupancyRate ?? summary.occupancy_rate;
  return {
    totalSlots,
    available,
    occupied,
    occupancyRate: rate == null ? (totalSlots ? Math.round((occupied / totalSlots) * 1000) / 10 : 0) : Math.round(Number(rate) * 10) / 10,
  };
}

export async function getParkingSummary() {
  if (USE_MOCK_DATA) return mockSummary;
  return normalizeSummary(await request('/api/parking/summary'));
}

export async function getParkingSlots() {
  if (USE_MOCK_DATA) return mockSlots;
  const payload = await request('/api/slots');
  const rows = Array.isArray(payload) ? payload : (payload.items ?? payload.slots ?? []);
  return rows.map(normalizeSlot);
}

export async function getStatistics() {
  if (USE_MOCK_DATA) return mockStatistics;
  const payload = await request('/api/statistics');
  return {
    occupancyTrend: (payload.occupancyTrend ?? payload.occupancy_trend ?? []).map((row) => ({
      label: row.label ?? row.timestamp_label ?? row.time ?? row.date,
      occupancyRate: Number(row.occupancyRate ?? row.occupancy_rate ?? row.rate ?? 0),
    })),
    areaUtilization: (payload.areaUtilization ?? payload.area_utilization ?? []).map((row) => ({
      area: row.area ?? row.area_name ?? 'Unknown area',
      occupancyRate: Number(row.occupancyRate ?? row.occupancy_rate ?? row.rate ?? 0),
      available: Number(row.available ?? row.available_slots ?? 0),
      occupied: Number(row.occupied ?? row.occupied_slots ?? 0),
    })),
  };
}

export async function getPopularTimes() {
  if (USE_MOCK_DATA) return mockPopularTimes;
  const payload = await request('/api/statistics/popular-times');
  return {
    hours: payload.hours ?? [],
    days: (payload.days ?? []).map((row) => ({
      day: row.day ?? row.name,
      values: row.values ?? row.occupancy ?? [],
    })),
  };
}

export async function getUserProfile() {
  if (USE_MOCK_DATA) return mockProfile;
  const payload = await request('/api/profile');
  const fullName = payload.fullName ?? payload.full_name ?? payload.name ?? 'ParkVision User';
  return {
    ...payload,
    name: payload.name ?? fullName.split(' ')[0],
    fullName,
    email: payload.email ?? '',
    role: payload.role ?? 'Campus Community',
    memberSince: payload.memberSince ?? payload.member_since ?? '—',
    initials: payload.initials ?? fullName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
  };
}

// Activity remains demo-only until the backend team exposes an activity endpoint.
export async function getRecentActivity() {
  return mockRecentActivity;
}

export const usesMockData = USE_MOCK_DATA;
