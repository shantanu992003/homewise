import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Login from '../pages/Login';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});
import ApiService from '../services/api';

// Mock api serveice
jest.mock('../services/api', () => ({
  login: jest.fn(),
}));

jest.mock('../pages/Login.module.css', () => ({
  loginPageContainer: 'login-page-container',
  loginCard: 'login-card',
  cardContent: 'card-content',
  tabsContainer: 'tabs-container',
  tabButton: 'tab-button',
  tabLink: 'tab-link',
  alert: 'alert',
  formLabel: 'form-label',
  textField: 'text-field',
  visibilityIcon: 'visibility-icon',
  login: 'login-button',
}));

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }) => <a href={to}>{children}</a>,
}));

const renderLogin = (props = {}) => {
  return render(
    <BrowserRouter>
      <Login onAuthChange={jest.fn()} {...props} />
    </BrowserRouter>
  );
};

describe('Login Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    ApiService.login.mockResolvedValue({ data: { token: 'test-token' } });
  });

  describe('Rendering', () => {
    test('loads login form', () => {
      renderLogin();

      expect(screen.getByText('Sign up')).toBeInTheDocument();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
      expect(screen.getAllByDisplayValue('')).toHaveLength(2);
      const submitButtons = screen.getAllByRole('button', { name: /log in/i });
      expect(submitButtons).toHaveLength(2);
      expect(submitButtons[1]).toHaveAttribute('type', 'submit');
    });
  });

  describe('Form Interactions', () => {
    test('updates form data when typing', () => {
      renderLogin();

      const emailInput = screen.getByRole('textbox');
      const passwordInputs = screen.getAllByDisplayValue('');
      const passwordInput = passwordInputs[1];

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      expect(emailInput).toHaveValue('test@example.com');
      expect(passwordInput).toHaveValue('password123');
    });
  });

  describe('Form Validation', () => {
    test('shows error when submitting empty form', async () => {
      renderLogin();

      const submitButtons = screen.getAllByRole('button', { name: /log in/i });
      const submitButton = submitButtons[1];
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Please fill in all fields')).toBeInTheDocument();
      });
    });
  });

  describe('API Integration', () => {
    test('calls login API with correct credentials', async () => {
      const mockOnAuthChange = jest.fn();
      renderLogin({ onAuthChange: mockOnAuthChange });

      const emailInput = screen.getByRole('textbox');
      const passwordInputs = screen.getAllByDisplayValue('');
      const passwordInput = passwordInputs[1];
      const submitButtons = screen.getAllByRole('button', { name: /log in/i });
      const submitButton = submitButtons[1];

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(ApiService.login).toHaveBeenCalledWith('test@example.com', 'password123');
      });
    });

    test('handles successful login', async () => {
      const mockOnAuthChange = jest.fn();
      renderLogin({ onAuthChange: mockOnAuthChange });

      const emailInput = screen.getByRole('textbox');
      const passwordInputs = screen.getAllByDisplayValue('');
      const passwordInput = passwordInputs[1];
      const submitButtons = screen.getAllByRole('button', { name: /log in/i });
      const submitButton = submitButtons[1];

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockOnAuthChange).toHaveBeenCalledWith(true);
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });

    test('handles login error', async () => {
      const errorMessage = 'Invalid credentials';
      ApiService.login.mockRejectedValue(new Error(errorMessage));

      renderLogin();

      const emailInput = screen.getByRole('textbox');
      const passwordInputs = screen.getAllByDisplayValue('');
      const passwordInput = passwordInputs[1];
      const submitButtons = screen.getAllByRole('button', { name: /log in/i });
      const submitButton = submitButtons[1];

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });
  });

  describe('Navigation', () => {
    test('sign up link navigates to register page', () => {
      renderLogin();

      const signUpLink = screen.getByRole('link', { name: /sign up/i });
      expect(signUpLink).toHaveAttribute('href', '/register');
    });
  });
});
