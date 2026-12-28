<script lang="ts">
    // Based on svelte-infinite-scroll 2.0.1 by André Lins (MIT, (c) 2019 N.A.D.A.)
    import { onMount } from "svelte";

    interface Props {
        threshold?: number;
        /** The element that scrolls; else this component's parent. */
        elementScroll?: HTMLElement | null;
        onloadmore?: (() => void) | undefined;
    }

    let { threshold = 0, elementScroll = null, onloadmore }: Props = $props();

    let component: HTMLDivElement | undefined = $state();
    let isLoadMore = false;

    function onScroll(e: Event) {
        let target = e.target as HTMLElement;
        let offset = target.scrollHeight - target.clientHeight - target.scrollTop;
        if (offset <= threshold) {
            if (!isLoadMore) onloadmore?.();
            isLoadMore = true;
        } else {
            isLoadMore = false;
        }
    }

    onMount(() => {
        let element = elementScroll ?? (component!.parentNode as HTMLElement);
        element.addEventListener("scroll", onScroll);
        element.addEventListener("resize", onScroll);
        return () => {
            element.removeEventListener("scroll", onScroll);
            element.removeEventListener("resize", onScroll);
        };
    });
</script>

{#if !elementScroll}
    <div bind:this={component} id="svelte-infinite-scroll" style="width: 0;"></div>
{/if}
