import 'server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { getSessionCookie } from 'better-auth/cookies';
import { nextCookies } from 'better-auth/next-js';
import { getLocale } from 'next-intl/server';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { z } from 'zod';
import prisma from '@/core/db/prisma';
import { redirect } from '@/core/i18n/navigation';
import { getUser, resolveDevActorId } from '@/core/services/user.service';
import { UserRole } from '@/generated/prisma/browser';
import type { CurrentUser } from '@/shared/types/user';

const SESSION_SECONDS = 60 * 60 * 24 * 30;

const authEnvSchema = z.object({
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
});

function readAuthEnv() {
  const parsed = authEnvSchema.safeParse(process.env);
  if (parsed.success) return parsed.data;
  const names = new Set(parsed.error.issues.map((issue) => issue.path[0]));
  throw new Error(
    `Missing or invalid environment variables: ${[...names].join(', ')}.`,
  );
}

function createAuth() {
  const env = readAuthEnv();
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: Object.values(UserRole),
          defaultValue: UserRole.USER,
          input: false,
        },
      },
    },
    session: { expiresIn: SESSION_SECONDS, disableSessionRefresh: true },
    account: { updateAccountOnSignIn: false },
    advanced: { database: { generateId: false } },
    databaseHooks: {
      account: {
        create: {
          before: async (account) => ({
            data: {
              ...account,
              accessToken: null,
              refreshToken: null,
              idToken: null,
            },
          }),
        },
      },
    },
    onAPIError: { errorURL: '/login' },
    plugins: [nextCookies()],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth(): ReturnType<typeof createAuth> {
  auth ??= createAuth();
  return auth;
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const requestHeaders = await headers();

  const devActorId = resolveDevActorId(
    process.env.NODE_ENV,
    process.env.DEV_ACTOR_ID,
  );
  if (devActorId) return getUser(devActorId);

  if (!getSessionCookie(requestHeaders)) return null;
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, name, role } = session.user;
  return { id, name, role };
});

export async function requireSuperAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) return redirect({ href: '/login', locale: await getLocale() });
  if (user.role !== UserRole.SUPER_ADMIN) notFound();
  return user;
}
