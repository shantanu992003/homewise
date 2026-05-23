const { featureDescriptions } = require('../../../config/mlFeatureMapping');

// These features are unhelpful as explanations and should be excluded
const REMOVE_EXP = new Set([
  'inBedroomRange',
  'transportProximityEnabled',
  'schoolProximityEnabled',
  'rentalYieldEnabled',
  'capitalGrowthEnabled',
  'matchRecentSuburb',
  'inPriceRange'
]);

/**
 * Returns value of interaction
 * @param type
 * @returns interaction weight
 */
function getInteractionWeight(type) {
  switch (type) {
    case 'SAVE':
      return 5;
    case 'VIEW':
      return 1;
    default:
      return 0;
  }
}

/**
 * From a flat list of { propertyId, type } interactions,
 * builds:
 *  • weightMap:  { [propertyId]: totalWeight }
 * @param interactions
 * @returns weightMap
 */
function buildPropertyWeightMap(interactions = []) {
  const weightMap = {};

  for (const { propertyId, type } of interactions) {
    // accumulate weight based on interaction for each property
    weightMap[propertyId] = (weightMap[propertyId] || 0) + getInteractionWeight(type);
  }

  return { weightMap };
}

/**
 * Generates explanations for a list of properties using SHAP scores.
 * Filters out irrelevant features and picks the top N meaningful ones.
 *
 * @param {Property[]} filteredProperties - The list of properties being returned.
 * @param {Object} context - Context including SHAP scores and viewed property IDs.
 * @returns {Property[]} The properties with explanations attached.
 */
function generateExplanations(filteredProperties, context) {
  const {
    mlExplanations = {},
    viewedIds = [],
  } = context; // The context is used for personalisation

  return filteredProperties.map((p) => {
    const pid = p.id;
    const shapMap = mlExplanations[pid] || {}; // ShapMap is shap values fo user to each property with each features, this is the personalisation

    const top = Object.entries(shapMap)
      // Remove weak and unwanted features
      .filter(([feature, value]) =>
        !REMOVE_EXP.has(feature) &&
        typeof value === 'number' &&
        value > 0.01 // Must be meaningful
      )
      .sort(([, a], [, b]) => b - a)          // Sort by SHAP contribution (high to low)
      .slice(0, 3)
      .map(([feature]) => featureDescriptions[feature]) // Map to the explanations
      .filter(Boolean);                                 // Remove missing mappings

    return {
      ...p,
      explanations: top,
      recommendedBefore: viewedIds.includes(pid),
      isFallback: false,
    };
  });
}

module.exports = { generateExplanations, buildPropertyWeightMap, getInteractionWeight };
