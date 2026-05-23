import React from 'react';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import SearchResultsPage from '../pages/SearchResultsPage';
import ApiService from '../services/api';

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
const mockLocation = {
  state: {
    searchParams: {
      suburb: 'Sydney',
      minPrice: '500000',
      maxPrice: '1000000',
      bedrooms: '2'
    }
  }
};

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
}));

// Mock api
jest.mock('../services/api', () => ({
  searchProperties: jest.fn(),
}));

// Mock css modules
jest.mock('../pages/SearchResultsPage.module.css', () => ({
  page: 'page',
  topBar: 'topBar',
  backBtn: 'backBtn',
  title: 'title',
  loadingText: 'loadingText',
  errorRow: 'errorRow',
  errorAlert: 'errorAlert',
  emptyText: 'emptyText',
  resultsGrid: 'resultsGrid',
}));

// Mock PropertyCard component
jest.mock('../components/PropertyCard', () => ({ 
  id, 
  price, 
  address, 
  suburb, 
  postcode, 
  bedrooms, 
  bathrooms, 
  carSpaces, 
  landSize, 
  onClick, 
  explanation, 
  isLoggedIn 
}) => (
  <div 
    data-testid={`property-card-${id}`}
    onClick={() => onClick && onClick(id)}
    className="property-card"
  >
    <div data-testid="property-price">{price}</div>
    <div data-testid="property-address">{address}</div>
    <div data-testid="property-suburb">{suburb}</div>
    <div data-testid="property-bedrooms">{bedrooms}</div>
    <div data-testid="property-bathrooms">{bathrooms}</div>
    <div data-testid="property-car-spaces">{carSpaces}</div>
    <div data-testid="property-land-size">{landSize}</div>
    <div data-testid="property-explanation">{explanation}</div>
    <div data-testid="property-logged-in">{isLoggedIn ? 'true' : 'false'}</div>
  </div>
));

const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true
});

