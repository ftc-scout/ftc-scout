<script lang="ts" module>
    export const JType = {
        G: "G",
        L: "L",
        M: "M",
        H: "H",
    } as const;
    export type JType = (typeof JType)[keyof typeof JType];

    export const JUNCTION_TYPES = [
        [JType.G, JType.L, JType.G, JType.L, JType.G],
        [JType.L, JType.M, JType.H, JType.M, JType.L],
        [JType.G, JType.H, JType.G, JType.H, JType.G],
        [JType.L, JType.M, JType.H, JType.M, JType.L],
        [JType.G, JType.L, JType.G, JType.L, JType.G],
    ];

    export const JUNCTION_HEIGHTS = {
        [JType.G]: 0.56,
        [JType.L]: 13.5,
        [JType.M]: 23.5,
        [JType.H]: 33.5,
    };
</script>

<script lang="ts">
    import { Canvas } from "@threlte/core";
    import { ACESFilmicToneMapping } from "three";
    import Field from "../Field.svelte";
    import Camera from "../Camera.svelte";
    import PPTape from "./PPTape.svelte";
    import PpJunctions from "./PPJunctions.svelte";
    import Cones from "./Cones.svelte";
    import { Color } from "@ftc-scout/common";
    import type {
        ConeLayout,
        TeamMatchParticipation,
    } from "../../../../graphql/generated/graphql-operations";
    import Beacons from "./Beacons.svelte";
    import CircuitVis from "./CircuitVis.svelte";
    import Hover from "./HoverTarget.svelte";
    import HoverInfo from "./HoverInfo.svelte";

    interface Props {
        layout: ConeLayout;
        teams: TeamMatchParticipation[];
    }

    let { layout, teams }: Props = $props();
    let hoverPos: [number, number] | null = $state(null);
    let hoverJunction: number | null = $state(null);
</script>

<div>
    <!-- Threlte 6's default; Threlte 8 defaults to AgX, which washes out the cone colors. -->
    <Canvas toneMapping={ACESFilmicToneMapping}>
        <Cones cones={layout} color={Color.Red} />
        <Cones cones={layout} color={Color.Blue} />
        <Beacons cones={layout} />

        <CircuitVis cones={layout} color={Color.Red} />
        <CircuitVis cones={layout} color={Color.Blue} />

        <Hover cones={layout} bind:hoverPos bind:hoverJunction />

        <Field />
        <PPTape />
        <PpJunctions />
        <Camera />
    </Canvas>

    <HoverInfo {hoverPos} {hoverJunction} cones={layout} {teams} />
</div>

<style>
    div {
        width: 1200px;
        max-width: calc(100vw - var(--lg-gap) * 4);
        max-height: calc(100vh - var(--lg-gap) * 20);
        aspect-ratio: 16 / 9;
        margin: auto;
        position: relative;
    }
</style>
