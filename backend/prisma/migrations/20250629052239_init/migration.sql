-- AlterTable
ALTER TABLE "user_interactions" ADD COLUMN     "metadata" JSONB,
ALTER COLUMN "propertyId" DROP NOT NULL;
