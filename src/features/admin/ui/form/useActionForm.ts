"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldValues } from "react-hook-form";
import type { z } from "zod";
import type { ActionResult } from "../../model/result";
import { useDirtyGuard, useToast } from "../providers";

type Options<T> = {
  /** Unique per page: registers the form with the unsaved-changes guard. */
  id: string;
  /** The same zod schema the server action validates with. */
  schema: z.ZodType<FieldValues, FieldValues>;
  defaultValues: FieldValues;
  submit(values: FieldValues): Promise<ActionResult<T>>;
  /** Path prefix of this form's fields in the action's `fieldErrors`. */
  errorPrefix?: string;
  success?: string;
  onSaved?(data: T): void;
};

/**
 * react-hook-form + zod + a server action: validates in the browser with
 * the content schema, submits, maps server field errors back onto fields,
 * toasts the outcome and resets the dirty state on success.
 */
export function useActionForm<T>({
  id,
  schema,
  defaultValues,
  submit,
  errorPrefix,
  success = "Saved.",
  onSaved,
}: Options<T>) {
  const toast = useToast();
  const form = useForm<FieldValues, unknown, FieldValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  useDirtyGuard(id, form.formState.isDirty);

  const onSubmit = form.handleSubmit(
    async (values) => {
      let result: ActionResult<T>;
      try {
        result = await submit(values);
      } catch {
        toast.error(
          "The save did not reach the server. Your changes are still " +
            "here; try again.",
        );
        return;
      }
      if (result.ok) {
        form.reset(values);
        toast.ok(success);
        onSaved?.(result.data);
        return;
      }
      const prefix = errorPrefix ? `${errorPrefix}.` : "";
      for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
        const name = path.startsWith(prefix) ? path.slice(prefix.length) : path;
        form.setError(name || "root.server", { type: "server", message });
      }
      toast.error(result.error);
    },
    () => toast.error("Check the highlighted fields."),
  );

  return { form, onSubmit, pending: form.formState.isSubmitting };
}
