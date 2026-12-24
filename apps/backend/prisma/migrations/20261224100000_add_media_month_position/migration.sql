ALTER TABLE "media_months" ADD COLUMN "position" INTEGER;

-- Existing media keep the order they were displayed in: by id within each month.
UPDATE "media_months"
SET "position" = "ranked"."position"
FROM (
  SELECT "media_months"."id",
    ROW_NUMBER() OVER (
      PARTITION BY "media"."user_id", "media_months"."year", "media_months"."month"
      ORDER BY "media"."id"
    ) - 1 AS "position"
  FROM "media_months"
  JOIN "media" ON "media"."id" = "media_months"."media_id"
) AS "ranked"
WHERE "ranked"."id" = "media_months"."id";

ALTER TABLE "media_months" ALTER COLUMN "position" SET NOT NULL;
