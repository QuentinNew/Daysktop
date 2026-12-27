-- CreateTable
CREATE TABLE "media_groups" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,

    CONSTRAINT "media_groups_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "media_groups" ADD CONSTRAINT "media_groups_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
