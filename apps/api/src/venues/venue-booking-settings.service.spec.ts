import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { jest } from '@jest/globals';
import { AuthorizationService } from '../authorization/authorization.service';
import {
  DEFAULT_VENUE_BOOKING_SETTINGS,
  formatHhMm,
  WEEKDAY_KEYS,
  validateBookingSettings,
  weeklyWindowsToRows,
} from '../court-book/booking-rules';
import { VenuesRepository } from './venues.repository';
import { VenueBookingSettingsRepository } from './venue-booking-settings.repository';
import { VenueBookingSettingsService } from './venue-booking-settings.service';
import { settingsBody } from './venue-booking-settings.test-support';

const activity = { resolveActor: jest.fn<() => Promise<unknown>>() };

describe('VenueBookingSettingsService', () => {
  const venues = { findById: jest.fn<VenuesRepository['findById']>() };
  const records = {
    findByVenueId: jest.fn<VenueBookingSettingsRepository['findByVenueId']>(),
    replace: jest.fn<VenueBookingSettingsRepository['replace']>(),
    deleteByVenueId:
      jest.fn<VenueBookingSettingsRepository['deleteByVenueId']>(),
  };
  const auth = {
    assertCanManageVenue:
      jest.fn<AuthorizationService['assertCanManageVenue']>(),
  };
  const service = new VenueBookingSettingsService(
    venues as unknown as VenuesRepository,
    records as unknown as VenueBookingSettingsRepository,
    auth as unknown as AuthorizationService,
    activity as never,
  );
  beforeEach(() => {
    jest.resetAllMocks();
    activity.resolveActor.mockResolvedValue({
      userId: 'user-1',
      name: 'Owner',
      email: null,
      role: 'OWNER',
    });
    venues.findById.mockResolvedValue({
      id: 'venue',
      tenantId: 'tenant',
      timezone: 'Asia/Manila',
    } as Awaited<ReturnType<VenuesRepository['findById']>>);
    records.findByVenueId.mockResolvedValue(null);
  });
  it('returns the single code defaults without creating rows', async () => {
    const result = await service.get('user-1', 'venue');
    expect(auth.assertCanManageVenue).toHaveBeenCalledWith(
      'user-1',
      'tenant',
      'venue',
    );
    expect(result).toMatchObject({
      isDefault: true,
      minDurationHours: DEFAULT_VENUE_BOOKING_SETTINGS.minDurationHours,
      maxDurationHours: DEFAULT_VENUE_BOOKING_SETTINGS.maxDurationHours,
      horizonDays: DEFAULT_VENUE_BOOKING_SETTINGS.horizonDays,
      startAlignment: DEFAULT_VENUE_BOOKING_SETTINGS.startAlignment,
    });
    for (const day of WEEKDAY_KEYS) {
      const window = DEFAULT_VENUE_BOOKING_SETTINGS.weeklyWindows[day]!;
      expect(result.weeklyHours[day]).toEqual({
        opensAt: formatHhMm(window.opensAtMinute),
        closesAt: formatHhMm(window.closesAtMinute),
      });
    }
    expect(records.replace).not.toHaveBeenCalled();
  });
  it('does not return settings to a caller who cannot manage the venue', async () => {
    auth.assertCanManageVenue.mockRejectedValue(new ForbiddenException());
    await expect(service.get('other-tenant-user', 'venue')).rejects.toThrow(
      ForbiddenException,
    );
    expect(records.findByVenueId).not.toHaveBeenCalled();
  });
  it.each(['put', 'remove'] as const)(
    'checks missing venue before authorization for %s',
    async (operation) => {
      venues.findById.mockResolvedValue(null);
      const result =
        operation === 'put'
          ? service.put('actor', 'missing', settingsBody())
          : service.remove('actor', 'missing');
      await expect(result).rejects.toBeInstanceOf(NotFoundException);
      expect(auth.assertCanManageVenue).not.toHaveBeenCalled();
    },
  );
  it('rejects spill overlap with the pure validator message before writing', async () => {
    const body = settingsBody();
    body.weeklyHours.sunday = { opensAt: '02:00', closesAt: '12:00' };
    const message = validateBookingSettings({
      ...DEFAULT_VENUE_BOOKING_SETTINGS,
      weeklyWindows: {
        ...DEFAULT_VENUE_BOOKING_SETTINGS.weeklyWindows,
        saturday: { opensAtMinute: 360, closesAtMinute: 180 },
        sunday: { opensAtMinute: 120, closesAtMinute: 720 },
      },
    });
    await expect(service.put('actor', 'venue', body)).rejects.toThrow(
      new BadRequestException(message!),
    );
    expect(records.replace).not.toHaveBeenCalled();
  });
  it('saves a 24-hour day as an explicit all-day window and returns the flag', async () => {
    const body = settingsBody();
    body.weeklyHours.monday = {
      opensAt: '06:30',
      closesAt: '22:00',
      isOpen24Hours: true,
    };
    records.replace.mockImplementation((_venueId, rules) =>
      Promise.resolve({
        ...rules,
        openingHours: weeklyWindowsToRows(rules.weeklyWindows),
      }),
    );
    const result = await service.put('actor', 'venue', body);
    const [, savedRules] = records.replace.mock.calls[0];
    expect(savedRules.weeklyWindows.monday).toEqual({
      opensAtMinute: 0,
      closesAtMinute: 0,
      isOpen24Hours: true,
    });
    expect(result.weeklyHours.monday).toEqual({
      opensAt: '00:00',
      closesAt: '00:00',
      isOpen24Hours: true,
    });
  });
  it('rejects equal opening and closing times without the 24-hour flag', async () => {
    const body = settingsBody();
    body.weeklyHours.monday = { opensAt: '08:00', closesAt: '08:00' };
    await expect(service.put('actor', 'venue', body)).rejects.toThrow(
      new BadRequestException(
        "monday's opening and closing times must be different",
      ),
    );
    expect(records.replace).not.toHaveBeenCalled();
  });
  it('preserves the saved opening time when resaving a legacy 24-hour window', async () => {
    const body = settingsBody();
    records.findByVenueId.mockResolvedValue({
      minDurationHours: body.minDurationHours,
      maxDurationHours: body.maxDurationHours,
      horizonDays: body.horizonDays,
      startAlignment: body.startAlignment,
      openingHours: [
        { weekday: 'MONDAY', opensAtMinute: 360, closesAtMinute: 360 },
      ],
    });
    records.replace.mockImplementation((_venueId, rules) =>
      Promise.resolve({
        ...rules,
        openingHours: weeklyWindowsToRows(rules.weeklyWindows),
      }),
    );
    const saved = await service.get('actor', 'venue');
    const result = await service.put('actor', 'venue', saved);
    expect(result.weeklyHours.monday).toEqual({
      opensAt: '06:00',
      closesAt: '06:00',
      isOpen24Hours: true,
    });
  });
  it('authorizes deletion using persisted tenant and venue scope', async () => {
    await service.remove('actor', 'venue');
    expect(auth.assertCanManageVenue).toHaveBeenCalledWith(
      'actor',
      'tenant',
      'venue',
    );
    expect(records.deleteByVenueId).toHaveBeenCalledWith(
      'venue',
      expect.objectContaining({ userId: 'user-1' }),
      expect.any(Function),
    );
  });
});
