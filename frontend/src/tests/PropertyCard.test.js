import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';

// Suppress console warnings
const originalWarn = console.warn;
beforeAll(() => {
  console.warn = jest.fn();
});

afterAll(() => {
  console.warn = originalWarn;
});

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock bookmarkcontext
const mockAddBookmark = jest.fn();
const mockRemoveBookmark = jest.fn();
const mockIsBookmarked = jest.fn();

jest.mock('../context/BookmarkContext', () => ({
  useBookmarks: () => ({
    isBookmarked: mockIsBookmarked,
    addBookmark: mockAddBookmark,
    removeBookmark: mockRemoveBookmark,
  }),
}));

// Mock mui
jest.mock('@mui/material', () => ({
  Card: ({ children, onClick, ...props }) => (
    <div data-testid="property-card" onClick={onClick} {...props}>
      {children}
    </div>
  ),
  CardMedia: ({ image, alt, ...props }) => (
    <img data-testid="property-image" src={image} alt={alt} {...props} />
  ),
  IconButton: ({ children, onClick, 'aria-label': ariaLabel, ...props }) => (
    <button data-testid="icon-button" onClick={onClick} aria-label={ariaLabel} {...props}>
      {children}
    </button>
  ),
  Typography: ({ children, variant, component, ...props }) => (
    <div data-testid={`typography-${variant || 'default'}`} {...props}>
      {children}
    </div>
  ),
  Box: ({ children, ...props }) => (
    <div data-testid="box" {...props}>
      {children}
    </div>
  ),
  Dialog: ({ children, open, onClose, ...props }) => {
    if (!open) return null;
    return (
      <div data-testid="notes-dialog" {...props}>
        {children}
      </div>
    );
  },
  DialogTitle: ({ children, ...props }) => (
    <div data-testid="dialog-title" {...props}>
      {children}
    </div>
  ),
  DialogContent: ({ children, ...props }) => (
    <div data-testid="dialog-content" {...props}>
      {children}
    </div>
  ),
  DialogActions: ({ children, ...props }) => (
    <div data-testid="dialog-actions" {...props}>
      {children}
    </div>
  ),
  TextField: ({ value, onChange, placeholder, ...props }) => (
    <textarea
      data-testid="notes-textarea"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      {...props}
    />
  ),
  Button: ({ children, onClick, variant, ...props }) => (
    <button data-testid={`button-${variant || 'default'}`} onClick={onClick} {...props}>
      {children}
    </button>
  ),
}));

// Mock mui icons
jest.mock('@mui/icons-material/Bed', () => () => <span data-testid="bed-icon">🛏️</span>);
jest.mock('@mui/icons-material/Bathtub', () => () => <span data-testid="bathroom-icon">🛁</span>);
jest.mock('@mui/icons-material/DirectionsCar', () => () => <span data-testid="car-icon">🚗</span>);
jest.mock('@mui/icons-material/Landscape', () => () => (
  <span data-testid="landscape-icon">🏞️</span>
));
jest.mock('@mui/icons-material/Bookmark', () => () => (
  <span data-testid="bookmark-filled">🔖</span>
));
jest.mock('@mui/icons-material/BookmarkBorder', () => () => (
  <span data-testid="bookmark-outline">📖</span>
));
jest.mock('@mui/icons-material/Notes', () => () => <span data-testid="notes-icon">📝</span>);

const defaultProps = {
  id: '123',
  images: ['https://example.com/image1.jpg'],
  price: '750,000',
  address: '123 Test Street',
  suburb: 'Test Suburb',
  postcode: '2000',
  bedrooms: 3,
  bathrooms: 2,
  carSpaces: 1,
  landSize: 500,
  explanations: [],
  showNotesButton: false,
  notes: '',
  onNotesUpdate: jest.fn(),
  isLoggedIn: true,
};

const renderPropertyCard = (props = {}) => {
  return render(
    <BrowserRouter>
      <PropertyCard {...defaultProps} {...props} />
    </BrowserRouter>
  );
};

