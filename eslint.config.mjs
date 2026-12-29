import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "generated/**",
    ".claude/worktrees/**",
  ]),
  // Comments in source files can't switch rules off or reconfigure them: ESLint
  // ignores them and reports each one, so `--max-warnings 0` fails.
  { linterOptions: { noInlineConfig: true } },
  // TypeScript directive comments switch type checking off: ban all of them, even
  // @ts-expect-error with a description (the rule allows that by default).
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": true, "ts-ignore": true, "ts-nocheck": true },
      ],
    },
  },
  // Unit tests are tests/**/*.test.{ts,tsx}, end-to-end tests live in e2e/, never next to the
  // code. A .spec file in tests/ is reported too: Vitest does not run it.
  {
    files: ["**/*.{test,spec}.{ts,tsx}"],
    ignores: ["tests/**/*.test.{ts,tsx}", "e2e/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message:
            "Move this test to tests/, under the same path as the code it tests, and name it *.test.ts, or *.test.tsx when it renders a component or hook (e.g. tests/shared/utils/pagination.test.ts).",
        },
      ],
    },
  },
]);

export default eslintConfig;
