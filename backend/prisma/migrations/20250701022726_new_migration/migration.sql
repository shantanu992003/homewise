/*
  Warnings:

  - You are about to drop the column `capitalYieldEnabled` on the `user_preferences` table. All the data in the column will be lost.
  - You are about to drop the column `capitalYieldMin` on the `user_preferences` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "capitalGrowthPotential" DOUBLE PRECISION,
ADD COLUMN     "rentalYield" DOUBLE PRECISION,
ADD COLUMN     "schoolProximity" DOUBLE PRECISION,
ADD COLUMN     "transportProximity" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "user_preferences" DROP COLUMN "capitalYieldEnabled",
DROP COLUMN "capitalYieldMin",
ADD COLUMN     "capitalGrowthPotentialEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "capitalGrowthPotentialMin" DOUBLE PRECISION;
