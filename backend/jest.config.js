module.exports = {
rootDir: '.', // backend/ is the root
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/tests/setup/testSetup.js'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  collectCoverage: true,
  collectCoverageFrom: [
    'src/services/Recommendation/**/*.js',
    'src/routes/**/*.js',
    '!src/services/Recommendation/scorers/mlBasedScorer.js', 
    '!src/services/Recommendation/**/__mocks__/**',
    '!src/services/Recommendation/**/index.js',
  ],
  coverageReporters: ['text', 'lcov', 'html'],
  coverageDirectory: 'coverage/recommendation',
  clearMocks: true,
  verbose: true,
};