import { z } from 'zod';

/** Largest value of a Postgres `int4` column (Prisma `Int`). */
const MAX_INT4 = 2_147_483_647;
const MAX_PAGE_SIZE = 100;

export const idSchema = z.uuid();

export const paginationSchema = z.object({
  // Bounded because the page number becomes a row offset: a larger one fails as a 500, not a 400.
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(Math.floor(MAX_INT4 / MAX_PAGE_SIZE))
    .default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
});
