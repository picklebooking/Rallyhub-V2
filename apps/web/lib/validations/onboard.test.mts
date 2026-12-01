import assert from "node:assert/strict"
import test from "node:test"
import {
  apiMessageField,
  eveningStartHours,
  hourLabel,
  hourToTime,
  onboardDefaults,
  onboardSchema,
  PAYMONGO_AVAILABLE,
  qrFileProblem,
  slugFromName,
  slugProblem,
  toRedeemRequest,
  WEEKDAYS,
  type OnboardValues,
} from "./onboard.ts"

const valid: OnboardValues = {
  ...onboardDefaults,
  venue: {
    ...onboardDefaults.venue,
    businessName: "Baseline Sports Inc.",
    venueName: "The Baseline Club",
    slug: "the-baseline-club",
    courtSetting: "INDOOR",
  },
  review: { termsAccepted: true },
  rates: { ...onboardDefaults.rates, hourlyRate: "300" },
}

function withVenue(patch: Partial<OnboardValues["venue"]>): OnboardValues {
  return { ...valid, venue: { ...valid.venue, ...patch } }
}
function withCourts(patch: Partial<OnboardValues["courts"]>): OnboardValues {
  return { ...valid, courts: { ...valid.courts, ...patch } }
}
function withRates(patch: Partial<OnboardValues["rates"]>): OnboardValues {
  return { ...valid, rates: { ...valid.rates, ...patch } }
}
function issuePaths(values: OnboardValues): string[] {
  const result = onboardSchema.safeParse(values)
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."))
}

test("slug problems mirror the API rules", () => {
  assert.equal(slugProblem("the-baseline-club"), null)
  assert.equal(slugProblem("ab"), "Use at least 3 characters.")
  assert.match(slugProblem("a".repeat(64)) ?? "", /63/)
  for (const bad of ["Upper", "has space", "-lead", "trail-", "under_score"])
    assert.ok(slugProblem(bad), bad)
  assert.match(slugProblem("two--hyphens") ?? "", /two hyphens/)
})

test("slugFromName produces a valid slug when it can", () => {
  assert.equal(slugFromName("The Baseline Club"), "the-baseline-club")
  assert.equal(slugFromName("  Café   Pickleball!! "), "cafe-pickleball")
  assert.equal(slugFromName("---"), "")
  const long = slugFromName("x".repeat(100))
  assert.equal(long.length, 63)
  assert.equal(slugProblem(slugFromName("Cebu / Mandaue Courts #2")), null)
})

test("defaults start with no invented prices and sensible hours", () => {
  assert.equal(onboardDefaults.rates.hourlyRate, "")
  assert.equal(onboardDefaults.rates.eveningRate, "")
  assert.equal(onboardDefaults.rates.eveningEnabled, false)
  assert.equal(onboardDefaults.rates.eveningStartsAtMinute, 1020)
  assert.deepEqual(onboardDefaults.courts, {
    courtCount: 1,
    opensAt: 6,
    closesAt: 22,
    operatingDays: [...WEEKDAYS],
  })
  // Nothing is guessed for the court setting or terms: the owner has to choose.
  assert.equal(onboardDefaults.venue.courtSetting, null)
  assert.equal(onboardDefaults.review.termsAccepted, false)
  assert.equal(onboardDefaults.payment.mode, "MANUAL_QR")
  assert.equal(onboardDefaults.venue.timezone, "Asia/Manila")
  // The empty rate is the only thing standing between the defaults and a valid form.
  assert.deepEqual(issuePaths({ ...valid, rates: onboardDefaults.rates }), [
    "rates.hourlyRate",
  ])
})

test("the venue step requires names and a valid slug", () => {
  assert.deepEqual(issuePaths(valid), [])
  assert.deepEqual(issuePaths(withVenue({ businessName: " " })), [
    "venue.businessName",
  ])
  assert.deepEqual(issuePaths(withVenue({ venueName: "x" })), [
    "venue.venueName",
  ])
  assert.deepEqual(issuePaths(withVenue({ slug: "Bad Slug" })), ["venue.slug"])
  assert.deepEqual(issuePaths(withVenue({ businessName: "x".repeat(81) })), [
    "venue.businessName",
  ])
})

