"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import type { ApiError } from "@/shared/types/api";

export function useErrorMessage() {
  const t = useTranslations("Errors");
  return useCallback((error: Pick<ApiError, "reason">) => t(error.reason), [t]);
}
