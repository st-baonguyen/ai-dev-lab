import { useQuery } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { QueryProvider } from "@/core/contexts/QueryProvider";

it("keeps fetched data when the provider is mounted again", async () => {
  const load = vi.fn(async () => "3 topics");
  function Topics() {
    const { data } = useQuery({ queryKey: ["topics"], queryFn: load });
    return <p>{data ?? "Loading"}</p>;
  }
  const page = (
    <QueryProvider>
      <Topics />
    </QueryProvider>
  );

  const { unmount } = render(page);
  expect(await screen.findByText("3 topics")).toBeTruthy();
  unmount();
  render(page);

  expect(screen.getByText("3 topics")).toBeTruthy();
  expect(load).toHaveBeenCalledOnce();
});
