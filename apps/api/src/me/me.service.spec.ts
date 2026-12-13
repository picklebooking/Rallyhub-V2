import { jest } from '@jest/globals';
import { AuthorizationRepository } from '../authorization/authorization.repository';
import { ReservationsService } from '../reservations/reservations.service';
import { MeService } from './me.service';

describe('MeService platform access', () => {
  it.each([true, false])(
    'reports database platform-admin value %s for the session user',
    async (value) => {
      const isPlatformAdmin = jest
        .fn<(userId: string) => Promise<boolean>>()
        .mockResolvedValue(value);
      const service = new MeService(
        { isPlatformAdmin } as unknown as AuthorizationRepository,
        {} as ReservationsService,
      );
      await expect(service.platformAccess('session-user')).resolves.toEqual({
        isPlatformAdmin: value,
      });
      expect(isPlatformAdmin).toHaveBeenCalledTimes(1);
      expect(isPlatformAdmin).toHaveBeenCalledWith('session-user');
    },
  );

  it('reads current access again instead of caching an earlier grant', async () => {
    const isPlatformAdmin = jest
      .fn<(userId: string) => Promise<boolean>>()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const service = new MeService(
      { isPlatformAdmin } as unknown as AuthorizationRepository,
      {} as ReservationsService,
    );
    await expect(service.platformAccess('session-user')).resolves.toEqual({
      isPlatformAdmin: true,
    });
    await expect(service.platformAccess('session-user')).resolves.toEqual({
      isPlatformAdmin: false,
    });
    expect(isPlatformAdmin.mock.calls).toEqual([
      ['session-user'],
      ['session-user'],
    ]);
  });
});
