DROP INDEX "entries_user_id_local_date_key";

ALTER TABLE "entries" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "entries_user_id_local_date_position_key" ON "entries"("user_id", "local_date", "position");