test("the courts step keeps 1 to 12 courts and closing after opening", () => {
  assert.deepEqual(issuePaths(withCourts({ courtCount: 0 })), [
    "courts.courtCount",
  ])
  assert.deepEqual(issuePaths(withCourts({ courtCount: 13 })), [
    "courts.courtCount",
  ])
  assert.deepEqual(issuePaths(withCourts({ opensAt: 10, closesAt: 10 })), [
    "courts.closesAt",
  ])
  assert.deepEqual(issuePaths(withCourts({ opensAt: 0, closesAt: 24 })), [])
})

test("hours step checks still run when a later step is invalid", () => {
  // trigger("courts") must surface this even though the rate is still empty.
  const paths = issuePaths({
    ...withCourts({ opensAt: 20, closesAt: 8 }),
    rates: onboardDefaults.rates,
  })
  assert.ok(paths.includes("courts.closesAt"), paths.join())
})

test("rates: standard rate required, evening rate only when switched on", () => {
  for (const bad of ["", "0", "-5", "abc", "12.345", "1e3"])
    assert.deepEqual(
      issuePaths(withRates({ hourlyRate: bad })),
      ["rates.hourlyRate"],
      bad
    )
  assert.deepEqual(issuePaths(withRates({ eveningRate: "nonsense" })), [])
  assert.deepEqual(issuePaths(withRates({ eveningEnabled: true })), [
    "rates.eveningRate",
  ])
  assert.deepEqual(
    issuePaths(withRates({ eveningEnabled: true, eveningRate: "450.5" })),
    []
  )
})

test("the evening start must fall inside the opening hours", () => {
  const evening = { eveningEnabled: true, eveningRate: "450" }
  assert.deepEqual(
    issuePaths(withRates({ ...evening, eveningStartsAtMinute: 6 * 60 })),
    ["rates.eveningStartsAtMinute"]
  )
  assert.deepEqual(
    issuePaths(withRates({ ...evening, eveningStartsAtMinute: 22 * 60 })),
    ["rates.eveningStartsAtMinute"]
  )
  assert.deepEqual(
    issuePaths(withRates({ ...evening, eveningStartsAtMinute: 21 * 60 })),
    []
  )
  // Ignored while the evening rate is off.
  assert.deepEqual(issuePaths(withRates({ eveningStartsAtMinute: 0 })), [])
  assert.deepEqual(eveningStartHours(6, 10), [7, 8, 9])
  assert.deepEqual(eveningStartHours(22, 23), [])
})

test("the QR image follows the payment settings upload rules", () => {
  const png = new File([new Uint8Array(10)], "qr.png", { type: "image/png" })
  assert.equal(qrFileProblem(png), null)
  assert.match(
    qrFileProblem(new File(["x"], "qr.gif", { type: "image/gif" })) ?? "",
    /JPEG, PNG or WebP/
  )
  assert.match(
    qrFileProblem(new File([], "qr.png", { type: "image/png" })) ?? "",
    /5 MB/
  )
  const huge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "qr.png", {
    type: "image/png",
  })
  assert.match(qrFileProblem(huge) ?? "", /5 MB/)
  assert.deepEqual(
    issuePaths({ ...valid, payment: { mode: "MANUAL_QR", qrFile: huge } }),
    ["payment.qrFile"]
  )
  assert.deepEqual(
    issuePaths({ ...valid, payment: { mode: "MANUAL_QR", qrFile: png } }),
    []
  )
})

test("hour helpers format times and midnight", () => {
  assert.equal(hourToTime(6), "06:00")
  assert.equal(hourToTime(22), "22:00")
  assert.equal(hourToTime(24), "00:00")
  assert.equal(hourLabel(0), "12:00 AM")
  assert.equal(hourLabel(12), "12:00 PM")
  assert.equal(hourLabel(17), "5:00 PM")
  assert.match(hourLabel(24), /midnight/)
})

