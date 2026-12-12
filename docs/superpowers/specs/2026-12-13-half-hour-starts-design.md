# Half-hour start times online: design

## Intent
A venue can already choose 30-minute start times (Rates and hours), and staff bookings follow it, but the online picker only offers whole hours. Players at those venues should be able to book, say, 7:30 to 8:30.

## Goals and non-goals
- Goal: online booking honours `startAlignment`.
- Non-goal: 30-minute or 90-minute durations; per-court settings.
- Anti-goal: any visible change for hourly venues.

## Approaches
1. **One-hour tiles starting every 30 minutes (chosen by the owner).** Keeps the current picker; about twice as many tiles.
2. Pick a start time, then a length. Tidier, but rebuilds selection and makes separate times clumsier.

## Design
- Public availability emits a one-hour slot every 30 minutes for `HALF_HOUR` venues, from the opening time rounded up to the next half hour. A tile that cannot fit before closing is not shown, except across midnight between two continuously open days: the last half-hour start (23:30) must be offered and checked for occupancy into the next day, including when the maximum is 1 hour.
- Selecting a tile disables other tiles on that court that overlap it; deselecting re-enables them. Different courts may overlap. Tiles exactly one hour apart join into one longer booking, as today.
- Non-overlap is also enforced in the selection helpers, not only in the buttons: a restored or supplied overlapping pair keeps the earlier one.
- Time labels show minutes (`formatHour` currently assumes whole hours).
- Price: each booked hour is priced by its start time, as the server does now. 4:30 to 5:30 takes the day rate when evening starts at 5:00.
- Open-slot counts (venue cards, home "open today", court cards, date rail) must not double count overlapping tiles: count the most non-overlapping one-hour bookings per court, then add the courts.
- The home board's "+N more" counts start times, so the API returns a distinct start-time total alongside the open-slot count. Listed times may include half hours.
- Occupied and closed overlap rules are unchanged; a tile overlapping any booking, hold, Open Play or closure is unavailable.
- Accepted limit: this can leave unsellable 30-minute gaps.

## Testing
Slot generation for both settings, half-hour opening and midnight tail, overlap disabling, run joining, labels, counts (including the date rail), sign-in resume of a 7:30 selection and of an overlapping stored pair, midnight with maximum 1 and more than 1, next day closed or occupied, and server acceptance of the resulting request.
