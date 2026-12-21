import type { PageMeta } from "@/shared/types/api";

export function toSkipTake({
  page,
  pageSize,
}: {
  page: number;
  pageSize: number;
}) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function toPageMeta(
  total: number,
  page: number,
  pageSize: number,
): PageMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
