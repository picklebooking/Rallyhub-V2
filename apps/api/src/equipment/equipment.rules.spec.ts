import {
  equipmentNameKey,
  lineSubtotal,
  normalizeEquipmentName,
  peakConcurrentUnits,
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

  describe('peakConcurrentUnits', () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 11, 10, hour));
    const rental = (from: number, to: number, quantity = 1) => ({
      startsAt: at(from),
      endsAt: at(to),
      quantity,
    });

    it('does not add back-to-back rentals', () => {
      expect(
        peakConcurrentUnits([rental(10, 11), rental(11, 12)], at(10), at(12)),
      ).toBe(1);
    });

    it('adds rentals that overlap at some instant', () => {
      expect(
        peakConcurrentUnits(
          [rental(10, 12, 2), rental(11, 13, 3), rental(12, 14)],
          at(10),
          at(14),
        ),
      ).toBe(5);
    });

    it('ignores the part of a rental outside the window', () => {
      expect(
        peakConcurrentUnits(
          [rental(8, 10, 4), rental(9, 11, 1)],
          at(10),
          at(12),
        ),
      ).toBe(1);
      expect(peakConcurrentUnits([], at(10), at(12))).toBe(0);
    });
  });
});
