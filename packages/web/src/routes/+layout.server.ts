import { getNewBlogPosts } from "$lib/server/newBlogPost";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = () => {
    return { newPosts: getNewBlogPosts() };
};
