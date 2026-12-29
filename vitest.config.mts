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
    // next-intl imports `next/server` without an extension: Vite resolves that, plain Node does not.
    server: { deps: { inline: ["next-intl"] } },
    exclude: [
      "node_modules/**",
      ".next/**",
      "generated/**",
      "e2e/**",
      ".claude/worktrees/**",
    ],
    // The file name picks the environment: *.test.tsx renders components in jsdom.
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          include: ["**/*.test.tsx"],
          setupFiles: ["./tests/support/setup-ui.ts"],
        },
      },
    ],
    // Only `pnpm test:coverage` measures this. Files no test imports count as 0%.
    coverage: {
      provider: "v8",
      include: [
        "app/**/*.{ts,tsx}",
        "core/**/*.{ts,tsx}",
        "shared/**/*.{ts,tsx}",
        "proxy.ts",
      ],
      reporter: ["text"],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
});
