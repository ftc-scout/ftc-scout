<script lang="ts">
    import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";

    let clazz = "";
    export { clazz as class };
    export let icon: IconDefinition;

    /** Applied after `size`, to prioritize font-size. */
    export let style = "";

    /** `xs`, `sm`, `lg`, or a multiple of the font size like `1.5x`. */
    export let size: "xs" | "sm" | "lg" | `${number}x` | undefined = undefined;

    export let color: string | null | undefined = undefined;
    export let fw = false; // fixed width, all icons are equally high but wide, fixes at 1.25em

    // [width, height, ligatures, unicode, path]
    $: [width, height, , , path] = icon.icon;
    $: fill = color || "currentColor";
    $: sizeClass = size == "xs" || size == "sm" || size == "lg" ? size : "";
    $: css = [size?.endsWith("x") && `font-size:${size.slice(0, -1)}em`, style]
        .filter(Boolean)
        .join(";");
</script>

<svg
    class="fa {sizeClass} {clazz}"
    class:fw
    style={css || undefined}
    viewBox="0 0 {width} {height}"
    aria-hidden="true"
    role="img"
    xmlns="http://www.w3.org/2000/svg"
>
    {#if typeof path == "string"}
        <path d={path} {fill} />
    {:else}
        <!-- Duotone icons -->
        <path d={path[0]} {fill} fill-opacity="0.4" />
        <path d={path[1]} {fill} />
    {/if}
</svg>

<style>
    .fa {
        height: 1em;
        overflow: visible;
        vertical-align: -0.125em;
        transform-origin: center;
    }

    .fw {
        width: 1.25em;
    }

    .xs {
        font-size: 0.75em;
    }

    .sm {
        font-size: 0.875em;
    }

    .lg {
        font-size: 1.33333em;
        line-height: 0.75em;
        vertical-align: -0.225em;
    }
</style>
