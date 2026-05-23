const computeMlBasedScores = jest.fn(async (userId, candidates, ctx) => {
  // Return a deterministic score map + SHAP vectors for explanations
  const scores = {};
  const explanations = {};

  // Give higher score to properties in preferred suburbs; otherwise descending by id
  const inPref = (p) => (ctx.prefs.preferredSuburbs || []).includes(p.suburb);

  candidates
    .slice() 
    .sort((a, b) => {
      if (inPref(a) !== inPref(b)) return inPref(b) - inPref(a);
      return String(b.id).localeCompare(String(a.id));
    })
    .forEach((p, idx) => {
      scores[p.id] = 1 - idx * 0.01; 
      explanations[p.id] = {
        suburbMatch: inPref(p) ? 0.3 : 0.0,
        rentalYield: (p.rentalYield || 0) / 10, 
        capitalGrowthPotential: (p.capitalGrowthPotential || 0) / 10,
        transportProximityEnabled: ctx.prefs.transportProximityEnabled ? 0.02 : 0,
      };
    });

  return { scores, explanations };
});

module.exports = { computeMlBasedScores };
