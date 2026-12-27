// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
    namespace App {
        interface Error {
            message: string;
            retryAfter?: number | undefined;
        }
        // interface Locals {}
        // interface PageData {}
        // interface Platform {}
    }
}

export {};
