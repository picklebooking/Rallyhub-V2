import {
  equipmentNameKey,
  lineSubtotal,
  normalizeEquipmentName,
  reservationWindow,
} from './equipment.rules';

describe('equipment rules', () => {
  it('normalizes names and builds a case-insensitive key', () => {
    expect(normalizeEquipmentName('  Pro   Paddle ')).toBe('Pro Paddle');
    expect(equipmentNameKey('  PRO  paddle')).toBe('pro paddle');
    expect(equipmentNameKey('Pro Paddle')).toBe(equipmentNameKey('pro PADDLE'));
  });

  it('spans the earliest start to the latest end of a cart', () => {
    const window = reservationWindow([
      { start: '2026-12-10T18:00:00+08:00', durationHours: 1 },
      { start: '2026-12-10T16:00:00+08:00', durationHours: 2 },
      { start: '2026-12-10T19:00:00+08:00', durationHours: 2 },
    ]);
    expect(window.startsAt.toISOString()).toBe('2026-12-10T08:00:00.000Z');
    expect(window.endsAt.toISOString()).toBe('2026-12-10T13:00:00.000Z');
    expect(() => reservationWindow([])).toThrow();
  });

  it('multiplies unit price by quantity without float drift', () => {
    expect(lineSubtotal('0.10', 3).toFixed(2)).toBe('0.30');
    expect(lineSubtotal('149.99', 7).toFixed(2)).toBe('1049.93');
  });
});
