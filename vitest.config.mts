import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Same as the `@/*` path in tsconfig.json.
      "@": root,
      // Next.js resolves `server-only` itself; plain Node (Vitest) gets Next's empty stub,
      // so service files that start with `import "server-only"` can be unit-tested.
      "server-only": fileURLToPath(
        new URL(
          "node_modules/next/dist/compiled/server-only/empty.js",
          import.meta.url,
        ),
      ),
    },
  },
  test: {
    environment: "node",
    // next-intl imports `next/server` without an extension: Vite resolves that, plain Node does not.
    server: { deps: { inline: ["next-intl"] } },
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: [
      "node_modules/**",
      ".next/**",
      "generated/**",
      "e2e/**",
      // Other checkouts of this repo, each tested from its own root.
      ".claude/worktrees/**",
    ],
  },
});
