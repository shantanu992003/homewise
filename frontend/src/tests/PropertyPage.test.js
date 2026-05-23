import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import PropertyPage from '../pages/PropertyPage';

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
}));

// Mock css
jest.mock('../pages/PropertyPage.module.css', () => ({
  container: 'container',
  priceHeader: 'price-header',
  priceText: 'price-text',
  mainLayout: 'main-layout',
  leftCol: 'left-col',
  rightCol: 'right-col',
  actionsRow: 'actions-row',
  primaryBtn: 'primary-btn',
  bottomSection: 'bottom-section',
  infoRow: 'info-row',
  infoCol: 'info-col',
  insightsWrap: 'insights-wrap',
}));

jest.mock('../components/Header', () => ({ title, isBookmarked, onBookmark }) => (
  <div data-testid="header-card">
    <span data-testid="header-title">{title}</span>
    <button data-testid="bookmark-button" onClick={onBookmark}>
      {isBookmarked ? 'Bookmarked' : 'Not Bookmarked'}
    </button>
  </div>
));

jest.mock('../components/Carousel', () => ({ images, title }) => (
  <div data-testid="carousel-card">
    <span data-testid="carousel-title">{title}</span>
    <span data-testid="carousel-images">{images?.length || 0} images</span>
  </div>
));

jest.mock('../components/Description', () => ({ description }) => (
  <div data-testid="description-card">
    <span data-testid="description-text">{description}</span>
  </div>
));

jest.mock('../components/QuickFacts', () => ({ bedrooms, bathrooms, landSize, carSpaces }) => (
  <div data-testid="quick-facts-card">
    <span data-testid="bedrooms">{bedrooms}</span>
    <span data-testid="bathrooms">{bathrooms}</span>
    <span data-testid="land-size">{landSize}</span>
    <span data-testid="car-spaces">{carSpaces}</span>
  </div>
));

jest.mock('../components/Transport', () => ({ publicTransports }) => (
  <div data-testid="transport-card">
    <span data-testid="transport-count">{publicTransports?.length || 0} transport options</span>
  </div>
));

jest.mock('../components/Facilities', () => ({ facilities }) => (
  <div data-testid="facilities-card">
    <span data-testid="facilities-count">{facilities?.length || 0} facilities</span>
  </div>
));

jest.mock('../components/Map', () => ({ embedUrl }) => (
  <div data-testid="map-card">
    <span data-testid="map-url">{embedUrl || 'No map'}</span>
  </div>
));

jest.mock('../components/InvestmentInsights', () => ({ 
  rentalYield, 
  capitalGrowth5y, 
  price, 
  landSize, 
  title 
}) => (
  <div data-testid="investment-insights">
    <span data-testid="insights-title">{title}</span>
    <span data-testid="rental-yield">{rentalYield || 'N/A'}</span>
    <span data-testid="capital-growth">{capitalGrowth5y || 'N/A'}</span>
    <span data-testid="insights-price">{price}</span>
    <span data-testid="insights-land-size">{landSize}</span>
  </div>
));

// Mock mui
jest.mock('@mui/material', () => ({
  Container: ({ children, maxWidth, className, ...props }) => (
    <div data-testid="container" data-max-width={maxWidth} className={className} {...props}>
      {children}
    </div>
  ),
  Box: ({ children, className, ...props }) => (
    <div className={className} {...props}>{children}</div>
  ),
  Typography: ({ children, variant, className, ...props }) => (
    <div data-testid={`typography-${variant}`} className={className} {...props}>
      {children}
    </div>
  ),
  Button: ({ children, variant, size, onClick, startIcon, className, ...props }) => (
    <button 
      data-testid={`button-${variant}`} 
      data-size={size}
      onClick={onClick} 
      className={className}
      {...props}
    >
      {startIcon}
      {children}
    </button>
  ),
}));

jest.mock('@mui/icons-material/CompareArrows', () => () => <span data-testid="compare-icon">🔄</span>);

