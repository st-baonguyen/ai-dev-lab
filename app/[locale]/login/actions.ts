'use server';

import { hasLocale, type Locale } from 'next-intl';
import { headers } from 'next/headers';
import { redirect as redirectToUrl } from 'next/navigation';
import { getAuth } from '@/core/auth';
import { toActionFailure } from '@/core/http/errors';
import { getPathname, redirect } from '@/core/i18n/navigation';
import { routing } from '@/core/i18n/routing';
import type { ActionResult } from '@/shared/types/api';

function toLocale(value: unknown): Locale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

export async function signIn(localeInput: string): Promise<ActionResult> {
  const locale = toLocale(localeInput);
  let googleUrl: string;
  try {
    const { url } = await getAuth().api.signInSocial({
      headers: await headers(),
      body: {
        provider: 'google',
        callbackURL: getPathname({ href: '/', locale }),
        errorCallbackURL: getPathname({ href: '/login', locale }),
      },
    });
    if (!url) throw new Error('Better Auth returned no Google URL.');
    googleUrl = url;
  } catch (err) {
    return toActionFailure(err, 'signIn');
  }
  return redirectToUrl(googleUrl);
}

export async function signOut(localeInput: string): Promise<ActionResult> {
  try {
    await getAuth().api.signOut({ headers: await headers() });
  } catch (err) {
    return toActionFailure(err, 'signOut');
  }
  return redirect({ href: '/', locale: toLocale(localeInput) });
}
