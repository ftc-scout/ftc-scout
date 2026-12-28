<script lang="ts">
    // Takes a whole Location.
    interface Props {
        venue?: string | null;
        city: string;
        state: string;
        country: string;
        __typename?: "Location" | undefined;
        latitude?: number | null;
        longitude?: number | null;
        link?: boolean;
    }

    let { venue = null, city, state, country, link = true }: Props = $props();

    let computedVenue = $derived(venue ? `${venue}, ` : "");
    let href = $derived(
        `https://www.google.com/maps/search/?api=1&query=${computedVenue}${city}, ${state}, ${country}`
    );
</script>

{#if link}
    <a {href} class="norm-link">
        {computedVenue.trim()}
        {city.trim()}, {state.trim()}, {country.trim()}
    </a>
{:else}
    {computedVenue.trim()} {city.trim()}, {state.trim()}, {country.trim()}
{/if}
