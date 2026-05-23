-- AlterTable
ALTER TABLE "user_preferences" ADD COLUMN     "capitalYieldEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "capitalYieldMin" DOUBLE PRECISION,
ADD COLUMN     "rentalYieldEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rentalYieldMin" DOUBLE PRECISION,
ADD COLUMN     "schoolProximityEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "schoolProximityMax" DOUBLE PRECISION,
ADD COLUMN     "transportProximityEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "transportProximityMax" DOUBLE PRECISION;
