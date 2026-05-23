const ort = require('onnxruntime-node');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const {
  featureNames,
  featureStats,
} = require('../../../config/mlFeatureMapping');

let session;
/**
 * Initialises the model if it has not been initialised
 */
async function _init() {
  if (!session) {
    const modelPath = path.join(__dirname, '../../../models/ranker_CURRENT.onnx');
    session = await ort.InferenceSession.create(modelPath);
  }
}

const MAX_RETRIES = 5;
const RETRY_DELAY = 500; // in ms
/**
 * Sends data to explainer microservice
 * @param data
 * @returns Axios response object with explanation inside
 */
async function postExplain(data) {
  let attempt = 0;
  while (true) {
    try {
      return await axios.post('http://explainer:8001/explain', { data });
    } catch (err) {
      // only retry on DNS/timeouts
      if (err.code === 'EAI_AGAIN' && attempt < MAX_RETRIES) {
        attempt++;
        console.warn(`Explainer DNS lookup failed, retrying (${attempt}/${MAX_RETRIES})…`);
        await new Promise((r) => setTimeout(r, RETRY_DELAY * attempt));
        continue;
      }
      throw err;
    }
  }
}

/**
 * Compute ML scores *and* general explanations for each candidate.
 * @param userId
 * @param candidates
 * @param ctx
 * @returns {{scores: Record<string,number>, explanations: Record<string,string[]>}}
 */
async function computeMlBasedScores(userId, candidates, ctx) {
  await _init();

  // Build & normalize feature matrix for these candidates
  const X = candidates.map(prop =>
    featureNames.map(name => {
      let v = getFeatureValue(name, prop, ctx);
      const stats = featureStats[name];
      if (stats && stats.min != null && stats.max != null) {
        const { min, max } = stats;
        v = max > min ? (v - min) / (max - min) : 0;
      }
      return v;
    })
  );

  console.log("Feature Matrix Preview:");
  X.slice(0, 5).forEach((row, i) => {
    console.log(`Row ${i}:`, row);
  });
  
  // Run ONNX inference
  const flat = Float32Array.from(X.flat()); // ONNX needs input tensors to be flat
  const tensor = new ort.Tensor('float32', flat, [candidates.length, featureNames.length]); // Make flat into tensor
  const out = await session.run({ float_input: tensor }); // Run the modern session with the input
  const scoresArr = out[session.outputNames[0]].data;

  // Ask the Python SHAP service for top-3 features
  let shapResp;
  try {
    shapResp = await postExplain(X);
  } catch (err) {
    console.error('SHAP explain error:', err.message);
    const blankShap = featureNames.map(() => 0);
    shapResp = {
      data: {
        shap_top: candidates.map(() => []),
        shap_values: candidates.map(() => [...blankShap]),
      },
    };
  }

  const { shap_top: shapTop, shap_values: shapVals } = shapResp.data;

  // Print shap values
  const TOP_K = 3;
  const numToLog = 10;
  for (let i = 0; i < numToLog; i++) {
    const row = shapVals[i];
    // Build an array of [featureName, shapValue]
    const feats = featureNames.map((name, idx) => [name, row[idx]]);
    // Sort descending by absolute magnitude
    feats.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    // Keep only the top K
    const topK = feats.slice(0, TOP_K);
    topK.forEach(([name, val]) => {
      if (typeof val === 'number') {
        console.log(`    • ${name}: ${val.toFixed(4)}`);
      } else {
        console.warn(`Skipping feature ${name}: SHAP value is ${val}`);
      }
    });
  }

  shapVals.slice(0, 10).forEach((row, i) => {
    console.log(`→ Property ${candidates[i].id} SHAP vector:`, row);
  });
  // Build results
  const scores = {};
  const explanations = {};

  candidates.forEach((prop, i) => {
    scores[prop.id] = scoresArr[i];

    const shapVector = shapVals[i];
    const shapMap = {};

    featureNames.forEach((name, idx) => {
      shapMap[name] = shapVector[idx];
    });

    explanations[prop.id] = shapMap;
  });
  return { scores, explanations };
}

/**
 * Gets the value of the feature, and deals with when the value is missing or when the feature has special rules
 * @param name
 * @param prop
 * @param ctx
 * @returns Value of the feature
 */
function getFeatureValue(name, prop, ctx) {
  const { prefs, userCFScore, itemCFScore, popularityScore } = ctx;
  switch (name) {
    /* collaborative signals */
    case 'userCFScore':
      return userCFScore[prop.id] || 0;
    case 'itemCFScore':
      return itemCFScore[prop.id] || 0;
    case 'popularityScore':
      return popularityScore[prop.id] || 0;

    /* real-estate numbers + flags */
    case 'capitalGrowthPotential':
      return prop.capitalGrowthPotential || 0;

    case 'capitalGrowthEnabled':
      return prefs.capitalGrowthEnabled ? 1 : 0;

    case 'rentalYield':
      return prop.rentalYield || 0;

    case 'rentalYieldEnabled':
      return prefs.rentalYieldEnabled ? 1 : 0;

    case 'schoolProximity':
      return prop.schoolProximity || 0;

    case 'schoolProximityEnabled':
      return prefs.schoolProximityEnabled ? 1 : 0;

    case 'transportProximity':
      return prop.transportProximity || 0;

    case 'transportProximityEnabled':
      return prefs.transportProximityEnabled ? 1 : 0;

    case 'suburbMatch':
      return ctx.prefs.preferredSuburbs?.includes(prop.suburb) ? 1 : 0;

    case 'typeMatch':
      return ctx.prefs.propertyTypes.includes(prop.propertyType) ? 1 : 0;


    default:
      return 0;
  }
}

module.exports = { computeMlBasedScores };
