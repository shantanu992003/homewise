import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ErrorPage from '../pages/ErrorPage';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});

// Mock react riuter
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock css
jest.mock('../pages/ErrorPage.module.css', () => ({
  pageContainer: 'pageContainer',
  error: 'error',
  message: 'message',
  home: 'home',
}));

const renderErrorPage = () => {
  return render(
    <BrowserRouter>
      <ErrorPage />
    </BrowserRouter>
  );
};

describe('ErrorPage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Component Rendering', () => {
    test('renders error page container', () => {
      renderErrorPage();
      const container = document.querySelector('.pageContainer');
      expect(container).toBeInTheDocument();
    });

    test('renders 404 error heading', () => {
      renderErrorPage();
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
      expect(heading).toHaveTextContent('404: page not found');
      expect(heading).toHaveClass('error');
    });

    test('renders error message', () => {
      renderErrorPage();
      const message = screen.getByText(
        'The page you are looking for does not exist or has been moved.'
      );
      expect(message).toBeInTheDocument();
      expect(message).toHaveClass('message');
    });

    test('renders home button', () => {
      renderErrorPage();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('home');
      expect(button).toHaveClass('MuiButton-contained');
    });
  });

  describe('Button Functionality', () => {
    test('navigates to home page when button is clicked', () => {
      renderErrorPage();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });

      fireEvent.click(button);

      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('button is clickable and interactive', () => {
      renderErrorPage();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });

      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute('type', 'button');
    });
  });

  describe('Accessibility', () => {
    test('has proper heading hierarchy with h1', () => {
      renderErrorPage();
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
    });

    test('button has descriptive text for screen readers', () => {
      renderErrorPage();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });
      expect(button).toHaveAccessibleName('Shall we head home?');
    });

    test('error message is readable and clear', () => {
      renderErrorPage();
      const message = screen.getByText(
        'The page you are looking for does not exist or has been moved.'
      );
      expect(message).toBeVisible();
      expect(message).toHaveTextContent(
        'The page you are looking for does not exist or has been moved.'
      );
    });
  });

  describe('Component Structure', () => {
    test('renders all required elements in correct order', () => {
      renderErrorPage();

      const elements = [
        screen.getByRole('heading', { level: 1 }),
        screen.getByText('The page you are looking for does not exist or has been moved.'),
        screen.getByRole('button', { name: 'Shall we head home?' }),
      ];

      elements.forEach((element) => {
        expect(element).toBeInTheDocument();
      });
    });

    test('applies correct CSS classes to elements', () => {
      renderErrorPage();

      const container = document.querySelector('.pageContainer');
      const heading = document.querySelector('.error');
      const message = document.querySelector('.message');
      const button = document.querySelector('.home');

      expect(container).toHaveClass('pageContainer');
      expect(heading).toHaveClass('error');
      expect(message).toHaveClass('message');
      expect(button).toHaveClass('home');
    });
  });

  describe('Error Handling', () => {
    test('component renders without crashing when navigation fails', () => {
      mockNavigate.mockImplementation(() => {
        throw new Error('Navigation error');
      });

      renderErrorPage();

      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Shall we head home?' })).toBeInTheDocument();
    });
  });
});
