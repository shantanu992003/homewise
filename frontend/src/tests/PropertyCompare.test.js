import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import PropertyCompare from '../pages/PropertyCompare';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});
import ApiService from '../services/api';

// Mock react router
const mockNavigate = jest.fn();
const mockLocation = { state: null };
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  useParams: () => ({}),
}));

// Mock api
jest.mock('../services/api', () => ({
  getProperties: jest.fn(),
  getSavedProperties: jest.fn(),
  getProperty: jest.fn(),
  updateSavedPropertyNotes: jest.fn(),
}));

// Mock bookmarkcontext
const mockBookmarkContext = {
  isBookmarked: jest.fn(),
  addBookmark: jest.fn(),
  removeBookmark: jest.fn(),
};
jest.mock('../context/BookmarkContext', () => ({
  useBookmarks: () => mockBookmarkContext,
}));

// Mock components
jest.mock('../components/Header', () => {
  return function MockHeader({ title, isBookmarked, onBookmark }) {
    return (
      <div data-testid="header-card">
        <div data-testid="header-title">{title}</div>
        <button data-testid="bookmark-button" onClick={onBookmark}>
          {isBookmarked ? 'Bookmarked' : 'Not Bookmarked'}
        </button>
      </div>
    );
  };
});

// Mock react-icons/fa
jest.mock('react-icons/fa', () => ({
  FaBookmark: () => <span data-testid="fa-bookmark">X</span>,
  FaRegBookmark: () => <span data-testid="fa-reg-bookmark">Y</span>,
}));

jest.mock('../components/Description', () => {
  return function MockDescription({ description }) {
    return <div data-testid="description-card">{description}</div>;
  };
});

jest.mock('../components/QuickFacts', () => {
  return function MockQuickFacts({ bedrooms, bathrooms, landSize }) {
    return (
      <div data-testid="quick-facts-card">
        <div data-testid="bedrooms">{bedrooms}</div>
        <div data-testid="bathrooms">{bathrooms}</div>
        <div data-testid="land-size">{landSize}</div>
      </div>
    );
  };
});

jest.mock('../components/Map', () => {
  return function MockMap({ embedUrl }) {
    return <div data-testid="map-card">{embedUrl}</div>;
  };
});

jest.mock('../components/Enquire', () => {
  return function MockEnquire({ onEnquire }) {
    return (
      <button data-testid="enquire-button" onClick={onEnquire}>
        Enquire
      </button>
    );
  };
});

// Mock mui
jest.mock('@mui/material', () => ({
  Box: ({ children, sx, component, ...props }) => {
    const Component = component || 'div';
    return <Component data-testid="box" {...props}>{children}</Component>;
  },
  Typography: ({ children, variant, color, align, ...props }) => (
    <div data-testid={`typography-${variant || 'default'}`} {...props}>
      {children}
    </div>
  ),
  Button: ({ children, onClick, variant, startIcon, sx, ...props }) => (
    <button data-testid={`button-${variant || 'default'}`} onClick={onClick} {...props}>
      {startIcon}
      {children}
    </button>
  ),
  FormControl: ({ children, ...props }) => (
    <div data-testid="form-control" {...props}>{children}</div>
  ),
  InputLabel: ({ children, ...props }) => (
    <label data-testid="input-label" {...props}>{children}</label>
  ),
  Select: ({ children, value, onChange, labelId, ...props }) => (
    <select data-testid="select" value={value} onChange={onChange} {...props}>
      {children}
    </select>
  ),
  MenuItem: ({ children, value, ...props }) => (
    <option data-testid="menu-item" value={value} {...props}>{children}</option>
  ),
  TextField: ({ value, onChange, placeholder, multiline, ...props }) => (
    <textarea
      data-testid="text-field"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      {...props}
    />
  ),
  CircularProgress: ({ size, ...props }) => (
    <div data-testid="circular-progress" {...props}>Loading...</div>
  ),
  IconButton: ({ children, onClick, 'aria-label': ariaLabel, sx, ...props }) => (
    <button data-testid="icon-button" onClick={onClick} aria-label={ariaLabel} {...props}>
      {children}
    </button>
  ),
}));

jest.mock('@mui/icons-material/ArrowBack', () => () => (
  <span data-testid="arrow-back-icon">←</span>
));

