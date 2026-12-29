import { describe, expect, it } from "vitest";
import { resolveDevActorId } from "@/core/services/user.service";

const id = "00000000-0000-7000-8000-000000000001";

describe("resolveDevActorId", () => {
  it("returns the id outside production", () => {
    expect(resolveDevActorId("development", id)).toBe(id);
  });

  it("ignores the id in production", () => {
    expect(resolveDevActorId("production", id)).toBeNull();
  });

  it.each([undefined, "", "1", "not-a-uuid", `${id} `])(
    "ignores %j, which is not a UUID",
    (value) => {
      expect(resolveDevActorId("development", value)).toBeNull();
    },
  );
});
