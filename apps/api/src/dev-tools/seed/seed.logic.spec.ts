import { assertLocalSeedDatabase, seedId } from './seed.logic';

describe('development seed safety', () => {
  it.each(['localhost', '127.0.0.1'])(
    'accepts explicit local host %s',
    (host) => {
      expect(
        assertLocalSeedDatabase({
          DATABASE_URL: `postgresql://user@${host}:5432/db`,
        }),
      ).toContain(host);
    },
  );
  it('refuses production before any DB access', () => {
    expect(() =>
      assertLocalSeedDatabase({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user@localhost/db',
      }),
    ).toThrow('production');
  });
  it.each([
    'postgresql://user@remote.invalid/db',
    'postgresql://user@localhost/db?host=remote.invalid',
    'postgresql:///db',
    'https://localhost/db',
    '',
  ])('refuses non-local or invalid target %s', (DATABASE_URL) => {
    expect(() => assertLocalSeedDatabase({ DATABASE_URL })).toThrow();
  });
  it('uses stable per-record UUIDs on repeated runs', () => {
    expect(seedId('venue/a/court/1')).toBe(seedId('venue/a/court/1'));
    expect(seedId('venue/a/court/1')).not.toBe(seedId('venue/a/court/2'));
    expect(seedId('venue/a/court/1')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
