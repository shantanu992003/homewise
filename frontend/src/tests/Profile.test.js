import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Profile from '../pages/Profile';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});

// Mock api servive
jest.mock('../services/api', () => ({
  getUserProfile: jest.fn(),
  getUserPreferences: jest.fn(),
  updateUserProfile: jest.fn(),
  updateUserPreferences: jest.fn(),
}));

// Mock localstorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const renderProfile = () => {
  return render(
    <BrowserRouter>
      <Profile />
    </BrowserRouter>
  );
};

describe('Profile Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('test-token');
  });

  describe('Initial Loading', () => {
    test('shows loading spinner initially', () => {
      renderProfile();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    test('redirects to login when no token', () => {
      localStorageMock.getItem.mockReturnValue(null);
      renderProfile();
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  describe('Component Structure', () => {
    test('renders profile component', () => {
      renderProfile();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });
});