test("redeem request trims, includes the token and omits empty optionals", () => {
  const body = toRedeemRequest(
    "tok",
    withVenue({ venueName: "  The Baseline Club ", city: "", phone: "" })
  )
  assert.deepEqual(body, {
    token: "tok",
    businessName: "Baseline Sports Inc.",
    venueName: "The Baseline Club",
    slug: "the-baseline-club",
    timezone: "Asia/Manila",
    courtSetting: "INDOOR",
    termsAccepted: true,
    operatingDays: [...WEEKDAYS],
    courtCount: 1,
    hours: { opensAt: "06:00", closesAt: "22:00" },
    rates: { hourlyRate: "300.00", eveningRate: null },
    paymentMode: "MANUAL_QR",
  })
  const full = toRedeemRequest(
    "tok",
    withVenue({ city: "Cebu City", phone: "0917 000 0000" })
  )
  assert.equal(full.city, "Cebu City")
  assert.equal(full.phone, "0917 000 0000")
})

test("redeem request sends money as strings and midnight as 00:00", () => {
  const body = toRedeemRequest("tok", {
    ...valid,
    courts: { ...valid.courts, courtCount: 4, opensAt: 5, closesAt: 24 },
    rates: {
      hourlyRate: "299.5",
      eveningEnabled: true,
      eveningRate: " 450 ",
      eveningStartsAtMinute: 18 * 60,
    },
    payment: { mode: "PAYMONGO", qrFile: null },
  })
  assert.equal(body.courtCount, 4)
  assert.deepEqual(body.hours, { opensAt: "05:00", closesAt: "00:00" })
  assert.deepEqual(body.rates, {
    hourlyRate: "299.50",
    eveningRate: "450.00",
    eveningStartsAtMinute: 1080,
  })
  // PayMongo is not live yet, so the request always says MANUAL_QR.
  assert.equal(body.paymentMode, PAYMONGO_AVAILABLE ? "PAYMONGO" : "MANUAL_QR")
  assert.equal("qrFile" in body, false)
})

test("redeem request carries the details step, pin, days and only the terms flag", () => {
  const body = toRedeemRequest("tok", {
    ...valid,
    venue: { ...valid.venue, amenities: ["Parking", "Cafe"] },
    details: {
      ...valid.details,
      description: " A friendly club ",
      address: "12 Example Street",
      facebookUrl: "facebook.com/club",
      latitude: 10.3157,
      longitude: 123.8854,
    },
    courts: { ...valid.courts, operatingDays: ["SUNDAY", "MONDAY"] },
  })
  assert.deepEqual(body.amenities, ["Parking", "Cafe"])
  assert.equal(body.description, "A friendly club")
  assert.equal(body.address, "12 Example Street")
  assert.equal("email" in body, false)
  assert.equal(body.facebookUrl, "facebook.com/club")
  assert.equal("instagramUrl" in body, false)
  assert.equal(body.latitude, 10.3157)
  assert.equal(body.longitude, 123.8854)
  // Weekday order, regardless of click order.
  assert.deepEqual(body.operatingDays, ["MONDAY", "SUNDAY"])
  assert.equal(body.termsAccepted, true)
  assert.equal("termsAcceptedAt" in body, false)
  assert.equal("termsVersion" in body, false)
})

test("new fields validate: setting, days, terms and links", () => {
  assert.ok(
    issuePaths({
      ...valid,
      venue: { ...valid.venue, courtSetting: null },
    }).includes("venue.courtSetting")
  )
  assert.ok(
    issuePaths(withCourts({ operatingDays: [] })).includes(
      "courts.operatingDays"
    )
  )
  assert.ok(
    issuePaths({ ...valid, review: { termsAccepted: false } }).includes(
      "review.termsAccepted"
    )
  )
  const details = (patch: Partial<OnboardValues["details"]>) => ({
    ...valid,
    details: { ...valid.details, ...patch },
  })
  assert.ok(
    issuePaths(details({ facebookUrl: "face book" })).includes(
      "details.facebookUrl"
    )
  )
  assert.ok(
    issuePaths(details({ description: "x".repeat(501) })).includes(
      "details.description"
    )
  )
  assert.deepEqual(
    issuePaths(details({ facebookUrl: "", description: "" })),
    []
  )
})

