import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * SvelteKit reloads imports the pages code every navigation and leaves the old page for one frame
 */
function keepPageImports(): Plugin {
    return {
        name: "ftcscout:keep-page-imports",
        transform(code, id) {
            if (!/\.svelte-kit\/generated\/client(-optimized)?\/app\.js$/.test(id.split("?")[0])) {
                return;
            }
            // Only loaders that are just the import: Kit 2 also has `() => import(...).then(...)`.
            let out = code.replace(
                /\(\) => import\(('[^']+')\)(?!\s*\.)/g,
                "kept(() => import($1))"
            );
            if (out == code) return;
            let kept =
                "const kept = (load) => { let p; " +
                "return () => (p ??= load().catch((e) => { p = undefined; throw e; })); };\n";
            return { code: kept + out, map: null };
        },
    };
}

export default defineConfig((mode) => ({
    ssr: {
        noExternal: ["@graphql-typed-document-node/core", "three", "@apollo/client"],
    },
    optimizeDeps: {
        exclude: ["@graphql-typed-document-node/core"],
        rolldownOptions: {
            transform: { target: "safari14" },
        },
    },
    environments: {
        // Only the browser build: the server build keeps the Node target SvelteKit gives it.
        client: { build: { target: ["es2020", "safari14"] } },
    },
    // Resolves importing common.
    resolve: {
        preserveSymlinks: true,
    },
    define: {
        // For Apollo
        __DEV__: (mode.mode == "development").toString(),
    },
    plugins: [keepPageImports(), sveltekit()],
}));
