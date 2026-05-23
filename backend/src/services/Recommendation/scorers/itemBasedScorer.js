const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getInteractionWeight } = require('../utils/explanations');

/**
 * Returns the item score to be used as a factor for machine learning
 * @param interactedIds
 * @returns itemScore
 */
async function computeItemBasedScores(interactedIds) {
  const scores = {};
  for (const pid of interactedIds) {
    // We get all interactions of properties interacted by user 
    const coInteractions = await prisma.userInteraction.findMany({
      where: {
        propertyId: pid,
        interactionType: { in: ['SAVE', 'VIEW'] }
      },
      select: { userId: true }
    });

    // We get the users of these interactions
    const users = coInteractions.map(i => i.userId);

    // We get interactions of these other users that the current user hasnt interacted with
    const neighborInteractions = await prisma.userInteraction.findMany({
      where: {
        userId: { in: users },
        interactionType: { in: ['SAVE', 'VIEW'] },
        NOT: { propertyId: pid }
      },
      select: { propertyId: true, interactionType: true }
    });

    // We accumulate the score for each property
    for (const { propertyId, interactionType } of neighborInteractions) {
      const weight = getInteractionWeight(interactionType);
      scores[propertyId] = (scores[propertyId] || 0) + weight;
    }
  }

  const sorted = Object.entries(scores).sort(([, a], [, b]) => b - a)

  //  Normalization
  const maxScore = sorted.length ? Math.max(...sorted.map(([_, v]) => v)) : 1;
  const normalized = {};
  for (const [pid, score] of sorted) {
    normalized[pid] = score / maxScore;
  }

  return { scores: normalized };
}

module.exports = { computeItemBasedScores };
