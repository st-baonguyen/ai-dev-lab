import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import messages from "@/core/i18n/messages/vi.json";
import { Field } from "@/shared/components/ui/Field";
import { SubmitButton } from "@/shared/components/ui/SubmitButton";
import { useZodForm } from "@/shared/hooks/useZodForm";
import type { FieldErrors } from "@/shared/types/api";
import { renderUi } from "@/tests/support/render";

const schema = z.object({
  name: z.string().trim().min(3),
  note: z.string().max(5),
});

type TopicFormProps = {
  onValid: (values: z.output<typeof schema>) => void;
  serverErrors?: FieldErrors;
  saved?: z.input<typeof schema>;
};

function TopicForm({ onValid, serverErrors, saved }: TopicFormProps) {
  const form = useZodForm(schema, {
    defaultValues: { name: "", note: "" },
    values: saved,
  });
  const { errors } = form.formState;

  return (
    <form
      onSubmit={form.handleSubmit((values) => {
        onValid(values);
        form.setServerErrors(serverErrors);
      })}
    >
      <Field id="name" label="Name" error={errors.name?.message}>
        <input id="name" {...form.register("name")} />
      </Field>
      <Field id="note" label="Note" error={errors.note?.message} hint="Short">
        <input id="note" {...form.register("note")} />
      </Field>
      <SubmitButton>Save</SubmitButton>
      <button type="button" onClick={() => form.reset()}>
        Discard
      </button>
    </form>
  );
}

const save = () => screen.getByRole("button", { name: "Save" });
const tooShort = messages.Validation.tooShort.replace("{min}", "3");

describe("useZodForm", () => {
  it("shows a translated error at the field and does not submit", async () => {
    const onValid = vi.fn();
    const { user } = renderUi(<TopicForm onValid={onValid} />);

    await user.type(screen.getByLabelText("Name"), "ab");
    await user.click(save());

    expect(await screen.findByText(tooShort)).toBeTruthy();
    expect(screen.getByText("Short")).toBeTruthy();
    expect(onValid).not.toHaveBeenCalled();
  });

  it("checks a field when the user leaves it, not while they first type", async () => {
    const { user } = renderUi(<TopicForm onValid={vi.fn()} />);

    await user.type(screen.getByLabelText("Name"), "ab");
    expect(screen.queryByText(tooShort)).toBeNull();
    await user.tab();

    expect(await screen.findByText(tooShort)).toBeTruthy();
  });

  it("submits the values as the schema returns them", async () => {
    const onValid = vi.fn();
    const { user } = renderUi(<TopicForm onValid={onValid} />);

    await user.type(screen.getByLabelText("Name"), "  Topik ");
    await user.click(save());

    await waitFor(() =>
      expect(onValid).toHaveBeenCalledWith({ name: "Topik", note: "" }),
    );
  });

  it("takes over new saved values, except where the user is typing", async () => {
    const onValid = vi.fn();
    const { user, rerender } = renderUi(
      <TopicForm onValid={onValid} saved={{ name: "Topik", note: "old" }} />,
    );
    await user.type(screen.getByLabelText("Name"), " II");

    rerender(
      <TopicForm onValid={onValid} saved={{ name: "Hangul", note: "new" }} />,
    );
    await user.click(save());

    await waitFor(() =>
      expect(onValid).toHaveBeenCalledWith({ name: "Topik II", note: "new" }),
    );
  });

  it("goes back to the latest saved values when it is reset", async () => {
    const { user, rerender } = renderUi(
      <TopicForm onValid={vi.fn()} saved={{ name: "Topik", note: "old" }} />,
    );
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    await user.type(name, " II");

    rerender(
      <TopicForm onValid={vi.fn()} saved={{ name: "Hangul", note: "new" }} />,
    );
    expect(name.value).toBe("Topik II");
    await user.click(screen.getByRole("button", { name: "Discard" }));

    expect(name.value).toBe("Hangul");
  });

  it("shows the first error the server returns for each field", async () => {
    const { user } = renderUi(
      <TopicForm
        onValid={vi.fn()}
        serverErrors={{
          name: [{ key: "invalid" }, { key: "required" }],
          note: [{ key: "tooLong", params: { max: 5 } }],
        }}
      />,
    );

    await user.type(screen.getByLabelText("Name"), "Topik");
    await user.click(save());

    expect(await screen.findByText(messages.Validation.invalid)).toBeTruthy();
    expect(screen.queryByText(messages.Validation.required)).toBeNull();
    expect(
      screen.getByText(messages.Validation.tooLong.replace("{max}", "5")),
    ).toBeTruthy();
  });
});
