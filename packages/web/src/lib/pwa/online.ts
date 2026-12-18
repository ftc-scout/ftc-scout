import { browser } from "$app/environment";
import { readable } from "svelte/store";

/** Whether the browser thinks it has a connection, kept up to date by the online/offline events. */
export const online = readable(true, (set) => {
    if (!browser) return;
    let update = () => set(navigator.onLine);
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => {
        removeEventListener("online", update);
        removeEventListener("offline", update);
    };
});
