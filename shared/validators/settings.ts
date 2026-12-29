import { z } from "zod";

export const TEST_TIME_LIMIT_MINUTES = { min: 1, max: 300 } as const;

export const testTimeLimitSchema = z.object({
  testTimeLimitMinutes: z
    .int()
    .min(TEST_TIME_LIMIT_MINUTES.min)
    .max(TEST_TIME_LIMIT_MINUTES.max)
    .nullable(),
});

export type TestTimeLimitInput = z.infer<typeof testTimeLimitSchema>;
