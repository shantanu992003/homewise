import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Register from '../pages/Register';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});

// Mock react router
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }) => <a href={to}>{children}</a>,
}));

// Mock api
jest.mock('../services/api', () => ({
  register: jest.fn(),
}));

// Mock css
jest.mock('../pages/Register.module.css', () => ({
  registerPageContainer: 'register-page-container',
  registerCard: 'register-card',
  cardContent: 'card-content',
  tabsContainer: 'tabs-container',
  tabButton: 'tab-button',
  tabLink: 'tab-link',
  active: 'active',
  alert: 'alert',
  formLabel: 'form-label',
  textField: 'text-field',
  visibilityIcon: 'visibility-icon',
  preferencesBox: 'preferences-box',
  preferencesTitle: 'preferences-title',
  preferencesSubtitle: 'preferences-subtitle',
  preferenceItem: 'preference-item',
  preferenceSwitch: 'preference-switch',
  formControlLabel: 'form-control-label',
  formControlLabelText: 'form-control-label-text',
  preferenceInputField: 'preference-input-field',
  preferenceUnit: 'preference-unit',
  login: 'login-button',
}));

const renderRegister = (props = {}) => {
  return render(
    <BrowserRouter>
      <Register onAuthChange={jest.fn()} {...props} />
    </BrowserRouter>
  );
};

describe('Register Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    test('renders registration form', () => {
      renderRegister();

      expect(screen.getByText('Sign up')).toBeInTheDocument();
      expect(screen.getByText('Log In')).toBeInTheDocument();
      expect(screen.getByText('your name')).toBeInTheDocument();
      expect(screen.getByText('email')).toBeInTheDocument();
      expect(screen.getByText('password')).toBeInTheDocument();
      expect(screen.getByText('confirm password')).toBeInTheDocument();
      expect(screen.getByText('Initial Property Preferences')).toBeInTheDocument();
      expect(screen.getByText('Get started')).toBeInTheDocument();
    });

    test('renders all preference fields', () => {
      renderRegister();

      expect(screen.getByText('Rental Yield Requirements')).toBeInTheDocument();
      expect(screen.getByText('Capital Growth Potential')).toBeInTheDocument();
      expect(screen.getByText('Proximity to Schools')).toBeInTheDocument();
      expect(screen.getByText('Proximity to Transport')).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    test('renders login link correctly', () => {
      renderRegister();

      const loginLink = screen.getByText('Log In');
      expect(loginLink.closest('a')).toHaveAttribute('href', '/login');
    });

    test('shows active state for sign up tab', () => {
      renderRegister();

      const signUpTab = screen.getByText('Sign up');
      expect(signUpTab.closest('button')).toHaveClass('active');
    });
  });
});
