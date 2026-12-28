<script lang="ts">
    import {
        faBinoculars,
        faCalendarAlt,
        faClose,
        faCode,
        faGavel,
        faHashtag,
        faHome,
        faInfoCircle,
        faTrophy,
        faEnvelope,
        faServer,
        faHandHoldingDollar,
    } from "@fortawesome/free-solid-svg-icons";
    import { faGithub, faDiscord } from "@fortawesome/free-brands-svg-icons";
    import SidebarItem from "./SidebarItem.svelte";
    import { sidebarOpen } from "./Sidebar.svelte";
    import Fa from "$lib/components/ui/Fa.svelte";
    import IconSidebarItem from "./IconSidebarItem.svelte";
    import { EMAIL, DISCORD, STATUS, GITHUB, DONATIONS } from "../../constants";
    import { CURRENT_SEASON } from "@ftc-scout/common";
    import Sponsor from "./Sponsor.svelte";
    import { page } from "$app/stores";
    import { onMount } from "svelte";
    import { loadSeenBlogPosts, seenBlogPosts } from "$lib/blogSeen";

    onMount(loadSeenBlogPosts);

    let newPosts = $derived(($page.data.newPosts ?? []) as { slug: string }[]);
    let unseenCount = $derived(
        $seenBlogPosts ? newPosts.filter((post) => !$seenBlogPosts?.includes(post.slug)).length : 0
    );
</script>

<b>
    <span>Navigate</span>
    <button onclick={() => ($sidebarOpen = false)}>
        <Fa icon={faClose} size="1.75x" style="margin-right: var(--md-gap)" />
    </button>
</b>

<SidebarItem icon={faHome} name="Home" link="/" strict />
<SidebarItem icon={faCalendarAlt} name="Events" link="/events/{CURRENT_SEASON}" />
<SidebarItem icon={faHashtag} name="Teams" link="/teams" />
<SidebarItem icon={faTrophy} name="Season Records" link="/records/{CURRENT_SEASON}/teams" />

<hr />

<SidebarItem
    icon={faBinoculars}
    name="The Scouting Report"
    link="/blog"
    badge={unseenCount ? `${unseenCount}` : null}
/>

<hr />

<SidebarItem icon={faInfoCircle} name="About" link="/about" />
<SidebarItem
    icon={faHandHoldingDollar}
    name="Donate"
    link={DONATIONS}
    newTab={true}
    internal={false}
/>
<SidebarItem icon={faGavel} name="Privacy Policy" link="/privacy" />
<SidebarItem icon={faCode} name="API" link="/api" />

<hr />

<div class="icons">
    <IconSidebarItem icon={faGithub} name="Github" link={GITHUB} newTab />
    <IconSidebarItem icon={faDiscord} name="Discord" link={DISCORD} newTab />
    <IconSidebarItem icon={faEnvelope} name="Email" link="mailto:{EMAIL}" />
    <IconSidebarItem icon={faServer} name="Status" link={STATUS} newTab />
</div>

<hr />

<Sponsor />

<style>
    hr,
    .icons {
        margin-bottom: var(--lg-gap);
    }

    b {
        display: none;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--lg-gap);

        font-size: var(--vl-font-size);
        font-weight: 600;
    }

    @media (max-width: 1500px) {
        b {
            display: flex;
        }
    }

    button {
        background: none;
        border: none;
    }

    .icons {
        display: flex;
        align-items: center;
        justify-content: space-around;
    }
</style>
