import { createTranslator, type Messages, type NamespaceKeys } from "next-intl";
import type { NestedKeyOf } from "next-intl";
import messages from "@/core/i18n/messages/vi.json";

// `next-intl/server` only works in Server Components. Use it in a test as
// vi.mock("next-intl/server", () => import("@/tests/support/intl-server")).
export async function getTranslations(
  namespace: NamespaceKeys<Messages, NestedKeyOf<Messages>>,
) {
  return createTranslator({ locale: "vi", messages, namespace });
}
