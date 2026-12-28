<script lang="ts">
    import { untrack } from "svelte";
    import { interactivity } from "@threlte/extras";
    import { JUNCTION_HEIGHTS, JUNCTION_TYPES } from "./PowerPlayVis.svelte";
    import { INCH_TO_METER, fPos3 } from "../Field.svelte";
    import { T, useTask, useThrelte } from "@threlte/core";
    import type * as THREE from "three";
    import type { ConeLayout } from "../../../../graphql/generated/graphql-operations";

    interface Props {
        cones: ConeLayout;
        hoverPos?: [number, number] | null;
        hoverJunction?: number | null;
    }

    let { cones, hoverPos = $bindable(null), hoverJunction = $bindable(null) }: Props = $props();

    interactivity({
        // Only return the first hit
        filter: (hits) => hits.slice(0, 1),
    });

    let ctx = useThrelte();
    let size = $derived(ctx.size);
    let camera = $derived(ctx.camera);

    let target: THREE.Object3D | null = null;

    function updatePosition() {
        if (!target) return;

        let position = target.position.clone();
        position.project($camera);
        let screenX = 0.5 * ((position.x + 1) * $size.width);
        let screenY = 0.5 * ((-position.y + 1) * $size.height);
        hoverPos = [screenX, screenY];
        hoverJunction = target.userData.junctionNumber;
    }

    function handleHit(e: { object: THREE.Object3D }) {
        target = e.object;
        updatePosition();
    }

    function handleOut() {
        target = null;
        hoverPos = null;
    }

    useTask(updatePosition);

    const LOCS: [number, number][] = [
        [0.25, 0.25],
        [5.75, 5.75],
        [5.75, 0.25],
        [0.25, 5.75],
    ];

    // Read once, as before: switching between all and auto cones keeps the first layout's counts.
    let counts = untrack(() => [
        cones.redNearTerminal,
        cones.redFarTerminal,
        cones.blueNearTerminal,
        cones.blueFarTerminal,
    ]);
</script>

{#each [...Array(5).keys()] as x}
    {#each [...Array(5).keys()] as y}
        {const type = $derived(JUNCTION_TYPES[x][y])}
        {const junctionHeight = $derived(JUNCTION_HEIGHTS[type])}
        {const height = $derived(
            Math.max(junctionHeight, cones.junctions[x][y].length * 1.25 + 2.75)
        )}

        <T.Mesh
            position={fPos3(x + 1, y + 1, height / 2)}
            visible={false}
            userData.junctionNumber={x * 5 + y}
            onpointerenter={handleHit}
            onpointerleave={handleOut}
        >
            <T.CylinderGeometry
                args={[3 * INCH_TO_METER, 3 * INCH_TO_METER, height * INCH_TO_METER, 20]}
            />
        </T.Mesh>
    {/each}
{/each}

{#each LOCS as [x, y], i}
    {const height = $derived(counts[i] * 1.25 + 3.75)}
    {#if counts[i]}
        <T.Mesh
            position={fPos3(x, y, height / 2)}
            visible={false}
            userData.junctionNumber={-i - 1}
            onpointerenter={handleHit}
            onpointerleave={handleOut}
        >
            <T.CylinderGeometry
                args={[3 * INCH_TO_METER, 3 * INCH_TO_METER, height * INCH_TO_METER, 20]}
            />
        </T.Mesh>
    {/if}
{/each}
