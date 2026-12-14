import { getNewBlogPost } from "$lib/server/newBlogPost";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = () => {
    return { newPost: getNewBlogPost() };
};