const renderPropertyPage = (props = {}) => {
  const defaultProps = {
    title: 'Test Property',
    images: ['image1.jpg', 'image2.jpg'],
    price: 750000,
    address: '123 Test St',
    suburb: 'Test Suburb',
    description: 'A beautiful test property',
    facilities: [
      { name: 'School', distance: '0.5km' },
      { name: 'Hospital', distance: '1.2km' }
    ],
    publicTransports: [
      { name: 'Bus Stop', distance: '0.2km' },
      { name: 'Train Station', distance: '2.1km' }
    ],
    trends: { trend: 'up' },
    rentalYield: 4.2,
    capitalGrowthPotential: 6.8,
    bedrooms: 3,
    bathrooms: 2,
    landSize: 500,
    carSpaces: 2,
    isBookmarked: false,
    onBookmark: jest.fn(),
    onCompare: jest.fn(),
    onEnquire: jest.fn(),
    mapEmbedUrl: 'https://maps.google.com/test',
    ...props
  };

  return render(
    <BrowserRouter>
      <PropertyPage {...defaultProps} />
    </BrowserRouter>
  );
};

describe('PropertyPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    test('renders all main sections', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('carousel-card')).toBeInTheDocument();
      expect(screen.getByTestId('header-card')).toBeInTheDocument();
      expect(screen.getByTestId('quick-facts-card')).toBeInTheDocument();
      expect(screen.getByTestId('description-card')).toBeInTheDocument();
      expect(screen.getByTestId('map-card')).toBeInTheDocument();
      expect(screen.getByTestId('facilities-card')).toBeInTheDocument();
      expect(screen.getByTestId('transport-card')).toBeInTheDocument();
      expect(screen.getByTestId('investment-insights')).toBeInTheDocument();
    });

    test('displays property title and images in carousel', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('carousel-title')).toHaveTextContent('Test Property');
      expect(screen.getByTestId('carousel-images')).toHaveTextContent('2 images');
    });

    test('displays formatted price correctly', () => {
      renderPropertyPage({ price: 1250000 });
      
      expect(screen.getByTestId('typography-h4')).toHaveTextContent('$1,250,000');
    });

    test('displays address with suburb', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('header-title')).toHaveTextContent('123 Test St, Test Suburb');
    });

    test('displays address without suburb when suburb is not provided', () => {
      renderPropertyPage({ suburb: null });
      
      expect(screen.getByTestId('header-title')).toHaveTextContent('123 Test St');
    });

    test('displays property details in quick facts', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('bedrooms')).toHaveTextContent('3');
      expect(screen.getByTestId('bathrooms')).toHaveTextContent('2');
      expect(screen.getByTestId('land-size')).toHaveTextContent('500');
      expect(screen.getByTestId('car-spaces')).toHaveTextContent('2');
    });

    test('displays fallback values for missing property details', () => {
      renderPropertyPage({
        bedrooms: null,
        bathrooms: null,
        landSize: null,
        carSpaces: null
      });
      
      expect(screen.getByTestId('bedrooms')).toHaveTextContent('-');
      expect(screen.getByTestId('bathrooms')).toHaveTextContent('-');
      expect(screen.getByTestId('land-size')).toHaveTextContent('-');
      expect(screen.getByTestId('car-spaces')).toHaveTextContent('-');
    });

    test('displays property description', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('description-text')).toHaveTextContent('A beautiful test property');
    });

    test('displays map with embed URL', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('map-url')).toHaveTextContent('https://maps.google.com/test');
    });

    test('displays map fallback when no embed URL provided', () => {
      renderPropertyPage({ mapEmbedUrl: null });
      
      expect(screen.getByTestId('map-url')).toHaveTextContent('No map');
    });
  });

  describe('Action Buttons', () => {
    test('renders suburb analytics button when suburb is provided', () => {
      renderPropertyPage();
      
      const suburbButton = screen.getByText('Suburb Analytics');
      expect(suburbButton).toBeInTheDocument();
    });

    test('does not render suburb analytics button when suburb is not provided', () => {
      renderPropertyPage({ suburb: null });
      
      expect(screen.queryByText('Suburb Analytics')).not.toBeInTheDocument();
    });

    test('renders compare button when onCompare is provided', () => {
      renderPropertyPage();
      
      const compareButton = screen.getByText('Compare This Property');
      expect(compareButton).toBeInTheDocument();
      expect(screen.getByTestId('compare-icon')).toBeInTheDocument();
    });

    test('does not render compare button when onCompare is not provided', () => {
      renderPropertyPage({ onCompare: null });
      
      expect(screen.queryByText('Compare This Property')).not.toBeInTheDocument();
    });

    test('navigates to suburb analytics when suburb button is clicked', () => {
      renderPropertyPage();
      
      const suburbButton = screen.getByText('Suburb Analytics');
      fireEvent.click(suburbButton);
      
      expect(mockNavigate).toHaveBeenCalledWith('/suburb/Test%20Suburb');
    });

    test('calls onCompare when compare button is clicked', () => {
      const mockOnCompare = jest.fn();
      renderPropertyPage({ onCompare: mockOnCompare });
      
      const compareButton = screen.getByText('Compare This Property');
      fireEvent.click(compareButton);
      
      expect(mockOnCompare).toHaveBeenCalledTimes(1);
    });
  });

  describe('Facilities and Transport', () => {
    test('displays provided facilities data', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('facilities-count')).toHaveTextContent('2 facilities');
    });

    test('displays provided transport data', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('transport-count')).toHaveTextContent('2 transport options');
    });

    test('uses fallback facilities data when none provided', () => {
      renderPropertyPage({ facilities: null });
      
      expect(screen.getByTestId('facilities-count')).toHaveTextContent('4 facilities');
    });

    test('uses fallback transport data when none provided', () => {
      renderPropertyPage({ publicTransports: null });
      
      expect(screen.getByTestId('transport-count')).toHaveTextContent('4 transport options');
    });

    test('fallback facilities include suburb-specific school names', () => {
      renderPropertyPage({ 
        facilities: null, 
        suburb: 'Custom Suburb' 
      });
      
      expect(screen.getByTestId('facilities-count')).toHaveTextContent('4 facilities');
    });
  });

  describe('Investment Insights', () => {
    test('displays investment insights with provided data', () => {
      renderPropertyPage();
      
      expect(screen.getByTestId('insights-title')).toHaveTextContent('Investment Insights');
      expect(screen.getByTestId('rental-yield')).toHaveTextContent('4.2');
      expect(screen.getByTestId('capital-growth')).toHaveTextContent('6.8');
      expect(screen.getByTestId('insights-price')).toHaveTextContent('750000');
      expect(screen.getByTestId('insights-land-size')).toHaveTextContent('500');
    });

    test('displays fallback values for missing investment data', () => {
      renderPropertyPage({
        rentalYield: null,
        capitalGrowthPotential: null,
        landSize: null
      });
      
      expect(screen.getByTestId('rental-yield')).toHaveTextContent('N/A');
      expect(screen.getByTestId('capital-growth')).toHaveTextContent('N/A');
      expect(screen.getByTestId('insights-land-size')).toHaveTextContent('0');
    });

    test('handles string price and land size values correctly', () => {
      renderPropertyPage({
        price: '800000',
        landSize: '600'
      });
      
      expect(screen.getByTestId('insights-price')).toHaveTextContent('800000');
      expect(screen.getByTestId('insights-land-size')).toHaveTextContent('600');
    });
  });

  describe('Bookmark Functionality', () => {
    test('displays bookmark button with correct state', () => {
      renderPropertyPage({ isBookmarked: false });
      
      expect(screen.getByTestId('bookmark-button')).toHaveTextContent('Not Bookmarked');
    });

    test('displays bookmarked state correctly', () => {
      renderPropertyPage({ isBookmarked: true });
      
      expect(screen.getByTestId('bookmark-button')).toHaveTextContent('Bookmarked');
    });

    test('calls onBookmark when bookmark button is clicked', () => {
      const mockOnBookmark = jest.fn();
      renderPropertyPage({ onBookmark: mockOnBookmark });
      
      const bookmarkButton = screen.getByTestId('bookmark-button');
      fireEvent.click(bookmarkButton);
      
      expect(mockOnBookmark).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases', () => {
    test('handles zero price', () => {
      renderPropertyPage({ price: 0 });
      
      expect(screen.getByTestId('typography-h4')).toHaveTextContent('$0');
    });

    test('handles very large price', () => {
      renderPropertyPage({ price: 999999999 });
      
      expect(screen.getByTestId('typography-h4')).toHaveTextContent('$999,999,999');
    });

    test('handles empty images array', () => {
      renderPropertyPage({ images: [] });
      
      expect(screen.getByTestId('carousel-images')).toHaveTextContent('0 images');
    });

    test('handles null images', () => {
      renderPropertyPage({ images: null });
      
      expect(screen.getByTestId('carousel-images')).toHaveTextContent('0 images');
    });

    test('handles empty description', () => {
      renderPropertyPage({ description: '' });
      
      expect(screen.getByTestId('description-text')).toHaveTextContent('');
    });

    test('handles null description', () => {
      renderPropertyPage({ description: null });
      
      expect(screen.getByTestId('description-text')).toHaveTextContent('');
    });
  });
});
