<script lang="ts">
    import type { AwardType } from "../graphql/generated/graphql-operations";
    import { prettyPrintAwardPlacementParts } from "../printers/award";

    interface Props {
        award: {
            type: AwardType;
            placement: number;
            personName?: string | null;
        };
        season?: number | null;
        comma: boolean;
    }

    let { award, season = null, comma }: Props = $props();

    let [typeName, placement] = $derived(
        prettyPrintAwardPlacementParts(
            award.type,
            award.placement,
            award.personName ?? null,
            season ?? null
        )
    );
</script>

<b>{typeName}</b>
{placement + (comma ? ", " : "")}
