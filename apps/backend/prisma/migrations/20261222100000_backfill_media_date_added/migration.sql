-- The date added of existing media becomes the first day of their first assigned month.
UPDATE "media"
SET "created_at" = "first_months"."date"
FROM (
  SELECT "media_id", MIN(MAKE_DATE("year", "month", 1)) AS "date"
  FROM "media_months"
  GROUP BY "media_id"
) AS "first_months"
WHERE "first_months"."media_id" = "media"."id";
