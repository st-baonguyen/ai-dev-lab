# Worked example: admin posts screens

A list screen with delete and a create form, wired to the actions in `.claude/skills/api-design/references/example-posts.md`. It shows every UI/UX rule in place: Suspense skeleton, `loading.tsx`, `error.tsx` with Retry, empty state, confirm dialog with typed confirmation, pending buttons, toasts, inline validation, unsaved-changes guard.

The route lives under `app/[locale]/`, `Link` and `useRouter` come from `@/core/i18n/navigation`, and every text is a key.

### `core/i18n/messages/en.json`

The same keys go into `vi.json` and `ko.json`.

```json
{
  "AdminPosts": {
    "title": "Posts",
    "new": "New post",
    "emptyTitle": "No posts yet",
    "emptyDescription": "Posts you create will show up here.",
    "columnTitle": "Title",
    "columnStatus": "Status",
    "columnActions": "Actions",
    "published": "Published",
    "draft": "Draft",
    "delete": "Delete",
    "deleteTitle": "Delete this post?",
    "deleteDescription": "\"{title}\" will be removed permanently. This cannot be undone.",
    "deleteConfirm": "Delete post",
    "deleted": "\"{title}\" was deleted.",
    "fieldTitle": "Title",
    "fieldContent": "Content",
    "contentHint": "Markdown is supported.",
    "create": "Create post",
    "creating": "Creating…",
    "created": "Post created."
  }
}
```

### `app/[locale]/admin/posts/page.tsx`

```tsx
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { requireSuperAdmin } from '@/core/auth';
import { Link } from '@/core/i18n/navigation';
import { listAllPosts } from '@/core/services/post.service';
import { buttonClasses } from '@/shared/components/ui/Button';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { TableSkeleton } from '@/shared/components/ui/Skeleton';
import { listPostsQuerySchema } from '@/shared/validators/post';
import { PostTable } from './_components/PostTable';

type PostsPageProps = PageProps<'/[locale]/admin/posts'>;

export default function AdminPostsPage({ searchParams }: PostsPageProps) {
  const t = useTranslations('AdminPosts');

  return (
    <PageContainer className="gap-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <Link href="/admin/posts/new" className={buttonClasses('primary')}>
          {t('new')}
        </Link>
      </header>
      <Suspense fallback={<TableSkeleton rows={5} columns={3} />}>
        <PostList searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function PostList({
  searchParams,
}: Pick<PostsPageProps, 'searchParams'>) {
  const actor = await requireSuperAdmin();
  const parsed = listPostsQuerySchema.safeParse(await searchParams);
  const query = parsed.success ? parsed.data : listPostsQuerySchema.parse({});
  const { data: posts } = await listAllPosts(query, actor);
  return <PostTable posts={posts} />;
}
```

`listAllPosts` includes drafts, which the public `listPublishedPosts` leaves out: with that one, a post would not show up here after it is created. `requireSuperAdmin()` sends a guest to the sign-in page and shows any other user the not-found screen, and `listAllPosts` checks the role again. The check runs inside `<Suspense>`, so the heading and the link outside it are sent first, to anyone: keep private data inside the checked component.

### `app/[locale]/admin/posts/loading.tsx`

```tsx
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { Skeleton, TableSkeleton } from '@/shared/components/ui/Skeleton';

export default function Loading() {
  return (
    <PageContainer className="gap-6">
      <Skeleton className="h-8 w-40" />
      <TableSkeleton rows={5} columns={3} />
    </PageContainer>
  );
}
```

### `app/[locale]/admin/posts/error.tsx`

Copy `app/[locale]/error.tsx` and give it a title that names what failed to load ("We couldn't load the posts").

### `app/[locale]/admin/posts/_components/PostTable.tsx`

The dialog closes in every case, before the toast: a toast behind an open modal cannot be read or dismissed.

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Link } from '@/core/i18n/navigation';
import { Button, buttonClasses } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import type { PostSummary } from '@/shared/types/post';
import { deletePostAction } from '../actions';