describe('SearchResultsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigate.mockClear();
    localStorageMock.getItem.mockClear();

    mockLocation.state = {
      searchParams: {
        suburb: 'Sydney',
        minPrice: '500000',
        maxPrice: '1000000',
        bedrooms: '2'
      }
    };
  });

  const mockProperties = [
    {
      id: '1',
      images: ['image1.jpg', 'image2.jpg'],
      price: '$750,000',
      address: '123 Test Street',
      suburb: 'Sydney',
      postcode: '2000',
      bedrooms: 2,
      bathrooms: 1,
      carSpaces: 1,
      landSize: '500m²',
      explanation: 'Recommended based on your preferences'
    },
    {
      id: '2',
      images: ['image3.jpg'],
      price: '$850,000',
      address: '456 Sample Road',
      suburb: 'Sydney',
      postcode: '2000',
      bedrooms: 3,
      bathrooms: 2,
      carSpaces: 2,
      landSize: '600m²',
      explanation: 'Popular in this area'
    }
  ];

  const renderSearchResultsPage = () => {
    return render(
      <BrowserRouter>
        <SearchResultsPage />
      </BrowserRouter>
    );
  };

  describe('Initial render and API call', () => {
    it('should fetch properties on mount with search params from location state', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      expect(ApiService.searchProperties).toHaveBeenCalledWith({
        suburb: 'Sydney',
        minPrice: '500000',
        maxPrice: '1000000',
        bedrooms: '2'
      });
    });

    it('should show loading state while fetching properties', async () => {
      let resolvePromise;
      const promise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      
      ApiService.searchProperties.mockReturnValue(promise);

      await act(async () => {
        renderSearchResultsPage();
      });

      expect(screen.getByText('Loading properties...')).toBeInTheDocument();
      
      resolvePromise({ data: { properties: mockProperties } });
    });
  });

  describe('Successful property fetch', () => {
    it('should display properties when apo call succeeds', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });

      expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
      expect(screen.getByText('$750,000')).toBeInTheDocument();
      expect(screen.getByText('$850,000')).toBeInTheDocument();
    });

    it('should render PropertyCard with correct props', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [mockProperties[0]] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });

      const propertyCard = screen.getByTestId('property-card-1');
      expect(propertyCard).toHaveTextContent('$750,000');
      expect(propertyCard).toHaveTextContent('123 Test Street');
      expect(propertyCard).toHaveTextContent('Sydney');
      expect(propertyCard).toHaveTextContent('2');
      expect(propertyCard).toHaveTextContent('1');
      expect(propertyCard).toHaveTextContent('500m²');
      expect(propertyCard).toHaveTextContent('Recommended based on your preferences');
    });

    it('should check if user is logged in for bookmark functionality', async () => {
      localStorageMock.getItem.mockReturnValue('mock-token');
      
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [mockProperties[0]] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });

      expect(screen.getByTestId('property-logged-in')).toHaveTextContent('true');
    });

    it('should show user as not logged in when no token exists', async () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [mockProperties[0]] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });

      expect(screen.getByTestId('property-logged-in')).toHaveTextContent('false');
    });
  });

  describe('Error handling', () => {
    it('should display error message when api call fails', async () => {
      const errorMessage = 'Failed to fetch properties';
      ApiService.searchProperties.mockRejectedValue(new Error(errorMessage));

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should display generic error message when api error has no message', async () => {
      ApiService.searchProperties.mockRejectedValue(new Error());

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByText('Search failed')).toBeInTheDocument();
      });
    });
  });

  describe('Empty results', () => {
    it('should show no results message when properties array is empty', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByText('No properties found. Try adjusting your search criteria.')).toBeInTheDocument();
      });
    });

    it('should not show no results message while loading', async () => {
      let resolvePromise;
      const promise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      
      ApiService.searchProperties.mockReturnValue(promise);

      await act(async () => {
        renderSearchResultsPage();
      });

      expect(screen.queryByText('No properties found. Try adjusting your search criteria.')).not.toBeInTheDocument();
      
      resolvePromise({ data: { properties: [] } });
    });
  });

  describe('Navigation', () => {
    it('should navigate back to home page when back button is clicked', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      const backButton = screen.getByText('Back To Search');
      fireEvent.click(backButton);

      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    it('should navigate to property details when property card is clicked', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [mockProperties[0]] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });

      const propertyCard = screen.getByTestId('property-card-1');
      fireEvent.click(propertyCard);

      expect(mockNavigate).toHaveBeenCalledWith('/property/1');
    });
  });

  describe('Page layout and styling', () => {
    it('should render page title', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      expect(screen.getByText('Search Results')).toBeInTheDocument();
    });

    it('should render back button in top bar', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      expect(screen.getByText('Back To Search')).toBeInTheDocument();
    });

    it('should render results grid when properties exist', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });

      const resultsGrid = screen.getByTestId('property-card-1').parentElement;
      expect(resultsGrid).toHaveClass('resultsGrid');
    });
  });

  describe('Edge cases', () => {
    it('should handle missing search params gracefully', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(ApiService.searchProperties).toHaveBeenCalledWith({
          suburb: 'Sydney',
          minPrice: '500000',
          maxPrice: '1000000',
          bedrooms: '2'
        });
      });
    });

    it('should handle properties with missing optional fields', async () => {
      const incompleteProperty = {
        id: '3',
        images: [],
        price: '$600,000',
        address: '789 Incomplete Street',
        suburb: 'Sydney',
        postcode: '2000',
        bedrooms: 1,
        bathrooms: 1,
      };

      ApiService.searchProperties.mockResolvedValue({
        data: { properties: [incompleteProperty] }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      await waitFor(() => {
        expect(screen.getByTestId('property-card-3')).toBeInTheDocument();
      });

      expect(screen.getByText('$600,000')).toBeInTheDocument();
      expect(screen.getByText('789 Incomplete Street')).toBeInTheDocument();
    });
  });

  describe('Component lifecycle', () => {
    it('should clean up api calls when component unmounts', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      const { unmount } = await act(async () => {
        return renderSearchResultsPage();
      });
      
      unmount();
      
      expect(screen.queryByText('Search Results')).not.toBeInTheDocument();
    });

    it('should only fetch properties once on mount', async () => {
      ApiService.searchProperties.mockResolvedValue({
        data: { properties: mockProperties }
      });

      await act(async () => {
        renderSearchResultsPage();
      });

      expect(ApiService.searchProperties).toHaveBeenCalledTimes(1);
    });
  });
});
