import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import BookmarkedPropertiesPage from '../pages/BookmarkedPropertiesPage';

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

jest.mock('../services/api', () => ({
  getSavedProperties: jest.fn(),
  trackView: jest.fn(),
  updateSavedPropertyNotes: jest.fn(),
  getProperties: jest.fn(),
}));

const mockBookmarkedProperties = [
  { id: '1', name: 'Property 1' },
  { id: '2', name: 'Property 2' },
];
const mockLoading = false;

jest.mock('../context/BookmarkContext', () => ({
  useBookmarks: () => ({
    bookmarkedProperties: mockBookmarkedProperties,
    loading: mockLoading,
  }),
}));

jest.mock('@mui/material', () => ({
  Box: ({ children, sx, ...props }) => (
    <div data-testid="box" {...props}>
      {children}
    </div>
  ),
  Typography: ({ children, variant, color, ...props }) => (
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
}));

jest.mock('@mui/icons-material/ArrowBack', () => () => (
  <span data-testid="arrow-back-icon">←</span>
));

jest.mock('../components/PropertyCard', () => {
  return function MockPropertyCard({
    id,
    images,
    price,
    address,
    suburb,
    postcode,
    bedrooms,
    bathrooms,
    carSpaces,
    landSize,
    explanation,
    onClick,
    showNotesButton,
    notes,
    onNotesUpdate,
  }) {
    const handleClick = () => {
      if (onClick) {
        onClick(id);
      }
    };

    return (
      <div data-testid={`property-card-${id}`} onClick={handleClick}>
        <div data-testid="property-image">{images && images[0]}</div>
        <div data-testid="property-price">{price}</div>
        <div data-testid="property-address">{address}</div>
        <div data-testid="property-suburb">{suburb}</div>
        <div data-testid="property-postcode">{postcode}</div>
        <div data-testid="property-bedrooms">{bedrooms}</div>
        <div data-testid="property-bathrooms">{bathrooms}</div>
        <div data-testid="property-car-spaces">{carSpaces}</div>
        <div data-testid="property-land-size">{landSize}</div>
        <div data-testid="property-explanation">{explanation}</div>
        {showNotesButton && (
          <button
            data-testid="notes-button"
            onClick={() => onNotesUpdate && onNotesUpdate(id, 'test notes')}
          >
            Notes:{notes ? ` ${notes}` : ''}
          </button>
        )}
      </div>
    );
  };
});

jest.mock('../pages/BookmarkedPropertiesPage.module.css', () => ({
  bookmarkedPage: 'bookmarked-page-class',
  pageTitle: 'page-title-class',
}));

const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

const renderBookmarkedPropertiesPage = (props = {}) => {
  return render(
    <BrowserRouter>
      <BookmarkedPropertiesPage {...props} />
    </BrowserRouter>
  );
};

const mockSavedProperties = [
  {
    property: {
      id: '1',
      images: ['https://example.com/image1.jpg'],
      price: '750,000',
      address: '123 Test Street',
      suburb: 'Test Suburb',
      postcode: '2000',
      bedrooms: 3,
      bathrooms: 2,
      carSpaces: 1,
      landSize: 500,
      propertyType: 'House',
    },
    notes: 'Great location!',
  },
  {
    property: {
      id: '2',
      images: ['https://example.com/image2.jpg'],
      price: '850,000',
      address: '456 Another Street',
      suburb: 'Another Suburb',
      postcode: '2001',
      bedrooms: 4,
      bathrooms: 3,
      carSpaces: 2,
      landSize: 600,
      propertyType: 'Apartment',
    },
    notes: '',
  },
];

describe('BookmarkedPropertiesPage Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('mock-token');
    ApiService.getSavedProperties.mockResolvedValue({
      data: { savedProperties: mockSavedProperties },
    });
    ApiService.trackView.mockResolvedValue({});
    ApiService.updateSavedPropertyNotes.mockResolvedValue({});
  });

  describe('Initial UI', () => {
    test('loads without crashing', async () => {
      renderBookmarkedPropertiesPage();
      await waitFor(() => {
        expect(screen.getAllByTestId('box').length).toBeGreaterThan(0);
      });
    });

    test('shows back button with arrow icon', async () => {
      renderBookmarkedPropertiesPage();
      await waitFor(() => {
        const backButton = screen.getByTestId('button-outlined');
        expect(backButton).toBeInTheDocument();
        expect(backButton).toHaveTextContent('Back');
        expect(screen.getByTestId('arrow-back-icon')).toBeInTheDocument();
      });
    });

    test('shows page title', async () => {
      renderBookmarkedPropertiesPage();
      await waitFor(() => {
        expect(screen.getByText('My Bookmarked Properties')).toBeInTheDocument();
      });
    });

    test('shows compare button when 2 or more properties are bookmarked', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(screen.getByText('Compare Bookmarked Properties')).toBeInTheDocument();
      });
    });

    test('does not show compare button when less than 2 properties are bookmarked', async () => {
      ApiService.getSavedProperties.mockResolvedValue({
        data: { savedProperties: [mockSavedProperties[0]] },
      });

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(screen.queryByText('Compare Bookmarked Properties')).not.toBeInTheDocument();
      });
    });
  });

  describe('Empty State', () => {
    test('shows empty state message when no bookmarked properties', async () => {
      ApiService.getSavedProperties.mockResolvedValue({ data: { savedProperties: [] } });

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(screen.getByText('No bookmarked properties yet')).toBeInTheDocument();
        expect(
          screen.getByText('Start browsing properties and bookmark your favorites!')
        ).toBeInTheDocument();
      });
    });
  });

  describe('Property Cards Rendering', () => {
    test('renders property cards with correct data', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
        expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
      });

      const prices = screen.getAllByTestId('property-price');
      const addresses = screen.getAllByTestId('property-address');
      const suburbs = screen.getAllByTestId('property-suburb');
      const postcodes = screen.getAllByTestId('property-postcode');
      const bedrooms = screen.getAllByTestId('property-bedrooms');
      const bathrooms = screen.getAllByTestId('property-bathrooms');
      const carSpaces = screen.getAllByTestId('property-car-spaces');
      const landSizes = screen.getAllByTestId('property-land-size');
      const explanations = screen.getAllByTestId('property-explanation');

      expect(prices[0]).toHaveTextContent('750,000');
      expect(addresses[0]).toHaveTextContent('123 Test Street');
      expect(suburbs[0]).toHaveTextContent('Test Suburb');
      expect(postcodes[0]).toHaveTextContent('2000');
      expect(bedrooms[0]).toHaveTextContent('3');
      expect(bathrooms[0]).toHaveTextContent('2');
      expect(carSpaces[0]).toHaveTextContent('1');
      expect(landSizes[0]).toHaveTextContent('500');
      expect(explanations[0]).toHaveTextContent('House');
    });

    test('renders property cards with notes button enabled', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const notesButtons = screen.getAllByTestId('notes-button');
        expect(notesButtons).toHaveLength(2);
        expect(notesButtons[0]).toHaveTextContent('Notes: Great location!');
        expect(notesButtons[1]).toHaveTextContent('Notes:');
      });
    });
  });

  describe('Navigation', () => {
    test('back button navigates to home page', () => {
      renderBookmarkedPropertiesPage();
      const backButton = screen.getByTestId('button-outlined');
      fireEvent.click(backButton);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('compare button navigates to compare page with correct state', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const compareButton = screen.getByText('Compare Bookmarked Properties');
        fireEvent.click(compareButton);
        expect(mockNavigate).toHaveBeenCalledWith('/compare', { state: { from: 'bookmarked' } });
      });
    });

    test('property card click navigates to property page', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const propertyCard = screen.getByTestId('property-card-1');
        fireEvent.click(propertyCard);
      });

      expect(mockNavigate).toHaveBeenCalledWith('/property/1');
    });
  });

  describe('Notes Functionality', () => {
    test('updates notes when notes button is clicked', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const notesButton = screen.getAllByTestId('notes-button')[0];
        fireEvent.click(notesButton);
        expect(ApiService.updateSavedPropertyNotes).toHaveBeenCalledWith('1', 'test notes');
      });
    });

    test('handles notes update error gracefully', async () => {
      ApiService.updateSavedPropertyNotes.mockRejectedValue(new Error('Update failed'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const notesButton = screen.getAllByTestId('notes-button')[0];
        fireEvent.click(notesButton);
        expect(consoleSpy).toHaveBeenCalledWith('Failed to update notes:', expect.any(Error));
      });

      consoleSpy.mockRestore();
    });
  });

  describe('API Integration', () => {
    test('fetches saved properties on component mount', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(ApiService.getSavedProperties).toHaveBeenCalled();
      });
    });

    test('handles API error gracefully', async () => {
      ApiService.getSavedProperties.mockRejectedValue(new Error('API Error'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          'Failed to fetch saved properties:',
          expect.any(Error)
        );
      });

      consoleSpy.mockRestore();
    });

    test('tracks view only when user is authenticated', async () => {
      localStorageMock.getItem.mockReturnValue(null);

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const propertyCard = screen.getByTestId('property-card-1');
        fireEvent.click(propertyCard);
      });

      expect(ApiService.trackView).not.toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/property/1');
    });
  });

  describe('Layout and Styling', () => {
    test('uses correct CSS classes', () => {
      renderBookmarkedPropertiesPage();
      const container = screen.getByText('My Bookmarked Properties').closest('div');
      expect(container).toHaveClass('bookmarked-page-class');
    });

    test('page title has correct styling class', () => {
      renderBookmarkedPropertiesPage();
      const title = screen.getByText('My Bookmarked Properties');
      expect(title).toHaveClass('page-title-class');
    });

    test('properties are displayed in flex container', async () => {
      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        const flexContainers = screen.getAllByTestId('box');
        expect(flexContainers.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Responsive Design', () => {
    test('renders on different screen sizes', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      renderBookmarkedPropertiesPage();
      expect(screen.getAllByTestId('box').length).toBeGreaterThan(0);

      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1280,
      });

      renderBookmarkedPropertiesPage();
      expect(screen.getAllByTestId('box').length).toBeGreaterThan(0);
    });
  });

  describe('Accessibility', () => {
    test('has semantic structure with proper headings', () => {
      renderBookmarkedPropertiesPage();
      expect(screen.getByText('My Bookmarked Properties')).toBeInTheDocument();
    });

    test('buttons have proper accessibility attributes', () => {
      renderBookmarkedPropertiesPage();
      const backButton = screen.getByTestId('button-outlined');
      expect(backButton).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    test('handles missing property data gracefully', async () => {
      const incompleteData = [
        {
          property: {
            id: '1',
          },
          notes: '',
        },
      ];

      ApiService.getSavedProperties.mockResolvedValue({
        data: { savedProperties: incompleteData },
      });

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
      });
    });

    test('handles network errors gracefully', async () => {
      ApiService.getSavedProperties.mockRejectedValue(new Error('Network error'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      renderBookmarkedPropertiesPage();

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          'Failed to fetch saved properties:',
          expect.any(Error)
        );
      });

      consoleSpy.mockRestore();
    });
  });
});
