import { prismaAdapter } from '@better-auth/prisma-adapter';
import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { captcha } from 'better-auth/plugins';
import {
  getAuthIpAddressHeader,
  getAuthRateLimitOptions,
} from '../config/rate-limit.config';
import type { PrismaClient } from '../generated/prisma/client';
import type { MailService } from '../mail/mail.service';
import { resetPasswordEmail, verificationEmail } from '../mail/templates';

type GoogleProviderConfig = {
  clientId: string;
  clientSecret: string;
};

function getTrustedOrigins(): string[] {
  return (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function getGoogleProviderConfig(): GoogleProviderConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required');
  }

  return { clientId, clientSecret };
}

/**
 * Cloudflare Turnstile bot check on email sign-in, sign-up and password reset.
 * Off unless TURNSTILE_SECRET_KEY is set, so local dev and tests need no keys.
 * The web app must have NEXT_PUBLIC_TURNSTILE_SITE_KEY set to match, or those
 * requests are rejected for a missing captcha token.
 */
export function getTurnstilePlugins(
  env: NodeJS.ProcessEnv = process.env,
): ReturnType<typeof captcha>[] {
  const secretKey = env.TURNSTILE_SECRET_KEY?.trim();

  if (!secretKey) {
    return [];
  }

  return [captcha({ provider: 'cloudflare-turnstile', secretKey })];
}

export function getAuthErrorURL(env: NodeJS.ProcessEnv = process.env): string {
  return new URL(
    '/auth/error',
    env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  ).toString();
}

export function createAuth(
  prisma: PrismaClient,
  mailService: Pick<MailService, 'send'>,
) {
  const secret = process.env.BETTER_AUTH_SECRET;

  if (!secret) {
    throw new Error('BETTER_AUTH_SECRET is required');
  }

  const google = getGoogleProviderConfig();
  const logger = new Logger('Auth');

  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
    basePath: '/api/auth',
    secret,
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
    }),
    trustedOrigins: getTrustedOrigins(),
    emailAndPassword: {
      enabled: true,
      resetPasswordTokenExpiresIn: 3600,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        try {
          const email = resetPasswordEmail({ name: user.name, url });
          const result = await mailService.send({
            to: user.email,
            ...email,
            sensitive: true,
          });
          if (result.status === 'failed')
            logger.error('Password reset email delivery failed.');
        } catch {
          logger.error('Password reset email delivery failed.');
        }
      },
      onPasswordReset: async ({ user }) => {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: { emailVerified: true },
          });
        } catch {
          logger.error('Could not mark the password reset user as verified.');
        }
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        const email = verificationEmail({ name: user.name, url });
        await mailService.send({
          to: user.email,
          subject: email.subject,
          html: email.html,
          text: email.text,
        });
      },
    },
    plugins: getTurnstilePlugins(),
    socialProviders: { google },
    account: {
      accountLinking: {
        enabled: true,
        // Google verifies emails, so it can link to an existing email/password user.
        trustedProviders: ['google'],
      },
    },
    onAPIError: { errorURL: getAuthErrorURL() },
    rateLimit: getAuthRateLimitOptions(),
    advanced: {
      ipAddress: {
        // The sign-in limit is only as trustworthy as this header. Vercel
        // overwrites x-forwarded-for with the client address. Behind a proxy
        // that passes the client's header through (Next.js off Vercel) or with
        // no proxy, a client picks its own bucket; behind one that appends,
        // the header has two values and every client shares one bucket. Set
        // AUTH_IP_ADDRESS_HEADER to a header your proxy overwrites.
        ipAddressHeaders: [getAuthIpAddressHeader()],
      },
    },
  });
}

export { getGoogleProviderConfig };
