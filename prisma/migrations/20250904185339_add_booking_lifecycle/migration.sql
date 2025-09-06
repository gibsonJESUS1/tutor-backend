-- AlterTable
ALTER TABLE "public"."Booking" ADD COLUMN     "canceledAt" TIMESTAMP(3),
ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "isPaid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "parentConfirmedComplete" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tutorConfirmedComplete" BOOLEAN NOT NULL DEFAULT false;
