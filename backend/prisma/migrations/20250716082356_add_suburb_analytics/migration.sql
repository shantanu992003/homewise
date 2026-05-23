-- CreateTable
CREATE TABLE "suburbs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "description" TEXT,
    "medianHousePrice" INTEGER,
    "medianUnitPrice" INTEGER,
    "population" INTEGER,
    "schoolRating" DOUBLE PRECISION,
    "transportScore" DOUBLE PRECISION,
    "amenityScore" DOUBLE PRECISION,
    "crimeRate" DOUBLE PRECISION,
    "unemploymentRate" DOUBLE PRECISION,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suburbs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "suburbs_name_key" ON "suburbs"("name");
