import { defineConfig } from "vitest/config";

// Next needs `"jsx": "preserve"` in tsconfig.json; tests that import a page need it compiled.
export default defineConfig({ oxc: { jsx: { runtime: "automatic" } } });
