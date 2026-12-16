import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Architectural boundaries. ESLint replaces (not merges) a rule across
 * matching blocks, so every file set gets exactly ONE block with its full
 * pattern list. Patterns match both alias and relative imports.
 */
const FRAMEWORK = {
  group: ["react", "react-dom", "react/*", "next", "next/*"],
  message: "Engines are framework-free.",
};
const ADMIN = {
  // regex (not gitignore globs) so relative paths like ../../admin/x match too.
  regex: "(^|/)admin(/|$)",
  message: "The public site must not import admin code.",
};
const SERVER = {
  group: ["@/server/*", "**/server/**", "@/lib/supabase/*"],
  message: "Server-only module.",
};
const OUTSIDE_CONTENT = {
  // Anything that is not zod, a relative sibling inside content/, or @/content.
  regex: "^(?!zod$|zod/|@/content(/|$)|\\./)(.*)$",
  message:
    "content/ holds pure zod schemas only (cross-folder: use @/content/*).",
};

const restrict = (...patterns) => ["error", { patterns }];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: ["src/engine/**", "src/features/*/engine/**"],
    ignores: ["src/features/admin/**"],
    rules: { "no-restricted-imports": restrict(FRAMEWORK, ADMIN, SERVER) },
  },
  {
    files: [
      "src/app/[[]locale[]]/**",
      "src/features/*/ui/**",
      "src/features/*/model/**",
    ],
    ignores: ["src/features/admin/**"],
    rules: { "no-restricted-imports": restrict(ADMIN) },
  },
  {
    files: ["src/content/**"],
    rules: { "no-restricted-imports": restrict(OUTSIDE_CONTENT) },
  },
  globalIgnores([
    // other agents' git worktrees live here; they lint themselves
    ".claude/**",
    ".next/**",
    "node_modules/**",
    "docs/**",
    "backups/**",
    "next-env.d.ts",
  ]),
]);
