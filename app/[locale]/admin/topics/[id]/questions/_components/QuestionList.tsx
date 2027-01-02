import { notFound } from 'next/navigation';
import { requireSuperAdmin } from '@/core/auth';
import { listQuestions } from '@/core/services/question.service';
import { getTopic } from '@/core/services/topic.service';
import { Pagination } from '@/shared/components/ui/Pagination';
import { idSchema } from '@/shared/validators/common';
import { listQuestionsQuerySchema } from '@/shared/validators/question';
import { QuestionTable } from './QuestionTable';
import { QuestionToolbar } from './QuestionToolbar';

type QuestionListProps = Pick<
  PageProps<'/[locale]/admin/topics/[id]/questions'>,
  'params' | 'searchParams'
>;

export async function QuestionList({
  params,
  searchParams,
}: QuestionListProps) {
  const actor = await requireSuperAdmin();
  const id = idSchema.safeParse((await params).id);
  const topic = id.success ? await getTopic(id.data) : null;
  if (!topic || topic.isAll) notFound();

  const parsed = listQuestionsQuerySchema.safeParse(await searchParams);
  const query = parsed.success
    ? parsed.data
    : listQuestionsQuerySchema.parse({});
  const { data, meta } = await listQuestions(topic.id, query, actor);

  return (
    <div className="flex flex-col gap-6">
      <QuestionToolbar topic={topic} status={query.status} />
      <QuestionTable
        questions={data}
        topicId={topic.id}
        status={query.status}
      />
      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        hrefFor={(page) =>
          `/admin/topics/${topic.id}/questions?status=${query.status}&page=${page}`
        }
      />
    </div>
  );
}
