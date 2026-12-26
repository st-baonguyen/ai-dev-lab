# Worked example: the Post resource

A complete resource built the house way, using the `Post` model from `prisma/schema.prisma`. Copy the shape, not the names. The service file is in `.claude/skills/database/references/service-template.md`.

The `Actor` type assumes a `role` field that the current `User` model does not have yet. Match it to the real model.

### `shared/types/post.ts`

```ts
/** Domain types: what the rest of the app sees. Not Prisma rows. */
export type Post = {
  id: number;
  title: string;
  content: string | null;
  published: boolean;
  authorId: number;
};

export type PostSummary = Pick<Post, "id" | "title" | "published">;
```

### `shared/types/user.ts`

```ts
/** The signed-in user, as passed into use cases. */
export type Actor = { id: number; role: "USER" | "ADMIN" };
```

### `shared/validators/post.ts`

```ts
import { z } from "zod";
import { paginationSchema } from "./common";

/**
 * One schema per input, used by the route handler, the Server Action and the form.
 * No messages here: the form translates each issue (`errorMessage` in useZodForm).
 */
export const createPostSchema = z.object({
  title: z.string().trim().min(1).max(200),
  // An empty field arrives as "" and is stored as null; a missing one stays undefined, which
  // an update leaves unchanged.
  content: z
    .string()
    .trim()
    .max(20_000)
    .nullable()
    .transform((text) => text || null)
    .optional(),
});

export const updatePostSchema = createPostSchema.partial();

export const listPostsQuerySchema = paginationSchema.extend({
  q: z.string().trim().min(1).optional(),
  sort: z.enum(["id", "-id", "title", "-title"]).default("-id"),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
```

### `app/api/posts/route.ts`

```ts
import { revalidateTag } from "next/cache";
import { getCurrentUser } from "@/core/auth";
import { CACHE_TAGS } from "@/core/constants/cache-tags";
import { UnauthenticatedError } from "@/core/errors";
import { errorResponse } from "@/core/http/errors";
import { created, parseJsonBody, parseSearchParams } from "@/core/http/route";
import { listPublishedPostsCached } from "@/core/cache/post";
import { createPost } from "@/core/services/post.service";
import {
  createPostSchema,
  listPostsQuerySchema,
} from "@/shared/validators/post";

// GET /api/posts?page=1&pageSize=20&q=prisma&sort=-id → 200 { data, meta }
export async function GET(request: Request) {
  try {
    const query = parseSearchParams(request, listPostsQuerySchema);
    return Response.json(await listPublishedPostsCached(query));
  } catch (err) {
    return errorResponse(err, "GET /api/posts");
  }
}

// POST /api/posts { title, content? } → 201 { data } + Location
export async function POST(request: Request) {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    const input = await parseJsonBody(request, createPostSchema);
    const post = await createPost(input, actor);
    revalidateTag(CACHE_TAGS.posts, "max");
    return created(post, `/api/posts/${post.id}`);
  } catch (err) {
    return errorResponse(err, "POST /api/posts");
  }
}
```

### `app/api/posts/[id]/route.ts`

```ts
import { revalidateTag } from "next/cache";
import { getCurrentUser } from "@/core/auth";
import { CACHE_TAGS } from "@/core/constants/cache-tags";
import { NotFoundError, UnauthenticatedError } from "@/core/errors";
import { errorResponse } from "@/core/http/errors";
import { noContent, ok, parseJsonBody } from "@/core/http/route";
import { deletePost, getPost, updatePost } from "@/core/services/post.service";
import { idSchema } from "@/shared/validators/common";
import { updatePostSchema } from "@/shared/validators/post";

// GET /api/posts/42 → 200 { data } | 404
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
) {
  try {
    const id = idSchema.parse((await ctx.params).id);
    const post = await getPost(id);
    if (!post) throw new NotFoundError("Post", id);
    return ok(post);
  } catch (err) {
    return errorResponse(err, "GET /api/posts/[id]");
  }
}

// PATCH /api/posts/42 { title?, content? } → 200 { data }
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
) {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    const id = idSchema.parse((await ctx.params).id);
    const input = await parseJsonBody(request, updatePostSchema);
    const post = await updatePost(id, input, actor);
    revalidateTag(CACHE_TAGS.posts, "max");
    return ok(post);
  } catch (err) {
    return errorResponse(err, "PATCH /api/posts/[id]");
  }
}

// DELETE /api/posts/42 → 204
export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/posts/[id]">,
) {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    const id = idSchema.parse((await ctx.params).id);
    await deletePost(id, actor);
    revalidateTag(CACHE_TAGS.posts, "max");
    return noContent();
  } catch (err) {
    return errorResponse(err, "DELETE /api/posts/[id]");
  }
}
```

### `app/admin/posts/actions.ts`

```ts
"use server";

import { refresh, updateTag } from "next/cache";
import { getCurrentUser } from "@/core/auth";
import { CACHE_TAGS } from "@/core/constants/cache-tags";
import { UnauthenticatedError } from "@/core/errors";
import { toActionFailure } from "@/core/http/errors";
import { createPost, deletePost } from "@/core/services/post.service";
import type { ActionResult } from "@/shared/types/api";
import { idSchema } from "@/shared/validators/common";
import { createPostSchema } from "@/shared/validators/post";

/** Called from the form's handleSubmit. `unknown`: anyone can POST anything here, so parse it. */
export async function createPostAction(
  values: unknown,
): Promise<ActionResult<{ id: number }>> {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    const input = createPostSchema.parse(values);
    const post = await createPost(input, actor);
    updateTag(CACHE_TAGS.posts); // public list cached in core/cache/post.ts
    refresh(); // the admin table itself is uncached
    return { ok: true, data: { id: post.id } };
  } catch (err) {
    return toActionFailure(err, "createPostAction");
  }
}

/** Called from a client component with startTransition, not from a form. */
export async function deletePostAction(id: number): Promise<ActionResult> {
  try {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthenticatedError();
    await deletePost(idSchema.parse(id), actor);
    updateTag(CACHE_TAGS.posts);
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return toActionFailure(err, "deletePostAction");
  }
}
```
