import '@testing-library/jest-dom';

beforeAll(() => {
  console.error = (...args) => {
    return;
  };
});