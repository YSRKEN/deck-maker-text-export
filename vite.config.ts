import { defineConfig } from "vite";
import { resolve } from "node:path";

type Target = "content" | "popup";
const target = (process.env.BUILD_TARGET as Target) ?? "content";

const CONFIG: Record<Target, { entry: string; format: "iife" | "es" }> = {
  content: { entry: "src/ui/content.ts", format: "iife" },
  popup: { entry: "src/ui/popup.ts", format: "es" },
};

export default defineConfig(() => {
  const t = CONFIG[target];
  return {
    // public/ (manifest.json, popup.html) は content パスでのみコピーする
    publicDir: target === "content" ? "public" : false,
    build: {
      outDir: "dist",
      emptyOutDir: target === "content",
      rollupOptions: {
        input: resolve(__dirname, t.entry),
        output: {
          entryFileNames: `${target}.js`,
          format: t.format,
          inlineDynamicImports: true,
        },
      },
    },
    test: { globals: true, environment: "node" },
  };
});
