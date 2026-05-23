const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Get the interactions of a user
 * @param userId
 * @returns Interactions
 */
async function getUserInteractions(userId) {
  return prisma.userInteraction.findMany({
    where: { userId },
    select: { propertyId: true, interactionType: true, metadata: true },
  });
}



module.exports = { getUserInteractions };
