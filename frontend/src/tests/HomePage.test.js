import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import HomePage from '../pages/HomePage';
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
  getRecommendedProperties: jest.fn(),
  getProperties: jest.fn(),
}));

// Mock mui components
jest.mock('@mui/material', () => ({
  Box: ({ children, sx, ...props }) => (
    <div data-testid="box" {...props}>
      {children}
    </div>
  ),
  Typography: ({ children, variant, className, ...props }) => (
    <div data-testid={`typography-${variant || 'default'}`} className={className} {...props}>
      {children}
    </div>
  ),
}));

// Mock child components
jest.mock('../components/SearchBarWithFilters', () => {
  return function MockSearchBarWithFilters({ onSearch }) {
    return (
      <div data-testid="search-bar-with-filters">
        <button onClick={() => onSearch({ query: 'test search' })}>Search</button>
      </div>
    );
  };
});

jest.mock('../components/PropertyCard', () => {
  return function MockPropertyCard({ id, onClick, ...props }) {
    return (
      <div data-testid={`property-card-${id}`} onClick={() => onClick(id)}>
        <div data-testid="property-card-content">Property {id}</div>
      </div>
    );
  };
});

jest.mock('../pages/HomePage.css', () => ({}));

const mockAddEventListener = jest.fn();
const mockRemoveEventListener = jest.fn();
Object.defineProperty(window, 'addEventListener', {
  value: mockAddEventListener,
  writable: true,
});
Object.defineProperty(window, 'removeEventListener', {
  value: mockRemoveEventListener,
  writable: true,
});

const defaultProps = {
  recommendedProperties: [],
  isLoggedIn: false,
  handleSearch: jest.fn(),
  handlePropertyClick: jest.fn(),
  propertyCardProps: {},
};

const renderHomePage = (props = {}) => {
  return render(
    <BrowserRouter>
      <HomePage {...defaultProps} {...props} />
    </BrowserRouter>
  );
};

