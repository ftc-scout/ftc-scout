import { Season } from "@ftc-scout/common";
import { BaseEntity, Column, DeepPartial, Entity, PrimaryColumn } from "typeorm";
import { r2PublicUrl } from "../../r2";
import { ListedAvatar } from "../../ftc-api/get-avatars";

// A team's current avatar.
@Entity()
export class TeamAvatar extends BaseEntity {
    @PrimaryColumn("int")
    teamNumber!: number;

    @Column()
    uuid!: string;

    // The newest season whose stylesheet lists this avatar.
    @Column("smallint")
    season!: Season;

    @Column("text")
    sourceUrl!: string;

    // Whether the image has been copied to R2.
    @Column("boolean", { default: false })
    mirrored!: boolean;

    get url(): string {
        return this.r2Url ?? this.sourceUrl;
    }

    get r2Url(): string | null {
        return this.mirrored ? r2PublicUrl(this.storageKey) : null;
    }

    // FIRST keeps the uuid when an avatar carries over to a new season, so the key has no season.
    // Cloudflare only caches known extensions by default, so keep .png or every view is an R2 read.
    get storageKey(): string {
        return `avatars/${this.teamNumber}_${this.uuid}.png`;
    }

    static fromListed(teamNumber: number, season: Season, listed: ListedAvatar): TeamAvatar {
        return TeamAvatar.create({
            teamNumber,
            season,
            uuid: listed.uuid,
            sourceUrl: listed.url,
            mirrored: false,
        } satisfies DeepPartial<TeamAvatar>);
    }
}
