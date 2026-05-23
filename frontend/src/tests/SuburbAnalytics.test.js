import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import SuburbAnalytics from '../pages/SuburbAnalytics';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});
import ApiService from '../services/api';

// mock api service
jest.mock('../services/api', () => ({
  getSuburbByName: jest.fn(),
}));

// mock react router
const mockNavigate = jest.fn();
const mockParams = { suburbName: 'Test Suburb' };
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useParams: () => mockParams,
}));

// mock chart
jest.mock('../components/Chart', () => ({ suburb, propertyType, title }) => (
  <div data-testid={`chart-${propertyType}`}>
    <span data-testid="chart-title">{title}</span>
    <span data-testid="chart-suburb">{suburb}</span>
  </div>
));

// mock mui
jest.mock('@mui/material', () => ({
  Button: ({ children, onClick, variant, sx, ...props }) => (
    <button 
      data-testid={`button-${variant}`} 
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  ),
  Box: ({ children, sx, ...props }) => (
    <div data-testid="box" {...props}>{children}</div>
  ),
  Typography: ({ children, variant, fontWeight, color, gutterBottom, sx, ...props }) => (
    <div 
      data-testid={`typography-${variant}`} 
      data-font-weight={fontWeight}
      data-color={color}
      {...props}
    >
      {children}
    </div>
  ),
  Divider: ({ sx, ...props }) => (
    <div data-testid="divider" {...props} />
  ),
  TableContainer: ({ children, component, variant, ...props }) => (
    <div data-testid="table-container" {...props}>{children}</div>
  ),
  Paper: ({ children, variant, ...props }) => (
    <div data-testid="paper" {...props}>{children}</div>
  ),
  Table: ({ children, size, ...props }) => (
    <table data-testid="table" data-size={size} {...props}>{children}</table>
  ),
  TableHead: ({ children, ...props }) => (
    <thead data-testid="table-head" {...props}>{children}</thead>
  ),
  TableRow: ({ children, ...props }) => (
    <tr data-testid="table-row" {...props}>{children}</tr>
  ),
  TableCell: ({ children, ...props }) => (
    <td data-testid="table-cell" {...props}>{children}</td>
  ),
  TableBody: ({ children, ...props }) => (
    <tbody data-testid="table-body" {...props}>{children}</tbody>
  ),
}));

const mockSuburbData = {
  name: 'Test Suburb',
  description: 'A beautiful test suburb with great amenities',
  postcode: '2000',
  state: 'NSW',
  latitude: -33.8688,
  longitude: 151.2093,
  population: 15000,
  medianHousePrice: 1200000,
  medianUnitPrice: 800000,
  transportScore: 8.5,
  amenityScore: 7.8,
  crimeRate: 'Low',
  unemploymentRate: 4.2,
};

const renderSuburbAnalytics = (props = {}) => {
  return render(
    <BrowserRouter>
      <SuburbAnalytics {...props} />
    </BrowserRouter>
  );
};