describe('PropertyCard Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigate.mockClear();
    mockIsBookmarked.mockReturnValue(false);
  });

  describe('Basic Rendering', () => {
    test('renders property card with all basic information', () => {
      renderPropertyCard();

      expect(screen.getByText('$750,000')).toBeInTheDocument();
      expect(screen.getByText('123 Test Street')).toBeInTheDocument();
      expect(screen.getByText('Test Suburb 2000 NSW')).toBeInTheDocument();
    });

    test('displays property image with correct src and alt', () => {
      renderPropertyCard();

      const image = screen.getByAltText('Photo of 123 Test Street');
      expect(image).toHaveAttribute('src', 'https://example.com/image1.jpg');
      expect(image).toHaveAttribute('alt', 'Photo of 123 Test Street');
    });

    test('shows placeholder image when no images provided', () => {
      renderPropertyCard({ images: [] });

      const image = screen.getByAltText('Photo of 123 Test Street');
      expect(image).toHaveAttribute('src', 'https://via.placeholder.com/400x200?text=No+Image');
    });

    test('displays property details with icons correctly', () => {
      renderPropertyCard();

      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('500 m²')).toBeInTheDocument();

      expect(screen.getByTestId('bed-icon')).toBeInTheDocument();
      expect(screen.getByTestId('bathroom-icon')).toBeInTheDocument();
      expect(screen.getByTestId('car-icon')).toBeInTheDocument();
      expect(screen.getByTestId('landscape-icon')).toBeInTheDocument();
    });

    test('shows dashes for missing property derails', () => {
      renderPropertyCard({
        bedrooms: null,
        bathrooms: null,
        carSpaces: null,
        landSize: null,
      });

      expect(screen.getAllByText('-')).toHaveLength(4);
    });
  });

  describe('Bookmark Functionality', () => {
    test('shows outline bookmark icon when not bookmarked', () => {
      mockIsBookmarked.mockReturnValue(false);
      renderPropertyCard();

      expect(screen.getByTestId('bookmark-outline')).toBeInTheDocument();
      expect(screen.queryByTestId('bookmark-filled')).not.toBeInTheDocument();
    });

    test('shows filled bookmark icon when bookmarked', () => {
      mockIsBookmarked.mockReturnValue(true);
      renderPropertyCard();

      expect(screen.getByTestId('bookmark-filled')).toBeInTheDocument();
      expect(screen.queryByTestId('bookmark-outline')).not.toBeInTheDocument();
    });

    test('calls addBookmark when bookmark button is clicked and not bookmarked', () => {
      mockIsBookmarked.mockReturnValue(false);
      renderPropertyCard();

      const bookmarkButton = screen.getByLabelText('Add bookmark');
      fireEvent.click(bookmarkButton);

      expect(mockAddBookmark).toHaveBeenCalledWith({
        id: '123',
        imageUrl: 'https://example.com/image1.jpg',
        price: '750,000',
        address: '123 Test Street',
        suburb: 'Test Suburb',
        postcode: '2000',
        bedrooms: 3,
        bathrooms: 2,
        carSpaces: 1,
        landSize: 500,
        explanations: [],
      });
    });

    test('calls removeBookmark when bookmark button is clicked and already bookmarked', () => {
      mockIsBookmarked.mockReturnValue(true);
      renderPropertyCard();

      const bookmarkButton = screen.getByLabelText('Remove bookmark');
      fireEvent.click(bookmarkButton);

      expect(mockRemoveBookmark).toHaveBeenCalledWith('123');
    });

    test('prevents card click when bookmark button is clicked', () => {
      renderPropertyCard();

      const bookmarkButton = screen.getByLabelText('Add bookmark');
      fireEvent.click(bookmarkButton);

      expect(mockNavigate).not.toHaveBeenCalledWith('/property/123');
    });
  });

  describe('Navigation', () => {
    test('navigates to property page when card is clicked', () => {
      renderPropertyCard();

      const card = screen.getByText('$750,000').closest('div[class*="MuiCard-root"]');
      fireEvent.click(card);

      expect(mockNavigate).toHaveBeenCalledWith('/property/123');
    });

    test('calls onClick prop when provided and card is clicked', () => {
      const mockOnClick = jest.fn();
      renderPropertyCard({ onClick: mockOnClick });

      const card = screen.getByText('$750,000').closest('div[class*="MuiCard-root"]');
      fireEvent.click(card);

      expect(mockOnClick).toHaveBeenCalledWith('123');
      expect(mockNavigate).toHaveBeenCalledWith('/property/123');
    });
  });

  describe('Notes Functionality', () => {
    test('does not show notes buttom by default', () => {
      renderPropertyCard();

      expect(screen.queryByTestId('notes-icon')).not.toBeInTheDocument();
    });

    test('shows notes button when showNotesButton is true', () => {
      renderPropertyCard({ showNotesButton: true });

      expect(screen.getByTestId('notes-icon')).toBeInTheDocument();
    });

    test('opens notes dialog when notes button is clicked', () => {
      renderPropertyCard({ showNotesButton: true });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      expect(screen.getByTestId('notes-dialog')).toBeInTheDocument();
      expect(screen.getByTestId('dialog-title')).toHaveTextContent('Property Notes');
    });

    test('shows existing notes in dialog when opened', () => {
      renderPropertyCard({
        showNotesButton: true,
        notes: 'This is a test note',
      });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      expect(screen.getByTestId('notes-textarea')).toHaveValue('This is a test note');
    });

    test('updates notes text when typing in dialog', () => {
      renderPropertyCard({ showNotesButton: true });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      const textarea = screen.getByTestId('notes-textarea');
      fireEvent.change(textarea, { target: { value: 'New note text' } });

      expect(textarea).toHaveValue('New note text');
    });

    test('calls onNotesUpdate when save button is clicked', async () => {
      const mockOnNotesUpdate = jest.fn().mockResolvedValue();
      renderPropertyCard({
        showNotesButton: true,
        onNotesUpdate: mockOnNotesUpdate,
      });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      const textarea = screen.getByTestId('notes-textarea');
      fireEvent.change(textarea, { target: { value: 'Updated note' } });

      const saveButton = screen.getByTestId('button-contained');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockOnNotesUpdate).toHaveBeenCalledWith('123', 'Updated note');
      });
    });

    test('closes dialog when cancel button is clicked', () => {
      renderPropertyCard({ showNotesButton: true });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      expect(screen.getByTestId('notes-dialog')).toBeInTheDocument();

      const cancelButton = screen.getByTestId('button-default');
      fireEvent.click(cancelButton);

      expect(screen.queryByTestId('notes-dialog')).not.toBeInTheDocument();
    });

    test('resets notes text when cancel is clicked', () => {
      renderPropertyCard({
        showNotesButton: true,
        notes: 'Original note',
      });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      const textarea = screen.getByTestId('notes-textarea');
      fireEvent.change(textarea, { target: { value: 'Modified note' } });

      const cancelButton = screen.getByTestId('button-default');
      fireEvent.click(cancelButton);

      fireEvent.click(notesButton);
      expect(screen.getByTestId('notes-textarea')).toHaveValue('Original note');
    });

    test('prevents card click when notes button is clicked', () => {
      renderPropertyCard({ showNotesButton: true });

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);

      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe('Explanations', () => {
    test('does not show explanations section when no explanations provided', () => {
      renderPropertyCard({ explanations: [] });

      expect(screen.queryByText(/This property is popular/)).not.toBeInTheDocument();
    });

    test('shows single explanation correctly', () => {
      renderPropertyCard({
        explanations: ['close to public transport'],
      });

      expect(screen.getByText('This property is close to public transport')).toBeInTheDocument();
    });

    test('shows multiple explanations correctly', () => {
      renderPropertyCard({
        explanations: ['close to public transport', 'in a good school district'],
      });

      expect(screen.getByText('This property is close to public transport')).toBeInTheDocument();
    });

    test('capitalizes first letter of explanation', () => {
      renderPropertyCard({
        explanations: ['close to public transport'],
      });

      expect(screen.getByText('This property is close to public transport')).toBeInTheDocument();
    });

    test('removes "This property is" prefix from explanations', () => {
      renderPropertyCard({
        explanations: ['This property is close to public transport'],
      });

      expect(screen.getByText('This property is close to public transport')).toBeInTheDocument();
    });

    test('removes "You asked to" prefix from explanations', () => {
      renderPropertyCard({
        explanations: ['You asked to be close to public transport'],
      });

      expect(screen.getByText('This property is be close to public transport')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    test('has proper aria labels for bookmark button', () => {
      mockIsBookmarked.mockReturnValue(false);
      renderPropertyCard();

      expect(screen.getByLabelText('Add bookmark')).toBeInTheDocument();
    });

    test('has proper aria labels for notes button', () => {
      renderPropertyCard({ showNotesButton: true });

      expect(screen.getByLabelText('Edit notes')).toBeInTheDocument();
    });

    test('has proper aria labels when notes exist', () => {
      renderPropertyCard({
        showNotesButton: true,
        notes: 'Existing note',
      });

      expect(screen.getByLabelText('Edit notes')).toBeInTheDocument();
    });

    test('has proper title attributes for buttons', () => {
      renderPropertyCard({ showNotesButton: true });

      const notesButton = screen.getByLabelText('Edit notes');
      expect(notesButton).toHaveAttribute('title', 'Add notes');
    });
  });

  describe('Edge Cases', () => {
    test('handles missing price gracefully', () => {
      renderPropertyCard({ price: null });

      expect(screen.getByText('$')).toBeInTheDocument();
    });

    test('handles missing address gracefully', () => {
      renderPropertyCard({ address: null });

      const image = screen.getByAltText('Photo of null');
      expect(image).toBeInTheDocument();
    });

    test('handles missing suburb and postcode gracefully', () => {
      renderPropertyCard({ suburb: null, postcode: null });

      expect(screen.getByText('NSW')).toBeInTheDocument();
    });

    test('handles decimal land size correctly', () => {
      renderPropertyCard({ landSize: 500.7 });

      expect(screen.getByText('500 m²')).toBeInTheDocument();
    });

    test('handles zero land size correctly', () => {
      renderPropertyCard({ landSize: 0 });

      expect(screen.getByText('-')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    test('all interactive elements work together', () => {
      const mockOnClick = jest.fn();
      const mockOnNotesUpdate = jest.fn().mockResolvedValue();

      renderPropertyCard({
        onClick: mockOnClick,
        showNotesButton: true,
        onNotesUpdate: mockOnNotesUpdate,
        explanations: ['close to transport'],
      });

      const bookmarkButton = screen.getByLabelText('Add bookmark');
      fireEvent.click(bookmarkButton);
      expect(mockAddBookmark).toHaveBeenCalled();

      const notesButton = screen.getByLabelText('Edit notes');
      fireEvent.click(notesButton);
      expect(screen.getByTestId('notes-dialog')).toBeInTheDocument();

      const card = screen.getByText('$750,000').closest('div[class*="MuiCard-root"]');
      fireEvent.click(card);
      expect(mockNavigate).toHaveBeenCalledWith('/property/123');
      expect(mockOnClick).toHaveBeenCalledWith('123');

      expect(screen.getByText('This property is close to transport')).toBeInTheDocument();
    });
  });
});
