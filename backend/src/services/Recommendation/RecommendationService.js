/* eslint-disable jsdoc/require-param */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const { computeItemBasedScores } = require('./scorers/itemBasedScorer');
const { computeUserBasedScores } = require('./scorers/userBasedScorer');
const { computePopularityScores } = require('./scorers/popularityBasedScorer');
const { computeMlBasedScores } = require('./scorers/mlBasedScorer');

const { getUserInteractions } = require('./utils/data');
const { buildPropertyWeightMap } = require('./utils/explanations');
const { meetsHardPreferences } = require('./utils/preferences');
const { generateExplanations } = require('./utils/explanations');


/**
 * Relaxes toggles for fillback
 * @returns disabled toggles
 */
function relaxSoftToggles(prefs = {}) {
  return {
    ...prefs,
    capitalGrowthPotentialEnabled: false,
    rentalYieldEnabled: false,
    schoolProximityEnabled: false,
    transportProximityEnabled: false,
  };
}


function coreOnly(prefs = {}) {
  return {
    ...prefs,
    capitalGrowthPotentialEnabled: false,
    rentalYieldEnabled: false,
    schoolProximityEnabled: false,
    transportProximityEnabled: false,
  };
}
/**
 * Recommendation System Class
 */
class RecommendationService {
  /**
   * Gets recommendation based on ML model
   * @param userId
   * @returns properties
   */
  static async getRecommendations(userId) {
    // Cold-start for unauthenticated user
    if (!userId) {
      return this.coldStartByPopularity();
    }

    // Build user context (interactions, prefs, exclusions, recent searches) for personisation
    const ctx = await this.gatherContext(userId);

    // If there is no interactions then we give popularity again
    if (ctx.interactedIds && ctx.interactedIds.length === 0) {
      return this.coldStartByPopularity();
    }

    // Compute scoring signals and put in context
    Object.assign(ctx, await this.computeAllScores(ctx));

    // Build and hard-filter candidate set
    const savedIds = new Set(
      (
        await prisma.savedProperty.findMany({
          where: { userId },
          select: { propertyId: true },
        })
      ).map((p) => p.propertyId)
    );

    

    // Candidates are properties already interacted by user and popular properties to be sorted to decrease load
    const popularIds = await this.topPopular(500);
    const candidateIds = Array.from(new Set([
      ...ctx.interactedIds.map(String),
      ...popularIds.map(String)
    ]));

    // Get the properties that are not excluded by the filters, not saved already and 
    let candidates = await prisma.property.findMany({
      where: { id: { in: candidateIds } },
    });
    candidates = candidates
      .filter(p => !savedIds.has(p.id))
      .filter(p => meetsHardPreferences(ctx.prefs, p));

    // ML scoring & explanations on filtered set
    const { scores: mlScores, explanations: mlExplanations } =
      await computeMlBasedScores(userId, candidates, ctx);

    ctx.mlScores       = mlScores;  
    ctx.mlExplanations = mlExplanations;

    // Rank by ML score, take top-N before any further filter
    const topMlIds = Object.entries(mlScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 100)
      .map(([id]) => id);

    // Fetch those top ML, apply preferences
    let finalProps = await prisma.property.findMany({
      where: { id: { in: topMlIds } },
    });
    finalProps = finalProps
      .filter((p) => meetsHardPreferences(ctx.prefs, p))
      .sort((a, b) => mlScores[b.id] - mlScores[a.id])
      .slice(0, 10);


    // Generate final explanations
    const explained = await generateExplanations(finalProps, {
      ...ctx,
      mlScores,
      mlExplanations,
      viewedIds: ctx.viewedIds,
    });

    // Fill with fallbacks if less than 10 properties were filled
    return this.fillFallbacks(explained, ctx.viewedIds, savedIds, ctx.prefs);
  }

