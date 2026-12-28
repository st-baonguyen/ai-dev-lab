import { describe, expect, it } from "vitest";
import en from "@/core/i18n/messages/en.json";
import ko from "@/core/i18n/messages/ko.json";
import vi from "@/core/i18n/messages/vi.json";

type Messages = { [key: string]: string | Messages };

function flatten(messages: Messages, prefix = ""): Map<string, string> {
  const flat = new Map<string, string>();
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      flat.set(path, value);
    } else {
      for (const [childPath, text] of flatten(value, path)) {
        flat.set(childPath, text);
      }
    }
  }
  return flat;
}

// "{count, plural, …}" and "<strong>{name}</strong>" → ["<strong>", "count", "name"]
function argumentNames(text: string): string[] {
  const names = [...text.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((m) => m[1]);
  const tags = [...text.matchAll(/<(\w+)>/g)].map((m) => m[0]);
  return [...new Set([...names, ...tags])].sort();
}

const reference = flatten(vi);

describe.each([
  ["vi", flatten(vi)],
  ["en", flatten(en)],
  ["ko", flatten(ko)],
])("%s messages", (_locale, messages) => {
  it("has the same keys as vi", () => {
    expect([...messages.keys()].sort()).toEqual([...reference.keys()].sort());
  });

  it("has no empty text", () => {
    const empty = [...messages].filter(([, text]) => text.trim() === "");
    expect(empty).toEqual([]);
  });

  it("uses the same arguments and tags as vi", () => {
    for (const [key, text] of messages) {
      expect(argumentNames(text), key).toEqual(
        argumentNames(reference.get(key) ?? ""),
      );
    }
  });
});
