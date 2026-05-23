import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import OutOfScope from '../pages/OutOfScope';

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
jest.mock('../pages/ErrorPage.module.css', () => ({
  pageContainer: 'pageContainer',
  error: 'error',
  message: 'message',
  home: 'home',
  image: 'image',
  sadCatImage: 'sadCatImage',
}));

// Mock image
jest.mock('../assets/sad-cat.jpg', () => 'mocked-sad-cat.jpg');

const renderOutOfScope = () => {
  return render(
    <BrowserRouter>
      <OutOfScope />
    </BrowserRouter>
  );
};

describe('OutOfScope Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Component Rendering', () => {
    test('renders out of scope page container', () => {
      renderOutOfScope();
      const container = document.querySelector('.pageContainer');
      expect(container).toBeInTheDocument();
    });

    test('renders 403 error heading', () => {
      renderOutOfScope();
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
      expect(heading).toHaveTextContent('403: feature not found');
      expect(heading).toHaveClass('error');
    });

    test('renders feature not found message', () => {
      renderOutOfScope();
      const message = screen.getByText(
        'The feature you are looking for does not exist, yet...'
      );
      expect(message).toBeInTheDocument();
      expect(message).toHaveClass('message');
    });

    test('renders home navigation button', () => {
      renderOutOfScope();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('home');
      expect(button).toHaveClass('MuiButton-contained');
    });

    test('renders sad cat:(', () => {
      renderOutOfScope();
      const image = screen.getByAltText('Sad Cat');
      expect(image).toBeInTheDocument();
      expect(image).toHaveClass('sadCatImage');
      expect(image).toHaveAttribute('src', 'mocked-sad-cat.jpg');
    });
  });

  describe('Button Functionality', () => {
    test('navigates to home page when button is clicked', () => {
      renderOutOfScope();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });

      fireEvent.click(button);

      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('button is interactive and properly styled', () => {
      renderOutOfScope();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });

      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute('type', 'button');
    });
  });

  describe('Accessibility', () => {
    test('has proper heading hierarchy with h1', () => {
      renderOutOfScope();
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toBeInTheDocument();
    });

    test('button has name', () => {
      renderOutOfScope();
      const button = screen.getByRole('button', { name: 'Shall we head home?' });
      expect(button).toHaveAccessibleName('Shall we head home?');
    });

    test('image has alt text', () => {
      renderOutOfScope();
      const image = screen.getByAltText('Sad Cat');
      expect(image).toBeInTheDocument();
    });

    test('error message is clear and readable', () => {
      renderOutOfScope();
      const message = screen.getByText(
        'The feature you are looking for does not exist, yet...'
      );
      expect(message).toBeInTheDocument();
    });
  });

  describe('Layout and Styling', () => {
    test('image container is properly styled', () => {
      renderOutOfScope();
      const imageContainer = document.querySelector('.image');
      expect(imageContainer).toBeInTheDocument();
    });

    test('page uses mui components consistently', () => {
      renderOutOfScope();
      const button = screen.getByRole('button');
      const heading = screen.getByRole('heading');
      
      expect(button).toHaveClass('MuiButton-root');
      expect(heading).toHaveClass('MuiTypography-root');
    });
  });
});
