import {
  normalizePhone,
  playerKey,
  groupPlayers,
  selectPlayers,
  type PlayerReservation,
} from './players.rules';
const now = new Date('2026-12-13T12:00:00Z');
function row(overrides: Partial<PlayerReservation> = {}): PlayerReservation {
  return {
    id: 'r',
    userId: null,
    user: null,
    guestName: 'Ana',
    guestPhone: null,
    total: '100.10',
    schedules: [{ dateTimeVacant: new Date(+now - 3600000) }],
    ...overrides,
  };
}
describe('Players aggregation', () => {
  it('normalizes local and international PH phone and name spacing/case', () => {
    expect(normalizePhone('0917 123-4567')).toBe(
      normalizePhone('+63 917 123 4567'),
    );
    expect(playerKey(row({ guestName: ' Ana  Cruz ' }))).toBe(
      playerKey(row({ guestName: 'ana cruz' })),
    );
  });
  it('excludes deleted accounts without guest identity', () => {
    expect(playerKey(row({ guestName: null }))).toBeNull();
    expect(groupPlayers([row({ guestName: null })], now)).toHaveLength(0);
  });
  it('four court reservation counts as one booking and one visit', () => {
    const r = row({
      schedules: Array.from({ length: 4 }, () => ({
        dateTimeVacant: new Date(+now - 1000),
      })),
    });
    const result = groupPlayers([r], now);
    expect(result[0]?.bookings).toBe(1);
    expect(result[0]?.recentVisits).toBe(1);
  });
  it('requires the final schedule end before counting a visit', () => {
    const r = row({
      schedules: [
        { dateTimeVacant: new Date(+now - 1000) },
        { dateTimeVacant: new Date(+now + 1000) },
      ],
    });
    expect(groupPlayers([r], now)[0]?.lastVisit).toBeNull();
    expect(
      selectPlayers(groupPlayers([r], now), { tab: 'recent', search: '', now }),
    ).toHaveLength(0);
  });
  it('four recent visits qualify but three do not; old visits do not count', () => {
    const reservations = Array.from({ length: 4 }, (_, i) =>
      row({
        id: `${i}`,
        schedules: [{ dateTimeVacant: new Date(+now - i * 86400000) }],
      }),
    );
    expect(
      selectPlayers(groupPlayers(reservations, now), {
        tab: 'frequent',
        search: '',
        now,
      }),
    ).toHaveLength(1);
    expect(
      selectPlayers(groupPlayers(reservations.slice(0, 3), now), {
        tab: 'frequent',
        search: '',
        now,
      }),
    ).toHaveLength(0);
    reservations[0] = row({
      id: 'old',
      schedules: [{ dateTimeVacant: new Date(+now - 31 * 86400000) }],
    });
    expect(
      selectPlayers(groupPlayers(reservations, now), {
        tab: 'frequent',
        search: '',
        now,
      }),
    ).toHaveLength(0);
  });
  it('keeps user, phone and name identities separate and sums money exactly', () => {
    const result = groupPlayers(
      [
        row(),
        row({ id: '2', guestPhone: '0917 123-4567' }),
        row({
          id: '3',
          userId: 'u',
          user: { name: 'Ana', email: 'ana@example.test' },
        }),
        row({ id: '4', total: '0.20' }),
      ],
      now,
    );
    expect(result).toHaveLength(3);
    expect(result.find((p) => p.key.startsWith('name:'))?.totalBooked).toBe(
      '100.30',
    );
  });
  it('sorts blanks last and equal names by identity key', () => {
    const players = groupPlayers(
      [
        row({ userId: 'b', user: { name: 'Ana', email: 'b@example.test' } }),
        row({
          id: '2',
          userId: 'a',
          user: { name: 'Ana', email: 'a@example.test' },
        }),
        row({
          id: '3',
          guestName: 'Before',
          schedules: [{ dateTimeVacant: new Date(+now + 1) }],
        }),
      ],
      now,
    );
    expect(
      selectPlayers(players, { tab: 'all', search: '', now }).map((p) => p.key),
    ).toEqual(['user:a', 'user:b', 'name:before']);
  });
  it('sorts top by numeric booked total and searches grouped email and normalized phone', () => {
    const players = groupPlayers(
      [
        row({
          userId: 'u',
          user: { name: 'Ana', email: 'ana@example.test' },
          total: '20.00',
        }),
        row({ id: '2', guestPhone: '+63 917 123 4567', total: '100.00' }),
      ],
      now,
    );
    expect(
      selectPlayers(players, { tab: 'top', search: '', now })[0]?.totalBooked,
    ).toBe('100.00');
    expect(
      selectPlayers(players, { tab: 'all', search: 'EXAMPLE', now }),
    ).toHaveLength(1);
    expect(
      selectPlayers(players, { tab: 'all', search: '0917 123 4567', now }),
    ).toHaveLength(1);
  });
});