export function PostTable({ posts }: { posts: PostSummary[] }) {
  const t = useTranslations('AdminPosts');
  const tToast = useTranslations('Toast');
  const errorMessage = useErrorMessage();
  const toast = useToast();
  const [toDelete, setToDelete] = useState<PostSummary | null>(null);
  const [pending, startTransition] = useTransition();

  if (posts.length === 0) {
    return (
      <EmptyState
        title={t('emptyTitle')}
        description={t('emptyDescription')}
        action={
          <Link href="/admin/posts/new" className={buttonClasses('primary')}>
            {t('create')}
          </Link>
        }
      />
    );
  }

  function confirmDelete(post: PostSummary) {
    startTransition(async () => {
      try {
        const result = await deletePostAction(post.id);
        setToDelete(null);
        if (result.ok) toast.success(t('deleted', { title: post.title }));
        else toast.error(errorMessage(result.error));
      } catch (err) {
        unstable_rethrow(err);
        setToDelete(null);
        toast.error(tToast('connectionError'));
      }
    });
  }

  return (
    <>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-black/10 dark:border-white/10">
            <th className="py-2">{t('columnTitle')}</th>
            <th className="py-2">{t('columnStatus')}</th>
            <th className="py-2 text-right">{t('columnActions')}</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr
              key={post.id}
              className="border-b border-black/5 dark:border-white/5"
            >
              <td className="py-2">{post.title}</td>
              <td className="py-2">
                {post.published ? t('published') : t('draft')}
              </td>
              <td className="py-2 text-right">
                <Button
                  variant="ghost"
                  className="text-red-600"
                  onClick={() => setToDelete(post)}
                >
                  {t('delete')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {toDelete && (
        <ConfirmDialog
          title={t('deleteTitle')}
          description={t('deleteDescription', { title: toDelete.title })}
          confirmLabel={t('deleteConfirm')}
          destructive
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

`confirmText` is set for published posts only: they are the critical data here.

### `app/[locale]/admin/posts/new/page.tsx`

This page shows no data and has no check of its own: any signed-in user may create a post, and `createPostAction` checks that. If only admins may do a write, add a Part 2 rule and check it in the use case, as `listAllPosts` does; a check in the page does not stop a direct call to the action.

```tsx
import { useTranslations } from 'next-intl';
import { PageContainer } from '@/shared/components/ui/PageContainer';
import { CreatePostForm } from '../_components/CreatePostForm';

export default function NewPostPage() {
  const t = useTranslations('AdminPosts');

  return (
    <PageContainer width="2xl" className="gap-6">
      <h1 className="text-2xl font-semibold">{t('new')}</h1>
      <CreatePostForm />
    </PageContainer>
  );
}
```

### `app/[locale]/admin/posts/_components/CreatePostForm.tsx`

`form.reset()` empties the form after a create: Next.js hides the page instead of unmounting it, so the next "New post" would show the old values. An edit form that leaves the page does the same; one that stays on it calls `form.reset(values)`.

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { unstable_rethrow } from 'next/navigation';
import { useTransition } from 'react';
import { useToast } from '@/core/contexts/ToastContext';
import { Link, useRouter } from '@/core/i18n/navigation';
import { buttonClasses } from '@/shared/components/ui/Button';
import { Field } from '@/shared/components/ui/Field';
import { Input } from '@/shared/components/ui/Input';
import { SubmitButton } from '@/shared/components/ui/SubmitButton';
import { useErrorMessage } from '@/shared/hooks/useErrorMessage';
import { useUnsavedChanges } from '@/shared/hooks/useUnsavedChanges';
import { useZodForm } from '@/shared/hooks/useZodForm';
import { createPostSchema } from '@/shared/validators/post';
import { createPostAction } from '../actions';

const textareaClass =
  'rounded-md border border-black/20 bg-transparent px-3 py-2 aria-invalid:border-red-600 dark:border-white/20';

export function CreatePostForm() {
  const t = useTranslations('AdminPosts');
  const tCommon = useTranslations('Common');
  const tToast = useTranslations('Toast');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const toast = useToast();
  const form = useZodForm(createPostSchema, {
    defaultValues: { title: '', content: '' },
  });
  const { errors, isDirty, isSubmitting } = form.formState;
  const { confirmLeave } = useUnsavedChanges(isDirty, form.reset);
  const [isNavigating, startNavigation] = useTransition();

  async function submit() {
    const values = form.getValues();
    let result: Awaited<ReturnType<typeof createPostAction>>;
    try {
      result = await createPostAction(values);
    } catch (err) {
      unstable_rethrow(err);
      toast.error(tToast('connectionError'));
      return;
    }
    if (result.ok) {
      form.reset();
      toast.success(t('created'));
      startNavigation(() => router.push('/admin/posts'));
    } else {
      form.setServerErrors(result.error.fieldErrors);
      toast.error(errorMessage(result.error));
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <Field id="title" label={t('fieldTitle')} error={errors.title?.message}>
        <Input
          id="title"
          autoFocus
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? 'title-error' : undefined}
          {...form.register('title')}
        />
      </Field>
      <Field
        id="content"
        label={t('fieldContent')}
        error={errors.content?.message}
        hint={t('contentHint')}
      >
        <textarea
          id="content"
          rows={8}
          aria-invalid={!!errors.content}
          aria-describedby={errors.content ? 'content-error' : undefined}
          className={textareaClass}
          {...form.register('content')}
        />
      </Field>
      <div className="flex justify-end gap-3">
        <Link
          href="/admin/posts"
          onNavigate={confirmLeave}
          className={buttonClasses('secondary')}
        >
          {tCommon('cancel')}
        </Link>
        <SubmitButton
          pending={isSubmitting || isNavigating}
          pendingLabel={t('creating')}
        >
          {t('create')}
        </SubmitButton>
      </div>
    </form>
  );
}
```
