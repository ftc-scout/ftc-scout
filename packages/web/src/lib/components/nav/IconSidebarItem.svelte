<script lang="ts">
    import type { IconDefinition as IconDefinition1 } from "@fortawesome/free-solid-svg-icons";
    import type { IconDefinition as IconDefinition2 } from "@fortawesome/free-brands-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";

    interface Props {
        icon: IconDefinition1 | IconDefinition2;
        name: string;
        link: string;
        newTab?: boolean | null;
    }

    let {
        icon,
        name,
        link,
        newTab = null
    }: Props = $props();
</script>

<a href={link} title={name} target={newTab ? "_blank" : null} rel={newTab ? "noreferrer" : null}>
    <Fa {icon} size="1.25x" fw />
</a>

<style>
    a {
        padding: var(--md-pad);
        border-radius: var(--pill-border-radius);
        color: var(--sidebar-text-color);
        font-size: 16px;

        border: 2px solid var(--sep-color);

        aspect-ratio: 1/1;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    a:hover {
        background: var(--hover-color);
        text-decoration: none;
    }
</style>