  /**
   * Computes the scores of all our scorers
   * @param userId
   * @param interactedIds
   * @param lastSearches
   * @returns scores of popularity of each property
   */
  static async computeAllScores({ userId, interactedIds, lastSearches }) {
    const [
      { scores: userCFScore },
      { scores: itemCFScore },
      { scores: popularityScore}
    ] = await Promise.all([
      computeUserBasedScores(userId, interactedIds),
      computeItemBasedScores(interactedIds, lastSearches),
      computePopularityScores(interactedIds),
    ]);

    return {
      userCFScore,
      itemCFScore,
      popularityScore,
    };
  }

  /**
   * Gets the context of the user for the user vector
   * @param userId
   * @returns context
   */
  static async gatherContext(userId) {
    const interactions = await getUserInteractions(userId);
    const { weightMap } = buildPropertyWeightMap(interactions);
    const interactedIds = Object.keys(weightMap);
    const viewedIds = interactions
      .filter(i => i.interactionType === 'VIEW' && i.propertyId)
      .map(i => i.propertyId);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { preferences: true },
    });
    const prefs = user?.preferences || {};
    return { userId, prefs, interactedIds, viewedIds };
  }
  /**
   * Fills recommended properties with popular ones if our model fails to populate the front page
   * @param explainedProps
   * @param viewedIds
   * @param savedIds
   * @returns recommended properties
   */
  static async fillFallbacks(explainedProps, viewedIds, savedIds, prefs) {
    viewedIds = Array.isArray(viewedIds) ? viewedIds : [];
    savedIds = savedIds instanceof Set ? savedIds : new Set();

    const explainedIds = explainedProps.map((p) => p.id);
    if (explainedProps.length >= 10) return explainedProps;

    const needed = 10 - explainedProps.length;
    const { scores: popScores } = await computePopularityScores([]);

    // get popularity in order
    const popOrdered = Object.entries(popScores)
      .sort(([, a], [, b]) => b - a)
      .map(([id]) => id);

    // fetch in batches until we have enough filtered fallbacks
    const batchIds = popOrdered.filter(
     (id) => !explainedIds.includes(id) && !savedIds.has(id)
    );

    const fallbackProps = await prisma.property.findMany({
      where: { id: { in: batchIds } },
    });

    // Stage 1: We respect the hard preferences
    const stage1 = [];
    for (const p of fallbackProps) {
      if (!prefs || meetsHardPreferences(prefs, p)) {
        stage1.push(p);
        if (stage1.length >= needed) break;
      }
    }

    // Stage 2: if still short, ignore prefs but keep exclusions & dedupe
    let remaining = needed - stage1.length;
    const stage1Ids = new Set(stage1.map((p) => p.id));
    const stage2 = [];
    if (remaining > 0) {
      const relaxed = relaxSoftToggles(prefs);
      for (const p of fallbackProps) {
        if (stage1Ids.has(p.id)) continue;
        if (!prefs || meetsHardPreferences(relaxed, p)) {
          stage2.push(p);
          remaining -= 1;
          if (remaining <= 0) break;
        }
      }
    }
      const filteredFallbacks = [...stage1, ...stage2];
        const finalList = [
      ...explainedProps,
      ...filteredFallbacks.map((p) => ({
        ...p,
        recommendedBefore: viewedIds.includes(p.id),
        explanations: ['popular across the platform — interact more for better recommendations'],
        isFallback: true,
      })),
    ];  

    // Final safety: enforce core constraints on everything we return
    const prefsCore = coreOnly(prefs);
    return finalList.filter((p) => !prefs || meetsHardPreferences(prefsCore, p));
  }

 
  /**
   * Fills recommended properties with popular ones due to lack of interactions or log in
   * @returns recommended properties
   */
  static async coldStartByPopularity() {
    const { scores: popScores } = await computePopularityScores([]);
    const topIds = Object.entries(popScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([id]) => id);

    const props = await prisma.property.findMany({
      where: { id: { in: topIds } },
    });

    return props.map((p) => ({
      ...p,
      isFallback: true,
      explanations: ['popular across the platform — interact more for better recommendations'],
    }));
  }

  /**
   * Gets popular properties
   * @param limit
   * @returns popular properties
   */
  static async topPopular(limit) {
    const { scores: popScores } = await computePopularityScores([]);
    return Object.entries(popScores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([id]) => id);
  }
}

module.exports = RecommendationService;
