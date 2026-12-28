<script lang="ts">
    import { faXmark } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { fade } from "svelte/transition";
    import { clickOutside, quickFocus } from "../util/directives";

    interface Props {
        shown?: boolean;
        titleText: string;
        closeText?: string;
        close?: (() => void) | null;
        children?: import('svelte').Snippet;
    }

    let {
        shown = $bindable(false),
        titleText,
        closeText = "Close",
        close = null,
        children
    }: Props = $props();

    function _close() {
        if (close == null) {
            shown = false;
        } else {
            close();
        }
    }
</script>

<svelte:body onkeydown={(e) => (e.key == "Escape" ? _close() : undefined)} />

{#if shown}
    <div transition:fade={{ duration: 100 }} class="outer-wrapper">
        <div class="content-wrapper" use:clickOutside onclick_outside={_close}>
            <div class="title-wrapper">
                <span>{titleText}</span>
                <button class="x" onclick={_close}> <Fa icon={faXmark} size="1.5x" /> </button>
            </div>
            <div class="scroll-wrapper" tabindex="-1" use:quickFocus>
                {@render children?.()}
            </div>
            <button class="close" onclick={_close}> {closeText} </button>
        </div>
    </div>
{/if}

<style>
    .outer-wrapper {
        position: fixed;

        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
        z-index: var(--modal-zi);

        display: flex;
        align-items: center;
        justify-content: center;

        background: var(--modal-bg-color);
    }

    .content-wrapper {
        background: var(--fg-color);

        border-radius: 8px;

        display: flex;
        flex-direction: column;
        height: auto;
        max-height: calc(100% - var(--lg-gap) * 2);
        max-width: calc(100% - var(--lg-gap) * 2);
        position: relative;

        box-shadow: -2px 2px 10px 3px rgba(0, 0, 0, 10%);
    }

    .title-wrapper {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: var(--vl-font-size);
        font-weight: bold;

        padding: var(--lg-gap);
        padding-bottom: 0;
        margin-bottom: var(--lg-gap);
    }

    .x {
        border: none;
        background: none;
        cursor: pointer;
    }

    .scroll-wrapper {
        padding: var(--lg-pad) 0;
        padding-top: 0;

        max-height: 100%;
        overflow-y: auto;
        overflow-x: auto;
    }

    .scroll-wrapper:focus-visible,
    .scroll-wrapper:focus {
        outline: none;
    }

    .scroll-wrapper > :global(*) {
        padding-left: var(--lg-pad);
        padding-right: var(--lg-pad);
    }

    .close {
        background: var(--theme-color);
        color: var(--theme-text-color);
        font-weight: bold;

        border: none;
        border-radius: 0 0 8px 8px;

        padding: var(--lg-pad);

        cursor: pointer;
    }
</style>
