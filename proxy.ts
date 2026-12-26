import createMiddleware from "next-intl/middleware";
import { hasLocale } from "next-intl";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "@/core/i18n/routing";

const handleI18nRouting = createMiddleware(routing);

// Every file served from outside `app/[locale]`: `public/` and metadata files such as `robots.txt`.
// A file missing here answers 404.
export const STATIC_FILES: readonly string[] = ["/favicon.ico"];

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (pathname.includes(".")) {
    const isKnown =
      STATIC_FILES.includes(pathname) ||
      hasLocale(routing.locales, pathname.split("/")[1]);
    // Stop here: `app/[locale]` would take the name for a locale, and Next.js would store one 404
    // page on disk for each made-up URL.
    return isKnown
      ? NextResponse.next()
      : new NextResponse("Not Found", {
          status: 404,
          headers: { "Cache-Control": "no-store" },
        });
  }

  // A URL without a locale goes to the remembered language, else to the default one, never to the
  // browser's. next-intl's `localeDetection: false` would ignore the cookie as well.
  const headers = new Headers(request.headers);
  headers.set("accept-language", routing.defaultLocale);
  return handleI18nRouting(new NextRequest(request, { headers }));
}

export const config = {
  // Everything except the API and Next.js internals. The slash matters: `/apix` is not the API.
  matcher: "/((?!api/|_next/).*)",
};
