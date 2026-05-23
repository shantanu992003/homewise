import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import Footer from './components/Footer';
import Profile from './pages/Profile';
import SearchResultsPage from './pages/SearchResultsPage';
import Navbar from './components/Navbar';
import BookmarkedPropertiesPage from './pages/BookmarkedPropertiesPage';
import ErrorPage from './pages/ErrorPage';
import PropertyDetails from './components/PropertyDetails';
import PropertyCompare from './pages/PropertyCompare';
import HomePage from './pages/HomePage';
import OutOfScope from './pages/OutOfScope';
import ApiService from './services/api';
import { Box } from '@mui/material';
import { BookmarkProvider } from './context/BookmarkContext';
import SuburbAnalytics from './pages/SuburbAnalytics';

/**
 *
 */
function App() {
  const [recommendedProperties, setRecommendedProperties] = useState([]);
  const [, setLoadingRecommendations] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const validateToken = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          // Validate the token by making an authenticated request
          await ApiService.getCurrentUser();
          setIsLoggedIn(true);
          loadRecommendations();
        } catch (error) {
          // Token is invalid, clear it
          localStorage.removeItem('token');
          setIsLoggedIn(false);
          setRecommendedProperties([]);
        }
      } else {
        setIsLoggedIn(false);
      }
    };

    validateToken();
  }, []);

  const handleAuthChange = (loggedIn) => {
    setIsLoggedIn(loggedIn);
    if (loggedIn && localStorage.getItem('token')) {
      loadRecommendations();
    } else {
      setRecommendedProperties([]);
    }
    window.dispatchEvent(new Event('authChange'));
  };

  /**
   * Loads property recommendations from API.
   */
  const loadRecommendations = async () => {
    setLoadingRecommendations(true);
    try {
      const response = await ApiService.getRecommendedProperties();
      setRecommendedProperties(response.data);
    } catch (error) {
      console.warn('Failed to load recommendations:', error);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  /**
   * Called when a search is triggered on HomePage.
   * (Currently just logs filters — implement search logic as needed.)
   * @param filters
   */
  const handleSearch = (filters) => {
  };

  /**
   * Called when a property card is clicked.
   * - Tracks the view in API if user is logged in.
   * @param propertyId
   */
  const handlePropertyClick = async (propertyId) => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await ApiService.trackView(propertyId);
      } catch (error) {
        console.warn('Failed to track view:', error);
      }
    }
  };

  /**
   * Called when user toggles bookmark on a property.
   * - If already saved, remove from saved list.
   * - If not saved, add to saved list.
   * - Updates recommendedProperties state accordingly.
   * @param propertyId
   */
  const handleBookmark = async (propertyId) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const savedResponse = await ApiService.checkIfPropertySaved(propertyId);
      if (savedResponse.data.isSaved) {
        await ApiService.unsaveProperty(propertyId);
      } else {
        await ApiService.saveProperty(propertyId);
      }
      setRecommendedProperties((prev) =>
        prev.map((p) =>
          p.id === propertyId ? { ...p, isBookmarked: !savedResponse.data.isSaved } : p
        )
      );
    } catch (error) {
      console.warn('Failed to update bookmark:', error);
    }
  };

  /**
   * Helper function to map a property object to props for a PropertyCard.
   * @param property
   */
  const propertyCardProps = (property) => ({
    id: property.id,
    images: property.images,
    price: property.price,
    address: property.address,
    suburb: property.suburb,
    postcode: property.postcode,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    carSpaces: property.carSpaces,
    explanations: property.explanations || [],
    isBookmarked: property.isBookmarked || false,
    onBookmark: handleBookmark,
    onClick: handlePropertyClick,
  });

  return (
    <BookmarkProvider>
      <Router>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '100vh',
          }}
        >
          <Navbar isLoggedIn={isLoggedIn} onAuthChange={handleAuthChange} />
          <Box sx={{ flex: 1 }}>
            <div className="container">
              <Routes>
                <Route
                  path="/"
                  element={
                    <HomePage
                      recommendedProperties={recommendedProperties}
                      isLoggedIn={isLoggedIn}
                      handleSearch={handleSearch}
                      handlePropertyClick={handlePropertyClick}
                      handleBookmark={handleBookmark}
                      propertyCardProps={propertyCardProps}
                    />
                  }
                />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route path="/property/:id" element={<PropertyDetails />} />
                <Route path="/compare" element={<PropertyCompare />} />
                <Route path="/compare/:propertyId" element={<PropertyCompare />} />
                <Route path="/login" element={<Login onAuthChange={handleAuthChange} />} />
                <Route path="/register" element={<Register onAuthChange={handleAuthChange} />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/bookmarked" element={<BookmarkedPropertiesPage />} />
                <Route path="/suburb/:suburbName" element={<SuburbAnalytics />} />
                <Route path="/oopsies" element={<OutOfScope />} />
                {/* catch-all for unmatched paths - must be last route dont move!*/}
                <Route path="*" element={<ErrorPage />} />
              </Routes>
            </div>
          </Box>
          <Footer />
        </Box>
      </Router>
    </BookmarkProvider>
  );
}

export default App;
