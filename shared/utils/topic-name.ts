import type { Locale } from "next-intl";
import type { TopicNames } from "@/shared/types/topic";

const NAME_FIELD = {
  vi: "nameVi",
  en: "nameEn",
  ko: "nameKo",
} as const satisfies Record<Locale, keyof TopicNames>;

export function topicName(topic: TopicNames, locale: Locale): string {
  return topic[NAME_FIELD[locale]];
}

export function otherTopicNames(topic: TopicNames, locale: Locale): string[] {
  const shown = topicName(topic, locale);
  const others = Object.values(NAME_FIELD).map((field) => topic[field]);
  return [...new Set(others)].filter((name) => name !== shown);
}
