import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The domain layer is pure: no framework, database or I/O imports.
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["next/*", "react", "@supabase/*", "@/lib/*", "@/services/*", "@/components/*"] }],
    },
  },
  globalIgnores([".next/**", "next-env.d.ts", "src/types/database.ts", "playwright-report/**", "test-results/**"]),
]);
