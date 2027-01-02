import { MigrationInterface, QueryRunner } from "typeorm";

export class PrivateSchema1798904097321 implements MigrationInterface {
    async up(queryRunner: QueryRunner) {
        await queryRunner.query(`SET LOCAL lock_timeout = '10s'`);
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS private`);
        for (let table of ["analytics", "api_req"]) {
            if (await queryRunner.hasTable(`public.${table}`)) {
                await queryRunner.query(`ALTER TABLE public.${table} SET SCHEMA private`);
            }
        }
    }

    async down(queryRunner: QueryRunner) {
        await queryRunner.query(`ALTER TABLE private.analytics SET SCHEMA public`);
        await queryRunner.query(`ALTER TABLE private.api_req SET SCHEMA public`);
        await queryRunner.query(`DROP SCHEMA private`);
    }
}
