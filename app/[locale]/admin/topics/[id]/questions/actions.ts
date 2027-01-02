'use server';

import { refresh } from 'next/cache';
import { getCurrentUser } from '@/core/auth';
import { UnauthenticatedError } from '@/core/errors';
import { toActionFailure } from '@/core/http/errors';
import { createQuestion } from '@/core/services/question.service';
import type { ActionResult } from '@/shared/types/api';
import { idSchema } from '@/shared/validators/common';
import { questionSchema } from '@/shared/validators/question';

export async function createQuestionAction(
  topicId: unknown,
  values: unknown,
): Promise<ActionResult> {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    await createQuestion(
      idSchema.parse(topicId),
      questionSchema.parse(values),
      actor,
    );
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return toActionFailure(err, 'createQuestionAction');
  }
}
