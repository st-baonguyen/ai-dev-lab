"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type UseFormReset,
} from "react-hook-form";
import type { z } from "zod";
import type { FieldError, FieldErrors } from "@/shared/types/api";
import { toFieldError } from "@/shared/utils/field-errors";

type ZodFormOptions<Input extends FieldValues> = {
  defaultValues: DefaultValues<Input>;
  values?: Input;
};

export function useZodForm<Input extends FieldValues, Output>(
  schema: z.ZodType<Output, Input>,
  { defaultValues, values }: ZodFormOptions<Input>,
) {
  const t = useTranslations("Validation");
  const toMessage = ({ key, params }: FieldError) => t(key, params);
  const errorMap: z.core.$ZodErrorMap = (issue) =>
    toMessage(toFieldError(issue));

  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema, { error: errorMap }),
    mode: "onTouched",
    defaultValues,
    values,
    resetOptions: { keepDirtyValues: true },
  });

  const { reset: resetForm } = form;
  const reset = useCallback<UseFormReset<Input>>(
    (next, options) => resetForm(next, { keepDirtyValues: false, ...options }),
    [resetForm],
  );

  function setServerErrors(fieldErrors: FieldErrors = {}) {
    for (const [name, errors] of Object.entries(fieldErrors)) {
      const first = errors?.[0];
      if (!first) continue;
      form.setError(name as Path<Input>, {
        type: "server",
        message: toMessage(first),
      });
    }
  }

  return { ...form, reset, setServerErrors };
}
