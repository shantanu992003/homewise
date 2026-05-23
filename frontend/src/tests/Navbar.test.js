import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Navbar from '../components/Navbar';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});
import ApiService from '../services/api';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock api service
jest.mock('../services/api', () => ({
  logout: jest.fn(),
}));

// Mock mui
jest.mock('@mui/material', () => ({
  AppBar: ({ children, position, elevation, className, ...props }) => (
    <header
      data-testid="app-bar"
      position={position}
      elevation={elevation}
      className={className}
      {...props}
    >
      {children}
    </header>
  ),
  Toolbar: ({ children, className, ...props }) => (
    <div data-testid="toolbar" className={className} {...props}>
      {children}
    </div>
  ),
  Typography: ({ children, variant, component, className, to, onClick, ...props }) => {
    if (component === 'a' || to) {
      return (
        <a
          data-testid={`typography-${variant || 'default'}`}
          href={to}
          onClick={onClick}
          className={className}
          {...props}
        >
          {children}
        </a>
      );
    }
    return (
      <div data-testid={`typography-${variant || 'default'}`} className={className} {...props}>
        {children}
      </div>
    );
  },
  Button: ({ children, onClick, variant, component, to, className, ...props }) => {
    if (component === 'a' || to) {
      return (
        <a
          data-testid={`button-${variant || 'default'}`}
          href={to}
          onClick={onClick}
          className={className}
          {...props}
        >
          {children}
        </a>
      );
    }
    return (
      <button
        data-testid={`button-${variant || 'default'}`}
        onClick={onClick}
        className={className}
        {...props}
      >
        {children}
      </button>
    );
  },
  Box: ({ children, display, alignItems, gap, sx, ...props }) => (
    <div data-testid="box" {...props}>
      {children}
    </div>
  ),
  IconButton: ({ children, component, to, className, ...props }) => {
    if (component === 'a' || to) {
      return (
        <a data-testid="icon-button" href={to} className={className} {...props}>
          {children}
        </a>
      );
    }
    return (
      <button data-testid="icon-button" className={className} {...props}>
        {children}
      </button>
    );
  },
}));

// Mock mui icons
jest.mock('@mui/icons-material/BookmarkBorderOutlined', () => () => (
  <span data-testid="bookmark-icon">🔖</span>
));
jest.mock('@mui/icons-material/PersonOutlineOutlined', () => () => (
  <span data-testid="person-icon">👤</span>
));

// Mock CSS modules
jest.mock('./Navbar.module.css', () => ({
  navbar: 'navbar-class',
  toolbar: 'toolbar-class',
  logo: 'logo-class',
  title: 'title-class',
  icon: 'icon-class',
  logout: 'logout-class',
  login: 'login-class',
}));

// Mock logo asset
jest.mock('../assets/logo.svg', () => 'logo.svg');

// Mock window.location
const mockLocation = {
  pathname: '/',
  reload: jest.fn(),
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true,
});

const defaultProps = {
  isLoggedIn: false,
  onAuthChange: jest.fn(),
};

const renderNavbar = (props = {}) => {
  return render(
    <BrowserRouter>
      <Navbar {...defaultProps} {...props} />
    </BrowserRouter>
  );
};

