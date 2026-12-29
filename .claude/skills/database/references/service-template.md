# Service template: core/services/post.service.ts

The three-part service for an imagined `Post` model that is not in `prisma/schema.prisma`. Types and validators it imports are in `.claude/skills/api-design/references/example-posts.md`; `Page`, `toPageMeta`, `toSkipTake` in the api-design templates; error classes in `core/errors.ts`.

`POST_PUBLISHED` is an error reason: without it the user would only read the general text of `BUSINESS_RULE`. Adding one takes a type, three messages and a test entry; see "Add a reason" in `.claude/skills/errors/references/templates.md`.

### `core/services/post.service.ts`

```ts
import "server-only";
import prisma from "@/core/db/prisma";
import { Prisma, UserRole } from "@/generated/prisma/client";
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/core/errors";
import type { Page } from "@/shared/types/api";
import type { Post, PostSummary } from "@/shared/types/post";
import type { CurrentUser } from "@/shared/types/user";
import { toPageMeta, toSkipTake } from "@/shared/utils/pagination";
import type {
  CreatePostInput,
  ListPostsQuery,
  UpdatePostInput,
} from "@/shared/validators/post";

// ─────────────────────────────────────────────────────────────────────
// PART 1 - DATA ACCESS
// - Prisma queries + mapping row → domain type
// - Not exported: callers go through the use cases in Part 3
// - No business rules; translate Prisma errors into AppErrors here
// ─────────────────────────────────────────────────────────────────────

const postSelect = {
  id: true,
  title: true,
  content: true,
  published: true,
  authorId: true,
} satisfies Prisma.PostSelect;

type PostRow = Prisma.PostGetPayload<{ select: typeof postSelect }>;

function toPost(row: PostRow): Post {
  return { ...row };
}

const SORT: Record<
  ListPostsQuery["sort"],
  Prisma.PostOrderByWithRelationInput
> = {
  id: { id: "asc" },
  "-id": { id: "desc" },
  title: { title: "asc" },
  "-title": { title: "desc" },
};

async function findPostById(id: string): Promise<Post | null> {
  const row = await prisma.post.findUnique({
    where: { id },
    select: postSelect,
  });
  return row ? toPost(row) : null;
}

async function findPosts(
  query: ListPostsQuery,
  filter: Prisma.PostWhereInput = {},
): Promise<Page<PostSummary>> {
  const where: Prisma.PostWhereInput = {
    ...filter,
    ...(query.q && { title: { contains: query.q, mode: "insensitive" } }),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.post.findMany({
      where,
      select: { id: true, title: true, published: true },
      orderBy: SORT[query.sort],
      ...toSkipTake(query),
    }),
    prisma.post.count({ where }),
  ]);
  return { data: rows, meta: toPageMeta(total, query.page, query.pageSize) };
}

async function insertPost(
  data: CreatePostInput & { authorId: string },
): Promise<Post> {
  try {
    const row = await prisma.post.create({ data, select: postSelect });
    return toPost(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2003"
    ) {
      throw new ConflictError("The author of this post no longer exists.", {
        cause: err,
      });
    }
    throw err;
  }
}

async function updatePostRow(id: string, data: UpdatePostInput): Promise<Post> {
  const row = await prisma.post.update({
    where: { id },
    data,
    select: postSelect,
  });
  return toPost(row);
}

async function deletePostRow(id: string): Promise<void> {
  await prisma.post.delete({ where: { id } });
}

// ─────────────────────────────────────────────────────────────────────
// PART 2 - BUSINESS RULES
// - Pure: same input → same output; no Prisma, no await, no React
// - Exported so they can be unit-tested
// ─────────────────────────────────────────────────────────────────────

export function canListAllPosts(actor: CurrentUser): boolean {
  // Rule: only super admins see other people's drafts.
  return actor.role === UserRole.SUPER_ADMIN;
}

export function canEditPost(post: Post, actor: CurrentUser): boolean {
  // Rule: authors edit their own posts; super admins edit any post.
  return actor.role === UserRole.SUPER_ADMIN || post.authorId === actor.id;
}

export function canDeletePost(post: Post, actor: CurrentUser): boolean {
  // Rule: a published post can only be deleted by a super admin.
  if (post.published) return actor.role === UserRole.SUPER_ADMIN;
  return canEditPost(post, actor);
}

// ─────────────────────────────────────────────────────────────────────
// PART 3 - USE CASES
// - One exported function per user task; entry points (pages, route handlers,
//   Server Actions) call only these
// - Throw AppErrors: an English message for logs, plus a `reason` when the user
//   needs a more specific text than the one of the code
// ─────────────────────────────────────────────────────────────────────

/** Read-one returns null when missing: the caller decides (notFound() or 404). */
export async function getPost(id: string): Promise<Post | null> {
  return findPostById(id);
}

export async function listPublishedPosts(
  query: ListPostsQuery,
): Promise<Page<PostSummary>> {
  return findPosts(query, { published: true });
}

/** For the admin table: drafts included. */
export async function listAllPosts(
  query: ListPostsQuery,
  actor: CurrentUser,
): Promise<Page<PostSummary>> {
  if (!canListAllPosts(actor)) throw new ForbiddenError();
  return findPosts(query);
}

export async function createPost(
  input: CreatePostInput,
  actor: CurrentUser,
): Promise<Post> {
  return insertPost({ ...input, authorId: actor.id });
}

export async function updatePost(
  id: string,
  input: UpdatePostInput,
  actor: CurrentUser,
): Promise<Post> {
  const post = await findPostById(id);
  if (!post) throw new NotFoundError("Post", id);
  if (!canEditPost(post, actor))
    throw new ForbiddenError("You can only edit your own posts.");
  return updatePostRow(id, input);
}

export async function deletePost(
  id: string,
  actor: CurrentUser,
): Promise<void> {
  const post = await findPostById(id);
  if (!post) throw new NotFoundError("Post", id);
  if (!canDeletePost(post, actor)) {
    throw post.published
      ? new BusinessRuleError(
          `Post ${id} is published; only a super admin can delete it.`,
          { reason: "POST_PUBLISHED" },
        )
      : new ForbiddenError("You can only delete your own posts.");
  }
  await deletePostRow(id);
}
```
