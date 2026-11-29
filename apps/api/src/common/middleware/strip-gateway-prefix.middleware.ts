import type { NextFunction, Request, Response } from 'express';

const GATEWAY_PREFIX = '/api/backend';

/**
 * Removes the `/api/backend` gateway prefix from the request URL.
 *
 * The web app reaches this API through `/api/backend/*`. Locally and in
 * Docker, Next.js strips the prefix before proxying. On Vercel the prefix
 * can arrive intact (browser calls and the cron job both returned 404 for
 * every route), so the API removes it itself. URLs without the prefix pass
 * through unchanged.
 *
 * @param {Request}      req  The incoming request; `url` is rewritten in place.
 * @param {Response}     _res The response (unused).
 * @param {NextFunction} next Continues the middleware chain.
 * @returns {void}
 */
export function stripGatewayPrefix(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const { url } = req;

  if (url.startsWith(GATEWAY_PREFIX)) {
    const rest = url.slice(GATEWAY_PREFIX.length);

    if (rest === '' || rest.startsWith('/') || rest.startsWith('?')) {
      req.url = rest.startsWith('/') ? rest : `/${rest}`;
    }
  }

  next();
}