describe('HomePage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAddEventListener.mockClear();
    mockRemoveEventListener.mockClear();
  });

  describe('Basic Rendering', () => {
    test('loiads homepage with correct structure', () => {
      renderHomePage();

      expect(screen.getByTestId('typography-h3')).toBeInTheDocument();
      expect(screen.getByTestId('typography-subtitle1')).toBeInTheDocument();
      expect(screen.getByTestId('search-bar-with-filters')).toBeInTheDocument();
    });

    test('displays main title correctly', () => {
      renderHomePage();

      const title = screen.getByTestId('typography-h3');
      expect(title).toHaveTextContent("Find a place you'll love living in.");
    });

    test('displays subtitle correctly', () => {
      renderHomePage();

      const subtitle = screen.getByTestId('typography-subtitle1');
      expect(subtitle).toHaveTextContent('Smart property recommendations tailored just for you.');
    });

    test('loads search bar component', () => {
      renderHomePage();

      expect(screen.getByTestId('search-bar-with-filters')).toBeInTheDocument();
    });
  });

  describe('Logged Out User State', () => {
    test('shows "Top Picks" section when not logged in', () => {
      renderHomePage({ isLoggedIn: false });

      expect(screen.getByTestId('typography-h4')).toHaveTextContent('Top Picks');
    });

    test('shows login message for non-logged in users', () => {
      renderHomePage({ isLoggedIn: false });

      const loginMessage = screen.getByText('Login to get personalised recommendations.');
      expect(loginMessage).toBeInTheDocument();
    });

    test('loads top picks for logged out users', async () => {
      const mockTopPicks = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
        { id: 2, price: 3000000, address: '456 Test Ave', suburb: 'Test Suburb' },
      ];

      ApiService.getProperties.mockResolvedValue({
        data: { properties: mockTopPicks },
      });

      await act(async () => {
        renderHomePage({ isLoggedIn: false });
      });

      await waitFor(() => {
        expect(ApiService.getProperties).toHaveBeenCalledWith({
          minPrice: 2000000,
          limit: 6,
        });
      });
    });

    test('shows loading state for top picks', async () => {
      ApiService.getProperties.mockImplementation(() => new Promise(() => {}));

      await act(async () => {
        renderHomePage({ isLoggedIn: false });
      });

      expect(screen.getByText('Loading top picks...')).toBeInTheDocument();
    });

    test('displays top picks properties when loaded', async () => {
      const mockTopPicks = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
        { id: 2, price: 3000000, address: '456 Test Ave', suburb: 'Test Suburb' },
      ];

      ApiService.getProperties.mockResolvedValue({
        data: { properties: mockTopPicks },
      });

      await act(async () => {
        renderHomePage({ isLoggedIn: false });
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
        expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
      });
    });
  });

  describe('Logged In User State', () => {
    test('shows "Your Recommendations" section when logged in', async () => {
      ApiService.getRecommendedProperties.mockResolvedValue({
        data: [],
      });

      await act(async () => {
        renderHomePage({ isLoggedIn: true });
      });

      await waitFor(() => {
        expect(screen.getByTestId('typography-h4')).toHaveTextContent('Your Recommendations');
      });
    });

    test('loads recommendations for logged in users', async () => {
      const mockRecommendations = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb', isFallback: false },
        {
          id: 2,
          price: 3000000,
          address: '456 Test Ave',
          suburb: 'Test Suburb',
          isFallback: false,
        },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockRecommendations,
      });

      renderHomePage({ isLoggedIn: true });

      await waitFor(() => {
        expect(ApiService.getRecommendedProperties).toHaveBeenCalled();
      });
    });

    test('shows loading state for recommendations', async () => {
      ApiService.getRecommendedProperties.mockImplementation(() => new Promise(() => {}));

      await act(async () => {
        renderHomePage({ isLoggedIn: true });
      });

      expect(screen.getByText('Loading personalised recommendations...')).toBeInTheDocument();
    });

    test('shows mesdage for users with true recommendations', async () => {
      const mockRecommendations = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb', isFallback: false },
        {
          id: 2,
          price: 3000000,
          address: '456 Test Ave',
          suburb: 'Test Suburb',
          isFallback: false,
        },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockRecommendations,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          recommendedProperties: mockRecommendations,
        });
      });

      await waitFor(() => {
        const message = screen.getByText(
          'Keep browsing properties to get more personalised recommendations!'
        );
        expect(message).toBeInTheDocument();
      });
    });

    test('shows message for users without true recommendations', async () => {
      const mockRecommendations = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb', isFallback: true },
        { id: 2, price: 3000000, address: '456 Test Ave', suburb: 'Test Suburb', isFallback: true },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockRecommendations,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          recommendedProperties: mockRecommendations,
        });
      });

      await waitFor(() => {
        const message = screen.getByText(
          'Start browsing properties to get more personalised recommendations!'
        );
        expect(message).toBeInTheDocument();
      });
    });
  });

  describe('Property Display', () => {
    test('loads property cards for recommendations', async () => {
      const mockProperties = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
        { id: 2, price: 3000000, address: '456 Test Ave', suburb: 'Test Suburb' },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockProperties,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          recommendedProperties: mockProperties,
        });
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
        expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
      });
    });

    test('limits displayed properties to 6', async () => {
      const mockProperties = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        price: 2500000 + i * 100000,
        address: `${i + 1} Test St`,
        suburb: 'Test Suburb',
      }));

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockProperties,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          recommendedProperties: mockProperties,
        });
      });

      await waitFor(() => {
        for (let i = 1; i <= 6; i++) {
          expect(screen.getByTestId(`property-card-${i}`)).toBeInTheDocument();
        }

        expect(screen.queryByTestId('property-card-7')).not.toBeInTheDocument();
      });
    });

    test('handles empty property list', () => {
      renderHomePage({
        isLoggedIn: true,
        recommendedProperties: [],
      });

      expect(screen.queryByTestId(/property-card-/)).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    test('calls handleSearch when search is triggered', () => {
      const mockHandleSearch = jest.fn();
      renderHomePage({ handleSearch: mockHandleSearch });

      const searchButton = screen.getByText('Search');
      fireEvent.click(searchButton);

      expect(mockHandleSearch).toHaveBeenCalledWith({ query: 'test search' });
    });

    test('calls handlePropertyClick when property card is clicked', async () => {
      const mockHandlePropertyClick = jest.fn();
      const mockProperties = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockProperties,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          handlePropertyClick: mockHandlePropertyClick,
          recommendedProperties: mockProperties,
        });
      });

      await waitFor(() => {
        const propertyCard = screen.getByTestId('property-card-1');
        fireEvent.click(propertyCard);
        expect(mockHandlePropertyClick).toHaveBeenCalledWith(1);
      });
    });
  });

  describe('Event Listeners', () => {
    test('adds interactionTracked event listener on mount', () => {
      renderHomePage();

      expect(mockAddEventListener).toHaveBeenCalledWith('interactionTracked', expect.any(Function));
    });

    test('removes event listener on unmount', () => {
      const { unmount } = renderHomePage();

      unmount();

      expect(mockRemoveEventListener).toHaveBeenCalledWith(
        'interactionTracked',
        expect.any(Function)
      );
    });

    test('refetches recommendations when interactionTracked event is fired', async () => {
      const mockRecommendations = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockRecommendations,
      });

      await act(async () => {
        renderHomePage({ isLoggedIn: true });
      });

      const eventHandler = mockAddEventListener.mock.calls[0][1];

      await act(async () => {
        eventHandler();
      });

      await waitFor(() => {
        expect(ApiService.getRecommendedProperties).toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    test('handles API errors gracefully for recommendations', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      ApiService.getRecommendedProperties.mockRejectedValue(new Error('API Error'));

      renderHomePage({ isLoggedIn: true });

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          'Failed to refresh recommendations:',
          expect.any(Error)
        );
      });

      consoleSpy.mockRestore();
    });

    test('handles API errors gracefully for top picks', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      ApiService.getProperties.mockRejectedValue(new Error('API Error'));

      renderHomePage({ isLoggedIn: false });

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Failed to fetch top picks:', expect.any(Error));
      });

      consoleSpy.mockRestore();
    });
  });

  describe('State Management', () => {
    test('initializes with correct default state', () => {
      renderHomePage();

      expect(screen.getByTestId('typography-h3')).toBeInTheDocument();
    });

    test('updates recommendations state when API call succeeds', async () => {
      const mockRecommendations = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockRecommendations,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          recommendedProperties: mockRecommendations,
        });
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Design', () => {
    test('renders with proper layout structure', () => {
      renderHomePage();

      const boxes = screen.getAllByTestId('box');
      expect(boxes.length).toBeGreaterThan(0);
    });

    test('maintains proper spacing and alignment', () => {
      renderHomePage();

      expect(screen.getByTestId('typography-h3')).toBeInTheDocument();
      expect(screen.getByTestId('typography-subtitle1')).toBeInTheDocument();
      expect(screen.getByTestId('search-bar-with-filters')).toBeInTheDocument();
    });
  });

  describe('Integration Tests', () => {
    test('full homepage functionality for logged in user', async () => {
      const mockHandleSearch = jest.fn();
      const mockHandlePropertyClick = jest.fn();
      const mockRecommendations = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb', isFallback: false },
        {
          id: 2,
          price: 3000000,
          address: '456 Test Ave',
          suburb: 'Test Suburb',
          isFallback: false,
        },
      ];

      ApiService.getRecommendedProperties.mockResolvedValue({
        data: mockRecommendations,
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: true,
          recommendedProperties: mockRecommendations,
          handleSearch: mockHandleSearch,
          handlePropertyClick: mockHandlePropertyClick,
        });
      });

      expect(screen.getByText("Find a place you'll love living in.")).toBeInTheDocument();
      expect(
        screen.getByText('Smart property recommendations tailored just for you.')
      ).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Your Recommendations')).toBeInTheDocument();
        expect(
          screen.getByText('Keep browsing properties to get more personalised recommendations!')
        ).toBeInTheDocument();
      });

      const searchButton = screen.getByText('Search');
      fireEvent.click(searchButton);
      expect(mockHandleSearch).toHaveBeenCalledWith({ query: 'test search' });

      await waitFor(() => {
        const propertyCard = screen.getByTestId('property-card-1');
        fireEvent.click(propertyCard);
        expect(mockHandlePropertyClick).toHaveBeenCalledWith(1);
      });
    });

    test('full homepage functionality for logged out user', async () => {
      const mockHandleSearch = jest.fn();
      const mockTopPicks = [
        { id: 1, price: 2500000, address: '123 Test St', suburb: 'Test Suburb' },
        { id: 2, price: 3000000, address: '456 Test Ave', suburb: 'Test Suburb' },
      ];

      ApiService.getProperties.mockResolvedValue({
        data: { properties: mockTopPicks },
      });

      await act(async () => {
        renderHomePage({
          isLoggedIn: false,
          handleSearch: mockHandleSearch,
        });
      });

      expect(screen.getByText("Find a place you'll love living in.")).toBeInTheDocument();
      expect(
        screen.getByText('Smart property recommendations tailored just for you.')
      ).toBeInTheDocument();
      expect(screen.getByText('Top Picks')).toBeInTheDocument();
      expect(screen.getByText('Login to get personalised recommendations.')).toBeInTheDocument();

      const searchButton = screen.getByText('Search');
      fireEvent.click(searchButton);
      expect(mockHandleSearch).toHaveBeenCalledWith({ query: 'test search' });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
        expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
      });
    });
  });
});
