/*
  Warnings:

  - You are about to drop the `AvailabilityOneOff` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `AvailabilityWeekly` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."AvailabilityOneOff" DROP CONSTRAINT "AvailabilityOneOff_tutorId_fkey";

-- DropForeignKey
ALTER TABLE "public"."AvailabilityWeekly" DROP CONSTRAINT "AvailabilityWeekly_tutorId_fkey";

-- DropTable
DROP TABLE "public"."AvailabilityOneOff";

-- DropTable
DROP TABLE "public"."AvailabilityWeekly";

-- CreateTable
CREATE TABLE "public"."TutorWeeklySlot" (
    "id" TEXT NOT NULL,
    "tutorId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "time" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TutorWeeklySlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TutorOneOffSlot" (
    "id" TEXT NOT NULL,
    "tutorId" TEXT NOT NULL,
    "start" TIMESTAMP(3) NOT NULL,
    "end" TIMESTAMP(3),
    "isBooked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TutorOneOffSlot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TutorWeeklySlot_tutorId_weekday_time_idx" ON "public"."TutorWeeklySlot"("tutorId", "weekday", "time");

-- CreateIndex
CREATE INDEX "TutorOneOffSlot_tutorId_start_idx" ON "public"."TutorOneOffSlot"("tutorId", "start");

-- AddForeignKey
ALTER TABLE "public"."TutorWeeklySlot" ADD CONSTRAINT "TutorWeeklySlot_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "public"."TutorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TutorOneOffSlot" ADD CONSTRAINT "TutorOneOffSlot_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "public"."TutorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
