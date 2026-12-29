import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { requireSuperAdmin } from "@/core/auth";
import { Skeleton } from "@/shared/components/ui/Skeleton";

export async function AdminOverview() {
  await requireSuperAdmin();
  const t = await getTranslations("Admin");

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-prose text-lg text-zinc-600 dark:text-zinc-400">
        {t("description")}
      </p>
    </>
  );
}

export function AdminOverviewSkeleton() {
  const t = useTranslations("Common");

  return (
    <div role="status" className="flex flex-col gap-4">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-7 w-full max-w-prose" />
      <span className="sr-only">{t("loading")}</span>
    </div>
  );
}
