import { defineConfig, globalIgnores } from "eslint/config";
import core from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default defineConfig([
  ...core,
  ...typescript,
  {
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    // Static hosts serve ordinary document links without route-data rewrites.
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  globalIgnores(["out/**", ".next/**", "next-env.d.ts", ".private/**"]),
]);
