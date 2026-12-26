# Worked example: admin posts screens

A list screen with delete and a create form, wired to the actions in `.claude/skills/api-design/references/example-posts.md`. It shows every UI/UX rule in place: Suspense skeleton, `loading.tsx`, `error.tsx` with Retry, empty state, confirm dialog with typed confirmation, pending buttons, toasts, inline validation, unsaved-changes guard.

### `app/admin/posts/page.tsx`

```tsx
import Link from "next/link";
import { Suspense } from "react";
import { listPublishedPosts } from "@/core/services/post.service";
import { buttonClasses } from "@/shared/components/ui/Button";
import { TableSkeleton } from "@/shared/components/ui/Skeleton";
import { listPostsQuerySchema } from "@/shared/validators/post";
import { PostTable } from "./_components/PostTable";

type SearchParams = PageProps<"/admin/posts">["searchParams"];

// Thin page: static shell renders now, the DB read streams behind Suspense.
export default function AdminPostsPage({
  searchParams,
}: PageProps<"/admin/posts">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Posts</h1>
        <Link href="/admin/posts/new" className={buttonClasses("primary")}>
          New post
        </Link>
      </header>
      <Suspense fallback={<TableSkeleton rows={5} columns={3} />}>
        <PostList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function PostList({ searchParams }: { searchParams: SearchParams }) {
  const parsed = listPostsQuerySchema.safeParse(await searchParams);
  const query = parsed.success ? parsed.data : listPostsQuerySchema.parse({}); // bad params → defaults
  const { data: posts } = await listPublishedPosts(query);
  return <PostTable posts={posts} />;
}
```

### `app/admin/posts/loading.tsx`

```tsx
import { Skeleton, TableSkeleton } from "@/shared/components/ui/Skeleton";

export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-8">
      <Skeleton className="h-8 w-40" />
      <TableSkeleton rows={5} columns={3} />
    </main>
  );
}
```

### `app/admin/posts/error.tsx`

```tsx
"use client"; // error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/shared/components/ui/Button";

// Next.js 16.4 props: `error` is unknown (narrow it), `retry` re-fetches and re-renders.
export default function PostsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? String(error.digest)
      : undefined;

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 p-12 text-center"
    >
      <h2 className="text-lg font-semibold">
        We couldn&apos;t load the posts.
      </h2>
      <p className="text-sm text-black/60 dark:text-white/60">
        Check your connection and try again.
        {digest && (
          <>
            {" "}
            If it keeps failing, report code <code>{digest}</code>.
          </>
        )}
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
```

### `app/admin/posts/_components/PostTable.tsx`

```tsx
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useToast } from "@/core/contexts/ToastContext";
import { Button, buttonClasses } from "@/shared/components/ui/Button";
import { ConfirmDialog } from "@/shared/components/ui/ConfirmDialog";
import { EmptyState } from "@/shared/components/ui/EmptyState";
import type { PostSummary } from "@/shared/types/post";
import { deletePostAction } from "../actions";

export function PostTable({ posts }: { posts: PostSummary[] }) {
  const [toDelete, setToDelete] = useState<PostSummary | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  if (posts.length === 0) {
    return (
      <EmptyState
        title="No posts yet"
        description="Posts you create will show up here."
        action={
          <Link href="/admin/posts/new" className={buttonClasses("primary")}>
            Create post
          </Link>
        }
      />
    );
  }

  function confirmDelete(post: PostSummary) {
    startTransition(async () => {
      const result = await deletePostAction(post.id);
      if (result.ok) {
        toast.success(`"${post.title}" was deleted.`);
        setToDelete(null);
      } else {
        toast.error(result.error.message);
      }
    });
  }

  return (
    <>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-black/10 dark:border-white/10">
            <th className="py-2">Title</th>
            <th className="py-2">Status</th>
            <th className="py-2 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr
              key={post.id}
              className="border-b border-black/5 dark:border-white/5"
            >
              <td className="py-2">{post.title}</td>
              <td className="py-2">{post.published ? "Published" : "Draft"}</td>
              <td className="py-2 text-right">
                <Button
                  variant="ghost"
                  className="text-red-600"
                  onClick={() => setToDelete(post)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {toDelete && (
        <ConfirmDialog
          title="Delete this post?"
          description={
            <>
              &quot;{toDelete.title}&quot; will be removed permanently. This
              cannot be undone.
            </>
          }
          confirmLabel="Delete post"
          destructive
          // Published posts are critical: make the user type the title.
          confirmText={toDelete.published ? toDelete.title : undefined}
          pending={pending}
          onConfirm={() => confirmDelete(toDelete)}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
```

