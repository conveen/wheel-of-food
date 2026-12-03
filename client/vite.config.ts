import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: [
            { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
            // Tests import fixtures as "test/components/..." (root-relative, matching tsconfig `baseUrl`)
            { find: /^test\//, replacement: `${fileURLToPath(new URL("./test", import.meta.url))}/` },
        ],
    },
    test: {
        include: ["test/**/*.test.{js,ts}"],
        // Vitest 5 defaults this to true; some tests call draw() at collection time and assert in `it` blocks
        clearMocks: false,
        coverage: {
            provider: "v8",
        },
    },
});
