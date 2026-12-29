import type { Writable } from "svelte/store";
import type { Attachment } from "svelte/attachments";

// Attachments: `{@attach clickOutside(close)}` on an element.

/** Calls `callback` on a click anywhere outside the element. */
export function clickOutside(callback: () => void): Attachment<HTMLElement> {
    return (node) => {
        const handleClick = (event: MouseEvent) => {
            if (!node.contains(event.target as Node | null) && !event.defaultPrevented) {
                callback();
            }
        };

        document.addEventListener("click", handleClick, true);
        return () => document.removeEventListener("click", handleClick, true);
    };
}

export const quickFocus: Attachment<HTMLElement> = (node) => {
    node.focus();
};

export const stickTableHead: Attachment<HTMLElement> = (node) => {
    let table = node.parentElement!;
    let content = document.getElementById("content")!;
    content?.addEventListener("scroll", listener);

    function listener() {
        let requiredOff =
            content.getBoundingClientRect().top - table.getBoundingClientRect().top - 1;

        let firstRow = table.lastChild?.firstChild as HTMLElement | null;
        let minTableHeight = firstRow?.clientHeight ?? 48;
        requiredOff = Math.min(
            requiredOff,
            table.clientHeight - node.clientHeight - minTableHeight
        );

        if (requiredOff > 0) {
            node.style.setProperty("transform", `translateY(${requiredOff}px)`);
            node.classList.add("sticking");
        } else {
            node.style.removeProperty("transform");
            node.classList.remove("sticking");
        }
    }

    return () => {
        content?.removeEventListener("scroll", listener);
        node.style.removeProperty("transform");
        node.classList.remove("sticking");
    };
};

/** Focuses the element when `store` becomes `myNum`, and sets it to `myNum` when it gets focus. */
export const watchForFocus =
    ({ store, myNum }: { store: Writable<number>; myNum: number }): Attachment<HTMLElement> =>
    (node) => {
        let firstFire = true;
        let destroySub = store.subscribe((n) => {
            if (myNum == n && !firstFire) {
                node.focus();
            }
            // Don't trigger focus on our first read because it is just the start of the subscription
            firstFire = false;
        });

        function focusIn() {
            store.set(myNum);
        }

        node.addEventListener("focusin", focusIn);

        return () => {
            destroySub();
            node.removeEventListener("focusin", focusIn);
        };
    };

/** Calls `callback` when the focus leaves the element and everything in it. */
export const focusWithinOut =
    (callback: () => void): Attachment<HTMLElement> =>
    (node) => {
        function focusOut(e: FocusEvent) {
            let currTarget = e.currentTarget as HTMLElement | null;
            let relTarget = e.relatedTarget as Node | null;
            if (!currTarget?.contains(relTarget)) {
                callback();
            }
        }

        node.addEventListener("focusout", focusOut);
        return () => node.removeEventListener("focusout", focusOut);
    };
