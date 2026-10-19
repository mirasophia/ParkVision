// Demo snapshot aligned with the three marked blocks in parkvision_output.mp4.
// Slot counts follow the final notebook mapping: L=24, M=22, R=23 (69 total).
// Statuses are mock data based on the supplied visual reference; backend data will replace them.
const sectionDefinitions = [
  { prefix: 'L', area: 'Left Section', count: 24, available: [13, 16, 22] },
  { prefix: 'M', area: 'Middle Section', count: 22, available: [5, 10, 14, 16, 18, 19] },
  { prefix: 'R', area: 'Right Section', count: 23, available: [6, 7, 9, 11, 13, 20] },
];

function makeSlots() {
  const slots = [];
  for (const section of sectionDefinitions) {
    const availableIds = new Set(section.available);
    for (let number = 1; number <= section.count; number += 1) {
      slots.push({
        slotId: `${section.prefix}${String(number).padStart(2, '0')}`,
        area: section.area,
        sectionKey: section.prefix,
        status: availableIds.has(number) ? 'Available' : 'Occupied',
        floor: 'Outdoor ground level',
        nearby: [],
        lastUpdated: `10:${String((slots.length * 3) % 60).padStart(2, '0')} AM`,
      });
    }
  }
  return slots.map((slot) => {
    const number = Number(slot.slotId.slice(1));
    const sectionSlots = slots.filter((item) => item.sectionKey === slot.sectionKey);
    return {
      ...slot,
      nearby: [number - 1, number + 1]
        .filter((candidate) => candidate > 0 && candidate <= sectionSlots.length)
        .map((candidate) => `${slot.sectionKey}${String(candidate).padStart(2, '0')}`),
    };
  });
}

export const mockSlots = makeSlots();
const totalAvailable = mockSlots.filter((slot) => slot.status === 'Available').length;
const totalOccupied = mockSlots.length - totalAvailable;
export const mockSummary = {
  totalSlots: mockSlots.length,
  available: totalAvailable,
  occupied: totalOccupied,
  occupancyRate: Math.round((totalOccupied / mockSlots.length) * 1000) / 10,
};

export const mockRecentActivity = [
  { id: 1, slotId: 'L05', status: 'Occupied', label: 'Slot L05 is occupied', time: '10:19 AM' },
  { id: 2, slotId: 'M13', status: 'Occupied', label: 'Slot M13 is occupied', time: '10:17 AM' },
  { id: 3, slotId: 'R13', status: 'Available', label: 'Slot R13 is available', time: '10:05 AM' },
  { id: 4, slotId: 'L22', status: 'Available', label: 'Slot L22 is available', time: '09:58 AM' },
];

export const mockStatistics = {
  occupancyTrend: [
    { label: '07 AM', occupancyRate: 72.5 },
    { label: '08 AM', occupancyRate: 74.0 },
    { label: '09 AM', occupancyRate: 76.8 },
    { label: '10 AM', occupancyRate: 78.3 },
    { label: '11 AM', occupancyRate: 81.2 },
    { label: '12 PM', occupancyRate: 79.7 },
    { label: '01 PM', occupancyRate: 77.1 },
    { label: '02 PM', occupancyRate: 80.0 },
    { label: '03 PM', occupancyRate: 82.6 },
    { label: '04 PM', occupancyRate: 75.4 },
  ],
  areaUtilization: sectionDefinitions.map((section) => {
    const available = section.available.length;
    const occupied = section.count - available;
    return {
      area: section.area,
      occupancyRate: Math.round((occupied / section.count) * 1000) / 10,
      available,
      occupied,
    };
  }),
};

export const mockPopularTimes = {
  hours: ['07 AM', '08 AM', '09 AM', '10 AM', '11 AM', '12 PM', '01 PM', '02 PM', '03 PM', '04 PM'],
  days: [
    { day: 'Monday', values: [72, 74, 77, 78, 81, 79, 77, 80, 83, 75] },
    { day: 'Tuesday', values: [70, 73, 76, 80, 82, 78, 79, 81, 84, 76] },
    { day: 'Wednesday', values: [71, 74, 75, 78, 80, 77, 76, 79, 82, 74] },
    { day: 'Thursday', values: [73, 75, 79, 81, 84, 80, 78, 82, 85, 77] },
    { day: 'Friday', values: [72, 74, 78, 79, 82, 78, 77, 79, 81, 74] },
    { day: 'Saturday', values: [42, 45, 50, 54, 59, 53, 49, 52, 57, 46] },
    { day: 'Sunday', values: [30, 34, 39, 44, 48, 42, 37, 40, 45, 33] },
  ],
};

export const mockProfile = {
  name: 'Mira Sophia',
  fullName: 'Mira Sophia Ikhsawiyanthi',
  email: 'mira@parkvision.demo',
  role: 'Campus Community',
  memberSince: 'September 2026',
  initials: 'MS',
};
