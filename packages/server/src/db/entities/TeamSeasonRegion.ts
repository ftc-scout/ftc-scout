import { Season } from "@ftc-scout/common";
import { BaseEntity, Column, Entity, Index, PrimaryColumn } from "typeorm";

/**
 * A team's home region in a season (FIRST's homeRegion). Advancement eligibility goes by it, since
 * teams get reassigned between seasons (a Portuguese team in the Netherlands region for one
 * season), and Team.regionCode is only the latest season's.
 */
@Entity()
export class TeamSeasonRegion extends BaseEntity {
    @PrimaryColumn("smallint")
    season!: Season;

    @PrimaryColumn("int")
    @Index()
    teamNumber!: number;

    @Column("varchar", { nullable: true })
    regionCode!: string | null;

    /** Whether the season's home regions have been saved (with the season's teams). */
    static async loaded(season: Season): Promise<boolean> {
        return TeamSeasonRegion.existsBy({ season });
    }
}
