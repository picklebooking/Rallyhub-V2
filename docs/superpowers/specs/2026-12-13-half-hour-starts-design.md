# Half-hour start times online: design

## Intent
Venues that run sessions like 7:30 to 8:30 should be able to sell them online, without the player seeing two interleaved sets of times.

## Goals and non-goals
- Goal: one clean set of back-to-back one-hour slots that starts at the venue's opening time (per weekday).
- Non-goal: 30 or 90 minute durations; per-court settings; removing the start-alignment column.
- Anti-goal: overlapping tiles.

## Approaches
1. **Slots follow the opening time (chosen by the owner).** Opens 7:30 gives 7:30, 8:30, 9:30. Opens 7:00 gives 7:00, 8:00, 9:00.
2. The 30-minute setting shifts every slot to :30. A venue opening at 7:00 could not sell 7:00 to 7:30.
3. One-hour tiles every 30 minutes (built first, then rejected after seeing it: confusing).

## Design
- Online availability: one-hour slots from that weekday's opening minute, every 60 minutes, continuing past midnight for overnight windows. A slot that does not fit before closing is not shown.
- The server accepts an online booking only on that grid, whatever the start-alignment setting says. A venue opening at 7:30 with the hourly setting must be able to book 7:30.
- Staff manual bookings: the opening-time grid is always allowed; with the 30-minute setting they may also start on any :00 or :30, as today. In Rates and hours the setting is labelled as applying to staff bookings only.
- Labels show minutes. Each booked hour is priced by its start time.
- An off-grid staff booking blocks every online slot it overlaps.

## Testing
Grid for :00 and :30 openings, closing that does not divide evenly, overnight window, continuous 24-hour days, online off-grid rejection, staff alignment rules, labels.
