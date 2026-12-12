# Home day picker carries through: design

## Intent
The day chips on the home hero change state, but "Find courts" drops the choice (`components/site/home/hero.tsx`). A player who picks Tomorrow should find Tomorrow already selected when they book.

## Goals and non-goals
- Goal: the chosen day survives home, then venue list, then venue page, then booking.
- Non-goal: filtering or ranking venues by availability on that day (needs server work).
- Anti-goal: a list that looks filtered by day when it is not.

## Approaches
1. **Carry `?date=` through the links (chosen).** Web only. Does not hide full venues.
2. Filter the directory by availability on the date. More useful, but needs a new API query.
3. Remove the day chips. Smallest, but loses the intent the home page asks for.

## Design
- "Find courts" adds `date=YYYY-MM-DD` to `/venues` for every chip, including Today, alongside `q`. The date is the viewer's local calendar date, matching the chip labels, computed with calendar-day arithmetic (not by adding 24-hour blocks). Today is carried too because the viewer and the venue may be on different dates.
- `/venues` keeps the parameter through search, filter and page changes, and adds it to each venue card link.
- `/venues/[slug]?date=` opens the venue details page. Pressing "Book a court" starts with that date selected. Today `?date=` jumps straight into booking; only `resume=1` should still do that.
- A new `date` or `resume` URL on the same venue (including back and forward) updates the selected day and mode. Picking a day inside the flow is not reset by this. A restored selection must match both the venue and the date.
- A date that is invalid, past or beyond the venue's booking horizon falls back to today.
- Card availability text on `/venues` still describes today and must say "today".

## Testing
Link building, parameter preservation, date fallback, that `resume=1` still restores the booking flow, a viewer and venue on different dates, and same-venue back and forward navigation.
