"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/core/auth";
import { UnauthenticatedError } from "@/core/errors";
import { toActionFailure } from "@/core/http/errors";
import { updateTestTimeLimit } from "@/core/services/settings.service";
import type { ActionResult } from "@/shared/types/api";
import { testTimeLimitSchema } from "@/shared/validators/settings";

export async function updateTestTimeLimitAction(
  values: unknown,
): Promise<ActionResult> {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    await updateTestTimeLimit(testTimeLimitSchema.parse(values), actor);
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return toActionFailure(err, "updateTestTimeLimitAction");
  }
}