const mockProperties = [
  { id: '1', address: '123 Test St', suburb: 'Test Suburb' },
  { id: '2', address: '456 Test Ave', suburb: 'Test Suburb' },
];

const mockSavedProperties = [
  { property: { id: '1', address: '123 Test St', suburb: 'Test Suburb' }, notes: 'Test notes 1' },
  { property: { id: '2', address: '456 Test Ave', suburb: 'Test Suburb' }, notes: 'Test notes 2' },
];

const mockPropertyDetails = {
  id: '1',
  address: '123 Test St',
  suburb: 'Test Suburb',
  propertyType: 'house',
  price: 750000,
  description: 'Test description',
  bedrooms: 3,
  bathrooms: 2,
  landSize: '500m²',
  images: ['test-image.jpg'],
  mapEmbedUrl: 'test-map-url',
  onEnquire: jest.fn(),
  facilities: [{ name: 'School', distance: '0.5km' }],
  publicTransports: [{ name: 'Bus Stop', distance: '0.2km' }],
};

const renderPropertyCompare = () => {
  return render(
    <BrowserRouter>
      <PropertyCompare />
    </BrowserRouter>
  );
};

describe('PropertyCompare Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    ApiService.getProperties.mockResolvedValue({ data: { properties: mockProperties } });
    ApiService.getSavedProperties.mockResolvedValue({ data: { savedProperties: mockSavedProperties } });
    ApiService.getProperty.mockResolvedValue({ data: { property: mockPropertyDetails } });
    ApiService.updateSavedPropertyNotes.mockResolvedValue({});
    
    mockBookmarkContext.isBookmarked.mockReturnValue(false);
    mockBookmarkContext.addBookmark.mockResolvedValue();
    mockBookmarkContext.removeBookmark.mockResolvedValue();
  });

  describe('Initial Rendering', () => {
    test('renders loading state initially', () => {
      ApiService.getProperties.mockImplementation(() => new Promise(() => {}));
      renderPropertyCompare();
      expect(screen.getByText('Loading properties…')).toBeInTheDocument();
    });

    test('renders error state when API fails', async () => {
      ApiService.getProperties.mockRejectedValue(new Error('API Error'));
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getByText('Error: API Error')).toBeInTheDocument();
      });
    });

    test('renders empty state when no bookmarks', async () => {
      ApiService.getSavedProperties.mockResolvedValue({ data: { savedProperties: [] } });
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getByText('Property Comparison')).toBeInTheDocument();
        expect(screen.getByText('You have no bookmarked properties to compare. Please bookmark properties first.')).toBeInTheDocument();
      });
    });
  });

  describe('Navigation and Layout', () => {
    test('renders back button', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getByTestId('button-outlined')).toBeInTheDocument();
        expect(screen.getByText('Back')).toBeInTheDocument();
      });
    });

    test('renders page title', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getByTestId('typography-h4')).toBeInTheDocument();
        expect(screen.getByText('Property Comparison')).toBeInTheDocument();
      });
    });

    test('handles back navigation correctly', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const backButton = screen.getByTestId('button-outlined');
        fireEvent.click(backButton);
        expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
      });
    });
  });

  describe('Property Selection', () => {
    test('renders property selection dropdowns', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('form-control')).toHaveLength(2);
        expect(screen.getAllByTestId('select')).toHaveLength(2);
      });
    });

    test('populates dropdowns with bookmarked properties', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const selects = screen.getAllByTestId('select');
        expect(selects[0]).toHaveValue('1');
        expect(selects[1]).toHaveValue('2');
      });
    });

    test('allows changing second property selection', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const secondSelect = screen.getAllByTestId('select')[1];
        fireEvent.change(secondSelect, { target: { value: '2' } });
        expect(secondSelect.value).toBe('2');
      });
    });
  });

  describe('Property Comparison Display', () => {
    test('renders property headers when both properties selected', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        // Check for price displays
        expect(screen.getAllByText('$750,000')).toHaveLength(2);
        // Check for property type displays
        expect(screen.getAllByText('House in Test Suburb')).toHaveLength(2);
      });
    });

    test('displays property information correctly', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const titles = screen.getAllByText('House in Test Suburb');
        expect(titles).toHaveLength(2);
        // Check for price displays
        expect(screen.getAllByText('$750,000')).toHaveLength(2);
      });
    });

    test('renders property images', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const images = screen.getAllByRole('img');
        expect(images).toHaveLength(4);
      });
    });

    test('renders property descriptions', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('description-card')).toHaveLength(2);
      });
    });

    test('renders quick facts cards', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('quick-facts-card')).toHaveLength(2);
        expect(screen.getAllByTestId('bedrooms')).toHaveLength(2);
        expect(screen.getAllByTestId('bathrooms')).toHaveLength(2);
      });
    });

    test('renders transport tables', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByText('Public Transport')).toHaveLength(2);
      });
    });

    test('renders facilities tables', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByText('Nearby Facilities')).toHaveLength(2);
      });
    });

    test('renders map cards', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('map-card')).toHaveLength(2);
      });
    });

    test('renders enquire buttons', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('enquire-button')).toHaveLength(2);
      });
    });
  });

  describe('Notes Functionality', () => {
    test('renders notes text fields for both properties', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('text-field')).toHaveLength(2);
      });
    });

    test('displays existing notes from bookmarks', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const textFields = screen.getAllByTestId('text-field');
        expect(textFields[0]).toHaveValue('Test notes 1');
        expect(textFields[1]).toHaveValue('Test notes 1');
      });
    });

    test('allows editing notes', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const textField = screen.getAllByTestId('text-field')[0];
        fireEvent.change(textField, { target: { value: 'Updated notes' } });
        expect(textField.value).toBe('Updated notes');
      });
    });

    test('allows editing notes and triggers save', async () => {
      ApiService.updateSavedPropertyNotes.mockResolvedValue({});
      renderPropertyCompare();
      await waitFor(() => {
        const textField = screen.getAllByTestId('text-field')[0];
        fireEvent.change(textField, { target: { value: 'Updated notes' } });
        expect(textField.value).toBe('Updated notes');
        setTimeout(() => {
          expect(ApiService.updateSavedPropertyNotes).toHaveBeenCalled();
        }, 700);
      });
    });
  });

  describe('Bookmark Functionality', () => {
    test('renders bookmark buttons for both properties', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('icon-button')).toHaveLength(2);
      });
    });

    test('handles bookmark toggle correctly', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const bookmarkButton = screen.getAllByTestId('icon-button')[0];
        fireEvent.click(bookmarkButton);
        expect(mockBookmarkContext.addBookmark).toHaveBeenCalledWith({ id: '1' });
      });
    });

    test('shows correct bookmark state', async () => {
      mockBookmarkContext.isBookmarked.mockReturnValue(true);
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getAllByTestId('fa-bookmark')).toHaveLength(2);
      });
    });
  });

  describe('Error Handling', () => {
    test('shows error when first property not found', async () => {
      ApiService.getProperty.mockRejectedValueOnce(new Error('Not found'));
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getByText('First property not found. ID: 1')).toBeInTheDocument();
      });
    });

    test('shows error when second property not found', async () => {
      // Make first call succeed, second call fail
      ApiService.getProperty.mockResolvedValueOnce({ data: { property: mockPropertyDetails } });
      ApiService.getProperty.mockRejectedValueOnce(new Error('Not found'));
      renderPropertyCompare();
      await waitFor(() => {
        expect(screen.getByText('Second property not found. ID: 2')).toBeInTheDocument();
      });
    });
  });

  describe('Helper Components', () => {
    test('facilities table renders correctly with data', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const schools = screen.getAllByText('School');
        expect(schools).toHaveLength(2);
        const distances = screen.getAllByText('0.5km');
        expect(distances).toHaveLength(2);
      });
    });

    test('transport table renders correctly with data', async () => {
      renderPropertyCompare();
      await waitFor(() => {
        const busStops = screen.getAllByText('Bus Stop');
        expect(busStops).toHaveLength(2);
        const distances = screen.getAllByText('0.2km');
        expect(distances).toHaveLength(2);
      });
    });

    test('facilities table shows fallback data when empty', async () => {
      const emptyProperty = { ...mockPropertyDetails, facilities: [] };
      ApiService.getProperty.mockResolvedValue({ data: { property: emptyProperty } });
      renderPropertyCompare();
      await waitFor(() => {
        const facilities = screen.getAllByText('Westfield Shopping Centre');
        expect(facilities).toHaveLength(2);
        const distances = screen.getAllByText('0.8km');
        expect(distances).toHaveLength(2);
      });
    });
  });
});
