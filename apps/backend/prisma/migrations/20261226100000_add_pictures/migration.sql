-- CreateEnum
CREATE TYPE "PictureType" AS ENUM ('IMAGE', 'VIDEO');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "extend_calendar_to_pictures" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pictures_folder" TEXT;

-- CreateTable
CREATE TABLE "pictures" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "path" TEXT NOT NULL,
    "type" "PictureType" NOT NULL,
    "taken_at" TIMESTAMP(3) NOT NULL,
    "modified_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pictures_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pictures_user_id_path_key" ON "pictures"("user_id", "path");

-- AddForeignKey
ALTER TABLE "pictures" ADD CONSTRAINT "pictures_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