### `app/admin/posts/new/page.tsx`

```tsx
import { CreatePostForm } from "../_components/CreatePostForm";

export default function NewPostPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">New post</h1>
      <CreatePostForm />
    </main>
  );
}
```

### `app/admin/posts/_components/CreatePostForm.tsx`

```tsx
"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useTransition } from "react";
import type { z } from "zod";
import { useToast } from "@/core/contexts/ToastContext";
import { buttonClasses } from "@/shared/components/ui/Button";
import { Field } from "@/shared/components/ui/Field";
import { SubmitButton } from "@/shared/components/ui/SubmitButton";
import { useUnsavedChanges } from "@/shared/hooks/useUnsavedChanges";
import { useZodForm } from "@/shared/hooks/useZodForm";
import { createPostSchema } from "@/shared/validators/post";
import { createPostAction } from "../actions";

const inputClass =
  "h-10 rounded-md border border-black/20 bg-transparent px-3 aria-invalid:border-red-600 dark:border-white/20";

// A real screen returns translated text here.
const errorMessage: z.core.$ZodErrorMap = (issue) => {
  if (issue.code === "too_small") return "This field is required.";
  if (issue.code === "too_big") return `At most ${issue.maximum} characters.`;
  return "This value is not valid.";
};

export function CreatePostForm() {
  const router = useRouter();
  const toast = useToast();
  const form = useZodForm(createPostSchema, {
    defaultValues: { title: "", content: "" },
    errorMessage,
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  const { confirmLeave } = useUnsavedChanges(isDirty);
  const [isNavigating, startNavigation] = useTransition();

  async function submit() {
    const values = form.getValues(); // raw input: the server parses it with the same schema
    let result: Awaited<ReturnType<typeof createPostAction>>;
    try {
      result = await createPostAction(values);
    } catch (err) {
      // The call itself failed (offline, server down). error.tsx does not catch event handlers.
      unstable_rethrow(err); // a redirect() in the action also arrives here
      toast.error(
        "Could not reach the server. Check your connection and retry.",
      );
      return;
    }
    if (result.ok) {
      form.reset(values); // no longer dirty: leaving is safe
      toast.success("Post created.");
      // Keeps the button pending until the next page shows, so nobody submits twice.
      startNavigation(() => router.push("/admin/posts"));
    } else {
      form.setServerErrors(result.error.fieldErrors);
      toast.error(result.error.message);
    }
  }

  // Not <form action>: React would reset the inputs after a failed submit.
  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <Field id="title" label="Title" error={errors.title?.message}>
        <input
          id="title"
          autoFocus
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? "title-error" : undefined}
          className={inputClass}
          {...form.register("title")}
        />
      </Field>
      <Field
        id="content"
        label="Content"
        error={errors.content?.message}
        hint="Markdown is supported."
      >
        <textarea
          id="content"
          rows={8}
          aria-invalid={!!errors.content}
          aria-describedby={errors.content ? "content-error" : undefined}
          className={`${inputClass} h-auto py-2`}
          {...form.register("content")}
        />
      </Field>
      <div className="flex justify-end gap-3">
        <Link
          href="/admin/posts"
          onClick={confirmLeave}
          className={buttonClasses("secondary")}
        >
          Cancel
        </Link>
        <SubmitButton
          pending={isSubmitting || isNavigating}
          pendingLabel="Creating…"
        >
          Create post
        </SubmitButton>
      </div>
    </form>
  );
}
```
