import type { VenuePlayer, PlayersTab } from '@workspace/shared';
export type PlayerReservation = {
  id: string;
  userId: string | null;
  user: { name: string; email: string } | null;
  guestName: string | null;
  guestPhone: string | null;
  total: string;
  schedules: { dateTimeVacant: Date }[];
};
export type GroupedPlayer = VenuePlayer & {
  recentVisits: number;
  searchText: string;
};
const WINDOW_MS = 30 * 24 * 3600000;
const normalizedName = (name: string): string =>
  name.trim().replace(/\s+/g, ' ');
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.startsWith('0') ? `63${digits.slice(1)}` : digits;
}
export function playerKey(
  row: Pick<PlayerReservation, 'userId' | 'guestName' | 'guestPhone'>,
): string | null {
  if (row.userId) return `user:${row.userId}`;
  const phone = normalizePhone(row.guestPhone ?? '');
  if (phone) return `phone:${phone}`;
  const name = normalizedName(row.guestName ?? '').toLowerCase();
  return name ? `name:${name}` : null;
}
export function bookedCents(value: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new Error('Invalid booked total');
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
}
export function bookedAmount(cents: bigint): string {
  return `${cents / 100n}.${(cents % 100n).toString().padStart(2, '0')}`;
}
export function groupPlayers(
  rows: readonly PlayerReservation[],
  now: Date,
): GroupedPlayer[] {
  const groups = new Map<string, GroupedPlayer>();
  const seen = new Set<string>();
  for (const row of rows) {
    const key = playerKey(row);
    if (!key || seen.has(row.id)) continue;
    seen.add(row.id);
    const name = normalizedName(row.user?.name ?? row.guestName ?? 'Player');
    const contact = row.user?.email ?? row.guestPhone;
    const player = groups.get(key) ?? {
      key,
      name,
      contact,
      bookings: 0,
      totalBooked: '0.00',
      lastVisit: null,
      recentVisits: 0,
      searchText: '',
    };
    player.bookings++;
    player.totalBooked = bookedAmount(
      bookedCents(player.totalBooked) + bookedCents(row.total),
    );
    const finalEnd = row.schedules.length
      ? Math.max(...row.schedules.map((s) => +s.dateTimeVacant))
      : Infinity;
    if (finalEnd <= +now) {
      if (player.lastVisit === null || finalEnd > +new Date(player.lastVisit))
        player.lastVisit = new Date(finalEnd).toISOString();
      if (finalEnd >= +now - WINDOW_MS) player.recentVisits++;
    }
    player.searchText +=
      ` ${name} ${row.user?.email ?? ''} ${row.guestPhone ?? ''} ${normalizePhone(row.guestPhone ?? '')}`.toLowerCase();
    groups.set(key, player);
  }
  return [...groups.values()];
}
export function selectPlayers(
  players: readonly GroupedPlayer[],
  options: { tab: PlayersTab; search: string; now: Date },
): GroupedPlayer[] {
  const search = options.search.trim().toLowerCase();
  const phone = normalizePhone(search);
  return players
    .filter(
      (p) =>
        (options.tab !== 'frequent' || p.recentVisits >= 4) &&
        (options.tab !== 'recent' || p.recentVisits > 0) &&
        (!search ||
          p.searchText.includes(search) ||
          (phone.length >= 3 && p.searchText.includes(phone))),
    )
    .sort((a, b) => {
      let rank: number;
      if (options.tab === 'top') {
        const diff = bookedCents(b.totalBooked) - bookedCents(a.totalBooked);
        rank = diff > 0n ? 1 : diff < 0n ? -1 : 0;
      } else
        rank =
          a.lastVisit === b.lastVisit
            ? 0
            : a.lastVisit === null
              ? 1
              : b.lastVisit === null
                ? -1
                : +new Date(b.lastVisit) - +new Date(a.lastVisit);
      return (
        rank ||
        a.name.localeCompare(b.name, 'en') ||
        a.key.localeCompare(b.key, 'en')
      );
    });
}
export function publicPlayer(player: GroupedPlayer): VenuePlayer {
  return {
    key: player.key,
    name: player.name,
    contact: player.contact,
    bookings: player.bookings,
    totalBooked: player.totalBooked,
    lastVisit: player.lastVisit,
  };
}
