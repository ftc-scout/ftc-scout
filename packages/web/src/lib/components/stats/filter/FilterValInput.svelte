<script generics="T" lang="ts">
    import Fa from "$lib/components/ui/Fa.svelte";
    import { faEdit } from "@fortawesome/free-solid-svg-icons";
    import type { StatSet, FilterVal } from "@ftc-scout/common";
    import ChooseStatsModal from "../choose-stats/ChooseStatsModal.svelte";

    interface Props {
        val: FilterVal;
        stats: StatSet<T>;
        varOnly?: boolean;
    }

    let { val = $bindable(), stats, varOnly = false }: Props = $props();

    // A stat (id) or a number (num). Both follow the value; choosing a stat or typing a number
    // replaces it.
    let id = $derived(val.ty == "var" ? val.id : null);
    let num = $derived(val.ty == "lit" ? val.lit : null);

    function set(id: string | null, num: number | null) {
        val = id != null ? { ty: "var", id } : { ty: "lit", lit: num };
    }

    let shown = $state(false);
    let selectedStats = $derived(id ? [id] : []);

    function chooseStat(newId: string) {
        shown = false;
        set(id == newId ? null : newId, num);
    }
</script>

<ChooseStatsModal bind:shown {stats} {selectedStats} onchoosestat={chooseStat} />

{#if varOnly || id != null}
    <div class="input-wrap">
        <input
            name="variable"
            type="text"
            readonly
            onmousedown={(e) => e.preventDefault()}
            onclick={(e) => {
                e.preventDefault();
                shown = true;
            }}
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
        <input type="number" bind:value={() => num, (n) => set(null, n)} class="non-form" />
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
