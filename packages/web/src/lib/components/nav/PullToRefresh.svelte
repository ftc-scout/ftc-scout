<script lang="ts">
    import { onMount } from "svelte";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { faArrowRotateRight } from "@fortawesome/free-solid-svg-icons";

    // Our own drag to reload, because the browser doesn't do it

    /** How far the circle has to come down before letting go reloads. */
    const TRIGGER = 70;
    const MAX = 110;
    const SLOP = 10;

    let pull = $state(0);
    let dragging = $state(false);
    let reloading = $state(false);

    /** Touches in a modal, the focused team bar or a scrolled inner list aren't pulling the page. */
    function canPull(target: EventTarget | null, content: HTMLElement): boolean {
        for (let el = target as HTMLElement | null; el && el != content; el = el.parentElement) {
            let style = getComputedStyle(el);
            if (style.position == "fixed") return false;
            if (el.scrollTop > 0 && /auto|scroll/.test(style.overflowY)) return false;
        }
        return true;
    }

    onMount(() => {
        let content = document.getElementById("content");
        if (!content) return;

        let startX = 0;
        let startY: number | null = null;

        function reset() {
            startY = null;
            dragging = false;
            if (!reloading) pull = 0;
        }

        function start(e: TouchEvent) {
            reset();
            if (reloading || e.touches.length != 1 || content!.scrollTop > 0) return;
            if (!canPull(e.target, content!)) return;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        }

        function move(e: TouchEvent) {
            if (startY == null) return;
            if (e.touches.length != 1) return reset();
            let dx = e.touches[0].clientX - startX;
            let dy = e.touches[0].clientY - startY;
            if (!dragging) {
                // Scrolling down or sideways (a table, the back swipe): not a pull.
                if (dy < -SLOP || Math.abs(dx) > SLOP + Math.max(0, dy)) return reset();
                if (dy < SLOP || content!.scrollTop > 0) return;
                dragging = true;
            }
            pull = Math.max(0, Math.min(MAX, (dy - SLOP) / 2));
        }

        function end() {
            if (dragging && pull >= TRIGGER) {
                reloading = true;
                pull = TRIGGER;
                location.reload();
            }
            reset();
        }

        let opts = { passive: true };
        content.addEventListener("touchstart", start, opts);
        content.addEventListener("touchmove", move, opts);
        content.addEventListener("touchend", end, opts);
        content.addEventListener("touchcancel", reset, opts);
        return () => {
            content!.removeEventListener("touchstart", start);
            content!.removeEventListener("touchmove", move);
            content!.removeEventListener("touchend", end);
            content!.removeEventListener("touchcancel", reset);
        };
    });
</script>

<div
    class={['pull', { dragging, ready: pull >= TRIGGER, reloading }]}
    style:--pull="{pull}px"
    style:opacity={reloading ? 1 : Math.min(1, pull / TRIGGER)}
    aria-hidden="true"
>
    <span class="icon" style:rotate="{reloading ? 0 : pull * 4}deg">
        <Fa icon={faArrowRotateRight} />
    </span>
</div>

<style>
    .pull {
        --size: 38px;

        position: fixed;
        top: var(--navbar-size);
        left: 50%;
        z-index: calc(var(--navbar-zi) - 1);

        width: var(--size);
        height: var(--size);
        display: flex;
        align-items: center;
        justify-content: center;

        /* Hidden under the navbar until pulled */
        transform: translate(-50%, calc(var(--pull) - var(--size) - 4px));
        transition:
            transform 0.2s,
            opacity 0.2s,
            background-color 0.15s,
            color 0.15s;
        pointer-events: none;

        border-radius: 50%;
        background: var(--fg-color);
        color: var(--secondary-text-color);
        box-shadow: 0 2px 6px rgb(0 0 0 / 30%);
        font-size: var(--lg-font-size);
    }

    .dragging {
        transition:
            background-color 0.15s,
            color 0.15s;
    }

    .ready,
    .reloading {
        background: var(--theme-color);
        color: var(--theme-text-color);
    }

    .icon {
        display: flex;
    }

    .reloading .icon {
        animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .reloading .icon {
            animation: none;
        }
    }
</style>
