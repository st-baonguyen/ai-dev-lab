import type messages from "./messages/vi.json";
import type { routing } from "./routing";

// Makes `t("…")` reject keys that do not exist and types the locale as "vi" | "en" | "ko".
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
