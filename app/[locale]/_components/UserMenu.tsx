import { getTranslations } from "next-intl/server";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/core/auth";
import { Link } from "@/core/i18n/navigation";
import { UserRole } from "@/generated/prisma/browser";
import { buttonClasses } from "@/shared/components/ui/Button";
import type { CurrentUser } from "@/shared/types/user";
import { SignOutButton } from "./SignOutButton";

export async function UserMenu() {
  const t = await getTranslations("UserMenu");

  let user: CurrentUser | null;
  try {
    user = await getCurrentUser();
  } catch (err) {
    unstable_rethrow(err);
    console.error("[UserMenu]", err);
    return null;
  }

  if (!user) {
    return (
      <Link href="/login" className={buttonClasses("secondary")}>
        {t("signIn")}
      </Link>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      {user.role === UserRole.SUPER_ADMIN && (
        <Link href="/admin" className={buttonClasses("ghost", "shrink-0")}>
          {t("admin")}
        </Link>
      )}
      <span className="max-w-40 truncate text-sm font-medium">{user.name}</span>
      <SignOutButton />
    </div>
  );
}