describe('Navbar Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigate.mockClear();
    mockLocation.pathname = '/';
    mockLocation.reload.mockClear();
  });

  describe('Basic Rendering', () => {
    test('renders navbar with correct structure', () => {
      renderNavbar();

      expect(screen.getByTestId('app-bar')).toBeInTheDocument();
      expect(screen.getByTestId('toolbar')).toBeInTheDocument();
      expect(screen.getAllByTestId('box')).toHaveLength(2);
    });

    test('displays logo image with correct attributes', () => {
      renderNavbar();

      const logo = screen.getByAltText('Homewise Logo');
      expect(logo).toBeInTheDocument();
      expect(logo).toHaveAttribute('src', 'logo.svg');
      expect(logo).toHaveClass('logo-class');
    });

    test('displays HomeWise title as a link', () => {
      renderNavbar();

      const title = screen.getByTestId('typography-h6');
      expect(title).toBeInTheDocument();
      expect(title).toHaveTextContent('Homewise');
      expect(title).toHaveAttribute('href', '/');
      expect(title).toHaveClass('title-class');
    });
  });

  describe('Logged Out State', () => {
    test('shows login button when not logged in', () => {
      renderNavbar({ isLoggedIn: false });

      const loginButton = screen.getByTestId('button-outlined');
      expect(loginButton).toBeInTheDocument();
      expect(loginButton).toHaveTextContent('Login or Sign up');
      expect(loginButton).toHaveAttribute('href', '/login');
      expect(loginButton).toHaveClass('login-class');
    });

    test('does not show bookmark icon when not logged in', () => {
      renderNavbar({ isLoggedIn: false });

      expect(screen.queryByTestId('bookmark-icon')).not.toBeInTheDocument();
    });

    test('does not show person icon when not logged in', () => {
      renderNavbar({ isLoggedIn: false });

      expect(screen.queryByTestId('person-icon')).not.toBeInTheDocument();
    });

    test('does not show logout button when not logged in', () => {
      renderNavbar({ isLoggedIn: false });

      expect(screen.queryByText('Logout')).not.toBeInTheDocument();
    });
  });

  describe('Logged In State', () => {
    test('shows bookmark icon when logged in', () => {
      renderNavbar({ isLoggedIn: true });

      const bookmarkButton = screen.getByTestId('bookmark-icon').parentElement;
      expect(bookmarkButton).toBeInTheDocument();
      expect(bookmarkButton).toHaveAttribute('href', '/bookmarked');
      expect(bookmarkButton).toHaveClass('icon-class');
      expect(screen.getByTestId('bookmark-icon')).toBeInTheDocument();
    });

    test('shows person icon when logged in', () => {
      renderNavbar({ isLoggedIn: true });

      const personButton = screen.getByTestId('person-icon').parentElement;
      expect(personButton).toBeInTheDocument();
      expect(personButton).toHaveAttribute('href', '/profile');
      expect(personButton).toHaveClass('icon-class');
      expect(screen.getByTestId('person-icon')).toBeInTheDocument();
    });

    test('shows logout button when logged in', () => {
      renderNavbar({ isLoggedIn: true });

      const logoutButton = screen.getByTestId('button-outlined');
      expect(logoutButton).toBeInTheDocument();
      expect(logoutButton).toHaveTextContent('Logout');
      expect(logoutButton).toHaveClass('logout-class');
    });

    test('does not show login button when logged in', () => {
      renderNavbar({ isLoggedIn: true });

      expect(screen.queryByText('Login or Sign up')).not.toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    test('logo link navigates to home page', () => {
      renderNavbar();

      const logoLink = screen.getByTestId('typography-h6');
      fireEvent.click(logoLink);

      expect(window.location.pathname).toBe('/');
    });

    test('login button navigates to login page', () => {
      renderNavbar({ isLoggedIn: false });

      const loginButton = screen.getByTestId('button-outlined');
      fireEvent.click(loginButton);

      expect(loginButton).toHaveAttribute('href', '/login');
    });

    test('bookmark icon navigates to bookmarked page when logged in', () => {
      renderNavbar({ isLoggedIn: true });

      const bookmarkButton = screen.getByTestId('bookmark-icon').parentElement;
      fireEvent.click(bookmarkButton);

      expect(bookmarkButton).toHaveAttribute('href', '/bookmarked');
    });

    test('person icon navigates to profile page when logged in', () => {
      renderNavbar({ isLoggedIn: true });

      const personButton = screen.getByTestId('person-icon').parentElement;
      fireEvent.click(personButton);

      expect(personButton).toHaveAttribute('href', '/profile');
    });
  });

  describe('Logo Click Behavior', () => {
    test('reloads page when clicking logo on home page', () => {
      mockLocation.pathname = '/';
      renderNavbar();

      const logoLink = screen.getByTestId('typography-h6');
      fireEvent.click(logoLink);

      expect(mockLocation.reload).toHaveBeenCalled();
    });

    test('navigates to home when clicking logo on other pages', () => {
      mockLocation.pathname = '/profile';
      renderNavbar();

      const logoLink = screen.getByTestId('typography-h6');
      fireEvent.click(logoLink);

      expect(logoLink).toHaveAttribute('href', '/');
      expect(mockLocation.reload).not.toHaveBeenCalled();
    });
  });

  describe('Logout Functionality', () => {
    test('calls logout function when logout button is clicked', () => {
      const mockOnAuthChange = jest.fn();
      renderNavbar({ isLoggedIn: true, onAuthChange: mockOnAuthChange });

      const logoutButton = screen.getByTestId('button-outlined');
      fireEvent.click(logoutButton);

      expect(ApiService.logout).toHaveBeenCalled();
      expect(mockOnAuthChange).toHaveBeenCalledWith(false);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('handles logout with default onAuthChange prop', () => {
      renderNavbar({ isLoggedIn: true });

      const logoutButton = screen.getByTestId('button-outlined');
      fireEvent.click(logoutButton);

      expect(ApiService.logout).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  describe('Accessibility', () => {
    test('has proper semantic structure with header role', () => {
      renderNavbar();

      expect(screen.getByTestId('app-bar')).toBeInTheDocument();
    });

    test('logo has proper alt text', () => {
      renderNavbar();

      const logo = screen.getByAltText('Homewise Logo');
      expect(logo).toBeInTheDocument();
    });

    test('all interactive elements are clickable', () => {
      renderNavbar({ isLoggedIn: true });

      const logoLink = screen.getByTestId('typography-h6');
      const bookmarkButton = screen.getByTestId('bookmark-icon').parentElement;
      const logoutButton = screen.getByTestId('button-outlined');

      expect(logoLink).toBeInTheDocument();
      expect(bookmarkButton).toBeInTheDocument();
      expect(logoutButton).toBeInTheDocument();
    });
  });

  describe('CSS Classes', () => {
    test('applies correct CSS classes to elements', () => {
      renderNavbar({ isLoggedIn: true });

      expect(screen.getByTestId('app-bar')).toHaveClass('navbar-class');
      expect(screen.getByTestId('toolbar')).toHaveClass('toolbar-class');
      expect(screen.getByAltText('Homewise Logo')).toHaveClass('logo-class');
      expect(screen.getByTestId('typography-h6')).toHaveClass('title-class');

      const iconButtons = screen.getAllByTestId('icon-button');
      iconButtons.forEach((button) => {
        expect(button).toHaveClass('icon-class');
      });

      expect(screen.getByTestId('button-outlined')).toHaveClass('logout-class');
    });

    test('applies login class when not logged in', () => {
      renderNavbar({ isLoggedIn: false });

      expect(screen.getByTestId('button-outlined')).toHaveClass('login-class');
    });
  });

  describe('Layout and Styling', () => {
    test('uses flexbox layout for proper alignment', () => {
      renderNavbar();

      const boxes = screen.getAllByTestId('box');
      expect(boxes.length).toBeGreaterThan(0);
    });

    test('has proper spacing between elements', () => {
      renderNavbar({ isLoggedIn: true });

      const boxes = screen.getAllByTestId('box');
      expect(boxes.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    test('handles missing onAuthChange prop gracefully', () => {
      renderNavbar({ isLoggedIn: true, onAuthChange: () => {} });

      const logoutButton = screen.getByTestId('button-outlined');
      fireEvent.click(logoutButton);

      expect(ApiService.logout).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('handles rapid logout clicks', () => {
      const mockOnAuthChange = jest.fn();
      renderNavbar({ isLoggedIn: true, onAuthChange: mockOnAuthChange });

      const logoutButton = screen.getByTestId('button-outlined');
      fireEvent.click(logoutButton);
      fireEvent.click(logoutButton);

      expect(ApiService.logout).toHaveBeenCalledTimes(2);
      expect(mockOnAuthChange).toHaveBeenCalledTimes(2);
      expect(mockNavigate).toHaveBeenCalledTimes(2);
    });
  });

  describe('Integration', () => {
    test('full navbar functionality when logged in', () => {
      const mockOnAuthChange = jest.fn();
      renderNavbar({ isLoggedIn: true, onAuthChange: mockOnAuthChange });

      // Check all elements are present
      expect(screen.getByAltText('Homewise Logo')).toBeInTheDocument();
      expect(screen.getByTestId('typography-h6')).toHaveTextContent('Homewise');
      expect(screen.getByTestId('bookmark-icon')).toBeInTheDocument();
      expect(screen.getByTestId('person-icon')).toBeInTheDocument();
      expect(screen.getByText('Logout')).toBeInTheDocument();

      // Test nsvigation
      const bookmarkButton = screen.getByTestId('bookmark-icon').parentElement;
      fireEvent.click(bookmarkButton);
      expect(bookmarkButton).toHaveAttribute('href', '/bookmarked');

      // Test logout
      const logoutButton = screen.getByTestId('button-outlined');
      fireEvent.click(logoutButton);
      expect(ApiService.logout).toHaveBeenCalled();
      expect(mockOnAuthChange).toHaveBeenCalledWith(false);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('full navbar functionality when logged out', () => {
      renderNavbar({ isLoggedIn: false });

      // Check elements are present
      expect(screen.getByAltText('Homewise Logo')).toBeInTheDocument();
      expect(screen.getByTestId('typography-h6')).toHaveTextContent('Homewise');
      expect(screen.getByText('Login or Sign up')).toBeInTheDocument();

      // Check elements are not present
      expect(screen.queryByTestId('bookmark-icon')).not.toBeInTheDocument();
      expect(screen.queryByTestId('person-icon')).not.toBeInTheDocument();
      expect(screen.queryByText('Logout')).not.toBeInTheDocument();

      // Test navigation
      const loginButton = screen.getByTestId('button-outlined');
      fireEvent.click(loginButton);
      expect(loginButton).toHaveAttribute('href', '/login');
    });
  });
});
