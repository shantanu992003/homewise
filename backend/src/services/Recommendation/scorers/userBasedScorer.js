const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getInteractionWeight } = require('../utils/explanations');

/**
 *  With 2 user vectors, calculate similarity through cosine similarity
 * @param vecA
 * @param vecB
 * @returns similarity value
 */
function cosineSimilarity(vecA, vecB) {
  let dot = 0, magA = 0, magB = 0;
  const keys = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
  for (const key of keys) {
    const a = vecA[key] || 0;
    const b = vecB[key] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Returns the score of a user with a property to be used as a factor for machine learning
 * @param userId
 * @param interactedIds
 * @returns UserScore
 */
async function computeUserBasedScores(userId, interactedIds) {
  // Get all interactions for a user
  const allInteractions = await prisma.userInteraction.findMany({
    where: {
      interactionType: { in: ['SAVE', 'VIEW'] }
    },
    select: { userId: true, propertyId: true, interactionType: true }
  });

  // For each interaction, get the weight of the interaction and calculate total weight for each user and each property, making the user vecotrs
  const userVectors = {};
  for (const { userId: uid, propertyId, interactionType } of allInteractions) {
    if (!propertyId) continue;
    const weight = getInteractionWeight(interactionType);
    if (!userVectors[uid]) userVectors[uid] = {};
    userVectors[uid][propertyId] = (userVectors[uid][propertyId] || 0) + weight;
  }

  // Get the vector of current user
  const targetVector = userVectors[userId];
  if (!targetVector) return { scores: {} };


  // Compare each user to the current user
  const scores = {};
  for (const [otherId, otherVec] of Object.entries(userVectors)) {
    if (otherId === userId) continue;
    const sim = cosineSimilarity(targetVector, otherVec);

    // For each property, we add similarity constant * interaction value
    for (const [pid, weight] of Object.entries(otherVec)) {
      if (interactedIds.includes(pid)) continue;
      scores[pid] = (scores[pid] || 0) + sim * weight;
    }
  }

  // Normalisation
  const entries = Object.entries(scores);
  const maxScore = entries.length ? Math.max(...entries.map(([_, v]) => v)) : 1;
  const normalized = {};
  for (const [pid, score] of entries) {
    normalized[pid] = score / maxScore;
  }
  return { scores: normalized };
}

module.exports = { computeUserBasedScores };