describe('SuburbAnalytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    ApiService.getSuburbByName.mockResolvedValue({ data: { suburb: mockSuburbData } });
  });

  describe('Loading State', () => {
    test('shows loading message initially', () => {
      ApiService.getSuburbByName.mockImplementation(() => new Promise(() => {}));
      
      renderSuburbAnalytics();
      
      expect(screen.getByText('Loading suburb analytics...')).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    test('shows error message when api call fails', async () => {
      const errorMessage = 'Failed to load suburb data';
      ApiService.getSuburbByName.mockRejectedValue(new Error(errorMessage));
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    test('shows generic error message when error has no message', async () => {
      ApiService.getSuburbByName.mockRejectedValue({});
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Failed to load suburb data')).toBeInTheDocument();
      });
    });
  });

  describe('No Data State', () => {
    test('shows no data message when suburb is null', async () => {
      ApiService.getSuburbByName.mockResolvedValue({ data: { suburb: null } });
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('No data found for this suburb.')).toBeInTheDocument();
      });
    });
  });

  describe('Successful Data Rendering', () => {
    test('renders back button with correct text', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        const backButton = screen.getByTestId('button-contained');
        expect(backButton).toHaveTextContent('Back To Property Details');
      });
    });

    test('navigated back when back button is clicked', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        const backButton = screen.getByTestId('button-contained');
        fireEvent.click(backButton);
        expect(mockNavigate).toHaveBeenCalledWith(-1);
      });
    });

    test('displays suburb name in title', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByTestId('typography-h2')).toHaveTextContent('About Test Suburb');
      });
    });

    test('displays suburb description', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        const description = screen.getByText('A beautiful test suburb with great amenities');
        expect(description).toBeInTheDocument();
      });
    });

    test('renders divider after description', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByTestId('divider')).toBeInTheDocument();
      });
    });
  });

  describe('Suburb Statistics', () => {
    test('displays location information correctly', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Postcode:')).toBeInTheDocument();
        expect(screen.getByText('2000')).toBeInTheDocument();
        expect(screen.getByText('State:')).toBeInTheDocument();
        expect(screen.getByText('NSW')).toBeInTheDocument();
        expect(screen.getByText('Coordinates:')).toBeInTheDocument();
        expect(screen.getByText('-33.8688, 151.2093')).toBeInTheDocument();
      });
    });

    test('displays demographics information correctly', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Population:')).toBeInTheDocument();
        expect(screen.getByText('15,000')).toBeInTheDocument();
      });
    });

    test('displays transport score correctly', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Transport Score:')).toBeInTheDocument();
        expect(screen.getByText('8.5')).toBeInTheDocument();
      });
    });

    test('displays amenity score correctly', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Amenity Score:')).toBeInTheDocument();
        expect(screen.getByText('7.8')).toBeInTheDocument();
      });
    });

    test('displays other metrics correctly', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Crime Rate:')).toBeInTheDocument();
        expect(screen.getByText('Low')).toBeInTheDocument();
        expect(screen.getByText('Unemployment Rate:')).toBeInTheDocument();
        expect(screen.getByText('4.2%')).toBeInTheDocument();
      });
    });
  });

  describe('School Rankings Table', () => {
    test('displays school rankings table title', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        const title = screen.getByText('Local Schools and Facilities');
        expect(title).toBeInTheDocument();
      });
    });
  });

  describe('Price Trend Charts', () => {
    test('displays charts section title', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByTestId('typography-h4')).toHaveTextContent('5 Year Median Price Trends');
      });
    });

    test('rendees house price trend chart', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        const houseChart = screen.getByTestId('chart-house');
        expect(houseChart).toBeInTheDocument();
        expect(houseChart).toHaveTextContent('House Price Trend');
        expect(houseChart).toHaveTextContent('Test Suburb');
      });
    });

    test('renders unit price trend chart', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        const unitChart = screen.getByTestId('chart-unit');
        expect(unitChart).toBeInTheDocument();
        expect(unitChart).toHaveTextContent('Unit Price Trend');
        expect(unitChart).toHaveTextContent('Test Suburb');
      });
    });
  });

  describe('API Integration', () => {
    test('calls api with correct suburb name', async () => {
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(ApiService.getSuburbByName).toHaveBeenCalledWith('Test Suburb');
      });
    });

    test('calls api only when suburbName changes', async () => {
      const { rerender } = renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(ApiService.getSuburbByName).toHaveBeenCalledTimes(1);
      });

      // Change the mock params to simulate a different suburb
      mockParams.suburbName = 'Another Suburb';
      rerender(
        <BrowserRouter>
          <SuburbAnalytics />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(ApiService.getSuburbByName).toHaveBeenCalledTimes(2);
        expect(ApiService.getSuburbByName).toHaveBeenCalledWith('Another Suburb');
      });
    });
  });

  describe('Edge Cases', () => {
    test('handles missing population gracefully', async () => {
      const suburbWithoutPopulation = { ...mockSuburbData, population: null };
      ApiService.getSuburbByName.mockResolvedValue({ data: { suburb: suburbWithoutPopulation } });
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Population:')).toBeInTheDocument();
      });
    });

    test('handles missing property prices gracefully', async () => {
      const suburbWithoutPrices = { ...mockSuburbData, medianHousePrice: null, medianUnitPrice: null };
      ApiService.getSuburbByName.mockResolvedValue({ data: { suburb: suburbWithoutPrices } });
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Median House Price:')).toBeInTheDocument();
        expect(screen.getByText('Median Unit Price:')).toBeInTheDocument();
      });
    });

    test('handles missing scores gracefully', async () => {
      const suburbWithoutScores = { ...mockSuburbData, transportScore: null, amenityScore: null };
      ApiService.getSuburbByName.mockResolvedValue({ data: { suburb: suburbWithoutScores } });
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Transport Score:')).toBeInTheDocument();
        expect(screen.getByText('Amenity Score:')).toBeInTheDocument();
      });
    });

    test('handles missing crime and unemployment data gracefully', async () => {
      const suburbWithoutCrimeData = { ...mockSuburbData, crimeRate: null, unemploymentRate: null };
      ApiService.getSuburbByName.mockResolvedValue({ data: { suburb: suburbWithoutCrimeData } });
      
      renderSuburbAnalytics();
      
      await waitFor(() => {
        expect(screen.getByText('Crime Rate:')).toBeInTheDocument();
        expect(screen.getByText('Unemployment Rate:')).toBeInTheDocument();
      });
    });
  });

  describe('Component Lifecycle', () => {
    test('sets loading state correctly during API call', async () => {
      let resolvePromise;
      const promise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      ApiService.getSuburbByName.mockReturnValue(promise);
      
      renderSuburbAnalytics();
      
      // Should show loading initially
      expect(screen.getByText('Loading suburb analytics...')).toBeInTheDocument();
      
      // Resolve the promise
      resolvePromise({ data: { suburb: mockSuburbData } });
      
      await waitFor(() => {
        expect(screen.queryByText('Loading suburb analytics...')).not.toBeInTheDocument();
        expect(screen.getByText('About Test Suburb')).toBeInTheDocument();
      });
    });
  });
});
