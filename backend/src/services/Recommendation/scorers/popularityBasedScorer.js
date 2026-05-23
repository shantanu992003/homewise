const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getInteractionWeight } = require('../utils/explanations');

/**
 * Gets the popularity scores of properties normalised to be a factor for the machine learning
 * @returns scores of popularity of each property
 */
async function computePopularityScores() {
  // load all properties with their interactions
  const props = await prisma.property.findMany({
    select: {
      id: true,
      interactions: {
        select: {
          interactionType: true,
          timestamp: true,
        },
      },
    },
  });

  // For each interaction, we just add the interaction weight into the property
  const raw = {};
  for (const { id, interactions } of props) {
    let weightSum = 0;
    for (const { interactionType } of interactions) {
      weightSum += getInteractionWeight(interactionType);
    }
    raw[id] = weightSum;
  }

  // find max so we can normalize into [0,1]
  const maxRaw = Math.max(...Object.values(raw), 0);

  // Apply Laplace smoothing, allows for no 0 scores, stability, no divide by zero etc and also normalise the popularity
  const scores = {};
  for (const id of Object.keys(raw)) {
    scores[id] = (raw[id] + 1) / (maxRaw + 1);
  }

  return { scores };
}

module.exports = { computePopularityScores };
