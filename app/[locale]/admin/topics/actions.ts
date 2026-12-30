'use server';

import { refresh } from 'next/cache';
import { getCurrentUser } from '@/core/auth';
import { UnauthenticatedError } from '@/core/errors';
import { toActionFailure } from '@/core/http/errors';
import { deleteTopic } from '@/core/services/topic.service';
import type { ActionResult } from '@/shared/types/api';
import { idSchema } from '@/shared/validators/common';

export async function deleteTopicAction(id: unknown): Promise<ActionResult> {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    await deleteTopic(idSchema.parse(id), actor);
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return toActionFailure(err, 'deleteTopicAction');
  }
}
