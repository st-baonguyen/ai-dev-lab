import { describe, expect, it } from "vitest";
import { otherTopicNames, topicName } from "@/shared/utils/topic-name";

const topic = { nameVi: "Gia đình", nameEn: "Family", nameKo: "가족" };

describe("topicName", () => {
  it.each([
    ["vi", "Gia đình"],
    ["en", "Family"],
    ["ko", "가족"],
  ] as const)("in %s is %s", (locale, name) => {
    expect(topicName(topic, locale)).toBe(name);
  });
});

describe("otherTopicNames", () => {
  it("lists the names in the other languages", () => {
    expect(otherTopicNames(topic, "en")).toEqual(["Gia đình", "가족"]);
  });

  it("leaves out a name that reads the same", () => {
    const topik = { nameVi: "TOPIK", nameEn: "TOPIK", nameKo: "토픽" };

    expect(otherTopicNames(topik, "vi")).toEqual(["토픽"]);
  });
});
