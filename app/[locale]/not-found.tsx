import { useTranslations } from "next-intl";
import { Link } from "@/core/i18n/navigation";
import { buttonClasses } from "@/shared/components/ui/Button";

export default function NotFoundPage() {
  const t = useTranslations("NotFound");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="text-black/60 dark:text-white/60">{t("description")}</p>
      <Link href="/" className={buttonClasses("primary")}>
        {t("home")}
      </Link>
    </main>
  );
}
