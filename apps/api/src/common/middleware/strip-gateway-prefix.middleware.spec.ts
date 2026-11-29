import type { NextFunction, Request, Response } from 'express';
import { stripGatewayPrefix } from './strip-gateway-prefix.middleware';

function run(url: string): { url: string; nextCalled: boolean } {
  const req = { url } as Request;
  let nextCalled = false;
  const next: NextFunction = () => {
    nextCalled = true;
  };
  stripGatewayPrefix(req, {} as Response, next);
  return { url: req.url, nextCalled };
}

describe('stripGatewayPrefix', () => {
  it('removes the /api/backend prefix and keeps path and query', () => {
    expect(run('/api/backend/v1/public/venues?page=2')).toEqual({
      url: '/v1/public/venues?page=2',
      nextCalled: true,
    });
  });

  it('handles unversioned routes', () => {
    expect(run('/api/backend/users/me').url).toBe('/users/me');
  });

  it('maps the bare prefix to the root path', () => {
    expect(run('/api/backend').url).toBe('/');
    expect(run('/api/backend?x=1').url).toBe('/?x=1');
  });

  it.each([
    '/v1/public/venues',
    '/api/auth/get-session',
    '/users/me',
    '/api/backendx/foo',
    '/x/api/backend/foo',
  ])('leaves %s untouched', (url) => {
    expect(run(url)).toEqual({ url, nextCalled: true });
  });
});
