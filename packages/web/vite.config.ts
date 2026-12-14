import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig((mode) => ({
    ssr: {
        noExternal: ["@graphql-typed-document-node/core", "three"],
    },
    optimizeDeps: {
        exclude: ["@graphql-typed-document-node/core", "svelte-fa"],
        esbuildOptions: {
            target: "safari14",
        },
    },
    build: {
        target: ["es2020", "safari14"],
    },
    // Resolves importing common.
    resolve: {
        preserveSymlinks: true,
    },
    define: {
        // For Apollo
        __DEV__: (mode.mode == "development").toString(),
    },
    plugins: [sveltekit()],
}));