test("API messages for the new fields map to their steps", () => {
  const cases: Array<[string, string, string | undefined]> = [
    [
      "Court setting must be INDOOR, OUTDOOR or BOTH.",
      "venue",
      "venue.courtSetting",
    ],
    [
      "Each amenity must be 40 characters or fewer.",
      "venue",
      "venue.amenities",
    ],
    ["Choose no more than 20 amenities.", "venue", "venue.amenities"],
    ["Address must be 200 characters or fewer.", "details", "details.address"],
    [
      "Description must be 500 characters or fewer.",
      "details",
      "details.description",
    ],
    ["Latitude and longitude must be provided together.", "details", undefined],
    [
      "Facebook URL must be a valid HTTP or HTTPS URL.",
      "details",
      "details.facebookUrl",
    ],
    [
      "Instagram URL must be 200 characters or fewer.",
      "details",
      "details.instagramUrl",
    ],
    ["Choose at least one operating day.", "courts", "courts.operatingDays"],
    [
      "Terms agreement must be true or false.",
      "review",
      "review.termsAccepted",
    ],
  ]
  for (const [message, section, field] of cases) {
    const found = apiMessageField(message)
    assert.equal(found?.section, section, message)
    assert.equal(found?.field, field, message)
  }
})

test("a turned-off evening rate is sent as null even if a value was typed", () => {
  const body = toRedeemRequest(
    "tok",
    withRates({ eveningEnabled: false, eveningRate: "450" })
  )
  assert.deepEqual(body.rates, { hourlyRate: "300.00", eveningRate: null })
})

test("API validation messages map back to the step and field that own them", () => {
  // Exact strings from apps/api/src/owner-invites/owner-invite.rules.ts and
  // apps/api/src/venues/venue-slug.utils.ts.
  const cases: Array<[string, string, string | undefined]> = [
    [
      "Business name must be 2 to 80 characters.",
      "venue",
      "venue.businessName",
    ],
    ["Venue name must be 2 to 80 characters.", "venue", "venue.venueName"],
    ["Slug must be at least 3 characters long", "venue", "venue.slug"],
    ["Slug must be at most 63 characters long", "venue", "venue.slug"],
    [
      "Slug must contain only lowercase letters, numbers, and hyphens, and must start and end with a letter or number",
      "venue",
      "venue.slug",
    ],
    ["Slug must not contain consecutive hyphens", "venue", "venue.slug"],
    [
      '"admin" is a reserved name and cannot be used as a tenant slug',
      "venue",
      "venue.slug",
    ],
    ["Invalid venue slug.", "venue", "venue.slug"],
    ["Timezone must be a valid IANA timezone.", "venue", undefined],
    [
      "Court count must be a whole number from 1 to 12.",
      "courts",
      "courts.courtCount",
    ],
    [
      "Opening time must be HH:MM on the hour or half hour.",
      "courts",
      "courts.closesAt",
    ],
    [
      "Closing time must be HH:MM on the hour or half hour.",
      "courts",
      "courts.closesAt",
    ],
    ["Closing time must be after opening time.", "courts", "courts.closesAt"],
    [
      "Opening hours must be at least 1 hour long.",
      "courts",
      "courts.closesAt",
    ],
    [
      "monday's hours are shorter than minDurationHours",
      "courts",
      "courts.closesAt",
    ],
    [
      "monday's hours run past tuesday's opening time",
      "courts",
      "courts.closesAt",
    ],
    [
      "Hourly rate must be a positive amount with up to 2 decimal places.",
      "rates",
      "rates.hourlyRate",
    ],
    [
      "Evening rate must be a positive amount with up to 2 decimal places.",
      "rates",
      "rates.eveningRate",
    ],
    [
      "Evening start must be a minute of the day from 0 to 1439.",
      "rates",
      "rates.eveningStartsAtMinute",
    ],
    ["Payment mode must be MANUAL_QR or PAYMONGO.", "payment", undefined],
    ["PayMongo is not available yet.", "payment", undefined],
    ["That payment mode is not available yet.", "payment", undefined],
  ]
  for (const [message, section, field] of cases)
    assert.deepEqual(
      apiMessageField(message),
      field ? { section, field } : { section },
      message
    )
  for (const unknown of ["Something else", "", "toString", "Request failed."])
    assert.equal(apiMessageField(unknown), null, unknown)
})

test("reserved booking links are caught before they reach the API", () => {
  for (const reserved of [
    "app",
    "www",
    "admin",
    "api",
    "rallyhub-two",
    "sandbox",
  ])
    assert.match(slugProblem(reserved) ?? "", /reserved/, reserved)
  assert.equal(slugProblem("apps"), null)
  assert.deepEqual(issuePaths(withVenue({ slug: "admin" })), ["venue.slug"])
})
