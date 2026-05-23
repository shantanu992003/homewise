/**
 * scripts/generate_training_data.js
 *
 * Auto-generate `training_data.csv` from database for periodic retraining.
 * Can be run individually in root via: `docker-compose exec backend node scripts/generate_training_data.js`
 * This script is automatically run by pipeline.py
 */

require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { featureNames } = require('../../src/config/mlFeatureMapping');
const {
  computeUserBasedScores,
} = require('../../src/services/Recommendation/scorers/userBasedScorer');
const {
  computeItemBasedScores,
} = require('../../src/services/Recommendation/scorers/itemBasedScorer');
const {
  computePopularityScores,
} = require('../../src/services/Recommendation/scorers/popularityBasedScorer');
const { getUserInteractions } = require('../../src/services/Recommendation/utils/data');

// === CONFIG ===
const OUT_DIR = path.join(__dirname, '../artifacts');
const OUT_FILE = path.join(OUT_DIR, 'training_data.csv');
const NEG_RATIO = 3; // How many negative samples per positive, it balances the dataset, can be changed

// Interaction values can be changed
const SAVE_VALUE = 5;
const VIEW_VALUE = 1;

// === IMPLEMENTATION ===
/**
 * Shuffles the array
 * @param {any[]} arr
 * @returns {any[]}
 */
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Given a feature name, property record, and context, return the raw feature value. Used for terms with special rules and case for no values
 * @param name
 * @param prop
 * @param ctx
 * @returns FeatureValue
 */
function getFeatureValue(name, prop, ctx) {
  const { prefs, userCFScore, itemCFScore, popularityScore } = ctx;

  switch (name) {
    case 'userCFScore':
      return userCFScore[prop.id] || 0;
    case 'itemCFScore':
      return itemCFScore[prop.id] || 0;
    case 'popularityScore':
      return popularityScore[prop.id] || 0;

    case 'capitalGrowthPotential':
      return prop.capitalGrowthPotential;
    case 'capitalGrowthEnabled':
      return prefs.capitalGrowthEnabled ? 1 : 0;

    case 'rentalYield':
      return prop.rentalYield;
    case 'rentalYieldEnabled':
      return prefs.rentalYieldEnabled ? 1 : 0;

    case 'schoolProximity':
      return prop.schoolProximity;
    case 'schoolProximityEnabled':
      return prefs.schoolProximityEnabled ? 1 : 0;

    case 'transportProximity':
      return prop.transportProximity;
    case 'transportProximityEnabled':
      return prefs.transportProximityEnabled ? 1 : 0;

    case 'suburbMatch':
      return prefs.preferredSuburbs.includes(prop.suburb) ? 1 : 0;
    case 'typeMatch':
      return prefs.propertyTypes.includes(prop.propertyType) ? 1 : 0;

    default:
      return 0;
  }
}

/**
 * Build the CSV header
 * @param {fs.WriteStream} stream
 */
function writeHeader(stream) {
  const header = ['userId', 'propertyId', 'label', ...featureNames];
  stream.write(header.join(',') + '\n');
}

/**
 * Generate positive and negative example IDs for a user.
 * @param {string[]} allPropIds
 * @param {{propertyId:string, interactionType:string}[]} interactions
 * @returns {{posIds:string[], negIds:string[]}}
 */
function sampleIds(allPropIds, interactions) {
  const counts = {};
  for (const i of interactions) {
    if (!i.propertyId) continue;
    counts[i.propertyId] = counts[i.propertyId] || { view: 0, save: 0 };
    if (i.interactionType === 'VIEW') counts[i.propertyId].view++;
    if (i.interactionType === 'SAVE') counts[i.propertyId].save++;
  }
  const posIds = Object.keys(counts);
  const negPool = allPropIds.filter((id) => !posIds.includes(id));
  const negIds = shuffleArray(negPool).slice(0, posIds.length * NEG_RATIO);
  return { posIds, negIds, counts };
}

/**
 * For a single user, write feature rows to the CSV stream.
 * @param prisma
 * @param user
 * @param popularityScore
 * @param allPropIds
 * @param stream
 */
async function processUser(prisma, user, popularityScore, allPropIds, stream) {
  const userId = user.id;
  const prefs = user.preferences || {};
  const interactions = await getUserInteractions(userId);

  const { posIds, negIds, counts } = sampleIds(allPropIds, interactions);
  const candidateIds = [...posIds, ...negIds];

  const { scores: userCFScore } = await computeUserBasedScores(userId, []);
  const { scores: itemCFScore } = await computeItemBasedScores(candidateIds);

  for (const propId of candidateIds) {
    const prop = await prisma.property.findUnique({ where: { id: propId } });
    if (!prop) continue;

    const { view = 0, save = 0 } = counts[propId] || {};
    const label = view * VIEW_VALUE + save * SAVE_VALUE;

    const ctx = { prefs, userCFScore, itemCFScore, popularityScore};
    const features = featureNames.map((name) => getFeatureValue(name, prop, ctx));

    const row = [userId, propId, label, ...features].join(',');
    stream.write(row + '\n');
  }
}

/**
 * Main
 */
async function generateTrainingData() {
  const prisma = new PrismaClient();

  try {
    console.info(`Connecting to: ${process.env.DATABASE_URL}`);

    // 1) All property IDs
    const allProps = await prisma.property.findMany({ select: { id: true } });
    const allPropIds = allProps.map((p) => p.id);

    // 2) Users with interactions
    const users = await prisma.user.findMany({
      where: { interactions: { some: {} } },
      include: { preferences: true },
    });

    // 3) Global popularity
    const { scores: popularityScore } = await computePopularityScores([]);
    console.info(`Writing CSV file`);

    // 4) Prepare CSV stream
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const output = fs.createWriteStream(OUT_FILE, { encoding: 'utf8' });
    writeHeader(output);

    // 5) Per-user processing
    for (const user of users) {
      await processUser(prisma, user, popularityScore, allPropIds, output);
    }

    output.end(() => console.info(`Wrote training data to ${OUT_FILE}`));
  } catch (err) {
    console.error('Error generating training data:', err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

generateTrainingData();
