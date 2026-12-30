import { z } from "zod";

export const TOPIC_NAME_MAX_LENGTH = 100;
export const MAX_PER_SET = { min: 1, max: 100, default: 10 } as const;

const nameSchema = z
  .string()
  .trim()
  .normalize()
  .min(1)
  .max(TOPIC_NAME_MAX_LENGTH);

export const topicSchema = z.object({
  nameVi: nameSchema,
  nameEn: nameSchema,
  nameKo: nameSchema,
  maxPerSet: z.int().min(MAX_PER_SET.min).max(MAX_PER_SET.max),
});

export type TopicInput = z.infer<typeof topicSchema>;
