<script lang="ts">
    import { run, createBubbler, preventDefault } from 'svelte/legacy';

    const bubble = createBubbler();
    import Fa from "$lib/components/ui/Fa.svelte";
    import { faEdit } from "@fortawesome/free-solid-svg-icons";
    import type { StatSet, FilterVal } from "@ftc-scout/common";
    import ChooseStatsModal from "../choose-stats/ChooseStatsModal.svelte";

    type T = $$Generic;

    interface Props {
        val: FilterVal;
        stats: StatSet<T>;
        varOnly?: boolean;
    }

    let { val = $bindable(), stats, varOnly = false }: Props = $props();

    let id: string | null = $state();
    let num: number | null = $state();

    function i(val: FilterVal) {
        if (val.ty == "lit") {
            id = null;
            num = val.lit;
        } else {
            id = val.id;
            num = null;
        }
    }

    function o(id: string | null, num: number | null) {
        val = id != null ? { ty: "var", id } : { ty: "lit", lit: num };
    }

    run(() => {
        i(val);
    });
    run(() => {
        o(id, num);
    });

    let shown = $state(false);
    let selectedStats = $derived(id ? [id] : []);

    function chooseStat(newId: string) {
        shown = false;
        id = id == newId ? null : newId;
    }
</script>

<ChooseStatsModal bind:shown {stats} {selectedStats} on:choose-stat={(e) => chooseStat(e.detail)} />

{#if varOnly || id != null}
    <div class="input-wrap">
        <input
            name="variable"
            type="text"
            readonly
            onmousedown={preventDefault(bubble('mousedown'))}
            onclick={preventDefault(() => (shown = true))}
            onkeypress={(e) => {
                if (e.key == "Enter") {
                    e.preventDefault();
                    shown = true;
                }
            }}
            value={id ? stats.getStat(id).columnName : ""}
            class="non-form"
        />
        <span class="icon"> <Fa icon={faEdit} /> </span>
    </div>
{:else}
    <div class="input-wrap separate">
        <input type="number" bind:value={num} class="non-form" />
        <button class="icon" onclick={() => (shown = true)}> <Fa icon={faEdit} /> </button>
    </div>
{/if}

<style>
    input {
        width: 20ch;

        height: 100%;
        border-radius: 0;
        border: none;
        border-left: 1px solid var(--sep-color);
        border-right: 1px solid var(--sep-color);

        padding-top: var(--sm-pad);
        padding-bottom: var(--sm-pad);
    }

    @media (max-width: 800px) {
        input {
            width: 15ch;
        }
    }

    .input-wrap {
        position: relative;
    }

    .input-wrap.separate input {
        padding-right: 2em;
    }

    .input-wrap .icon {
        position: absolute;
        right: var(--md-gap);
        top: 0;
        bottom: 0;

        display: flex;
        align-items: center;

        user-select: none;
        pointer-events: none;
    }

    .input-wrap.separate .icon {
        pointer-events: inherit;
        cursor: pointer;
    }

    button {
        background: none;
        border: none;
        font-size: inherit;
        font-family: inherit;
        color: inherit;
    }
</style>
