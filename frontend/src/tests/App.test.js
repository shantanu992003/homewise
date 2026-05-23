import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import App from '../App';
import ApiService from '../services/api';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});

// Mock api service
jest.mock('../services/api', () => ({
  getCurrentUser: jest.fn(),
  getRecommendedProperties: jest.fn(),
  getProperties: jest.fn(),
  logout: jest.fn(),
}));

// Mock bookmarkcontext
jest.mock('../context/BookmarkContext', () => ({
  BookmarkProvider: ({ children }) => <div data-testid="bookmark-provider">{children}</div>,
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

describe('App Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    ApiService.getCurrentUser.mockResolvedValue({ data: { id: 1, email: 'test@example.com' } });
    ApiService.getRecommendedProperties.mockResolvedValue({ data: [] });
    ApiService.getProperties.mockResolvedValue({ data: { properties: [] } });
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  describe('Initial UI', () => {
    test('loads without crashing', async () => {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByTestId('bookmark-provider')).toBeInTheDocument();
      });
    });

    test('shows navbar with logo and login link', async () => {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByRole('link', { name: /HomeWise/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Login or Sign up/i })).toBeInTheDocument();
      });
    });

    test('renders footer with copyright', async () => {
      render(<App />);
      await waitFor(() => {
        const footer = screen.getByRole('contentinfo');
        expect(footer).toBeInTheDocument();
        expect(footer).toHaveTextContent(/© 2025 HomeWise/);
      });
    });

    test('does not show logout/bookmark/profile when logged out', async () => {
      render(<App />);
      await waitFor(() => {
        expect(screen.queryByText('Logout')).not.toBeInTheDocument();
        expect(screen.queryByLabelText(/bookmark/i)).not.toBeInTheDocument();
        expect(screen.queryByLabelText(/person/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Navigation', () => {
    test('clicking login link goes to login page', async () => {
      render(<App />);
      await waitFor(() => {
        const loginLink = screen.getByRole('link', { name: /Login or Sign up/i });
        fireEvent.click(loginLink);
        expect(window.location.pathname).toBe('/login');
      });
    });

    test('logo link goes home', async () => {
      render(<App />);
      await waitFor(() => {
        const logo = screen.getByRole('link', { name: /HomeWise/i });
        fireEvent.click(logo);
        expect(window.location.pathname).toBe('/');
      });
    });
  });

  describe('Footer', () => {
    test('has all expected footer links', async () => {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByText('About')).toBeInTheDocument();
        expect(screen.getByText('Socials')).toBeInTheDocument();
        expect(screen.getByText('Pricing')).toBeInTheDocument();
        expect(screen.getByText('Resources')).toBeInTheDocument();
      });
    });

    test('footer links are clickable (manual)', async () => {
      render(<App />);
      await waitFor(() => {
        const aboutLink = screen.getByText('About');
        fireEvent.click(aboutLink);
        expect(aboutLink).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility & Structure', () => {
    test('uses semantic HTML roles', async () => {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByRole('banner')).toBeInTheDocument();
        expect(screen.getByRole('contentinfo')).toBeInTheDocument();
      });
    });

    test('all links have hrefs', async () => {
      render(<App />);
      await waitFor(() => {
        const links = screen.getAllByRole('link');
        links.forEach((link) => {
          expect(link).toHaveAttribute('href');
        });
      });
    });
  });

  describe('Responsive Design', () => {
    test('renders on small and large screens', async () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(<App />);
      await waitFor(() => {
        const mobileLinks = screen.getAllByRole('link', { name: /HomeWise/i });
        expect(mobileLinks.length).toBeGreaterThan(0);
      });

      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1280,
      });

      render(<App />);
      await waitFor(() => {
        const desktopLinks = screen.getAllByRole('link', { name: /HomeWise/i });
        expect(desktopLinks.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Integration', () => {
    test('main layout components render together', async () => {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByRole('banner')).toBeInTheDocument();
        expect(screen.getByRole('contentinfo')).toBeInTheDocument();
      });
    });

    test('user flow from home to login', async () => {
      render(<App />);
      await waitFor(() => {
        const loginLink = screen.getByRole('link', { name: /Login or Sign up/i });
        fireEvent.click(loginLink);
        expect(window.location.pathname).toBe('/login');
      });
    });

    test('handles authentication state correctly', async () => {
      render(<App />);

      await waitFor(() => {
        expect(screen.getByTestId('bookmark-provider')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Login or Sign up/i })).toBeInTheDocument();
        expect(screen.queryByText('Logout')).not.toBeInTheDocument();
        expect(screen.queryByLabelText(/bookmark/i)).not.toBeInTheDocument();
        expect(screen.queryByLabelText(/person/i)).not.toBeInTheDocument();
      });
    });
  });
});
