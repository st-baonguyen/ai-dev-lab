import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link } from "@/core/i18n/navigation";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function AppHeader() {
  const t = useTranslations("App");

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-8">
        <Link href="/" className="text-lg font-semibold">
          {t("name")}
        </Link>
        {/* Reads the pathname and query, which are unknown while the shell is prerendered. */}
        <Suspense
          fallback={
            <div
              aria-hidden
              className="h-9 w-56 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800"
            />
          }
        >
          <LocaleSwitcher />
        </Suspense>
      </div>
    </header>
  );
}
