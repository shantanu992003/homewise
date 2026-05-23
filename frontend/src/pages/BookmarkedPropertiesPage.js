import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button } from '@mui/material';
import { useBookmarks } from '../context/BookmarkContext';
import ApiService from '../services/api';
import { ArrowBack } from '@mui/icons-material';
import styles from './BookmarkedPropertiesPage.module.css';
import PropertyCard from '../components/PropertyCard';

/**
 * Small reusable Back button to keep the main component clean.
 * Navigates to home. Styled to match brand.
 */
function BackButton() {
  const navigate = useNavigate();
  return (
    <Button
      startIcon={<ArrowBack />}
      variant="outlined"
      className={styles.backBtn}
      onClick={() => navigate('/')}
    >
      Back
    </Button>
  );
}

/**
 * BookmarkedPropertiesPage
 * ------------------------
 * Displays the user's saved properties (with optional notes).
 * - Reads the canonical list from BookmarkContext (for instant UI)
 * - Fetches saved properties (with notes) from the API when ready
 * - Lets users navigate to Compare page if they have 2+ bookmarks
 * - Passes note editing callbacks down to PropertyCard
 */
const BookmarkedPropertiesPage = () => {
  const navigate = useNavigate();

  // From context: the current saved properties (fast, cached), and loading flag while context syncs
  const { bookmarkedProperties, loading } = useBookmarks();

  // Local state: the version of saved properties that includes notes from the server
  const [savedPropertiesWithNotes, setSavedPropertiesWithNotes] = useState([]);

  /**
   * Fetch saved properties (with notes) once the BookmarkContext is done loading.
   * We refetch whenever the context list changes so this page stays in sync with saves/unsaves elsewhere.
   */
  useEffect(() => {
    const fetchSavedProperties = async () => {
      try {
        const response = await ApiService.getSavedProperties();
        setSavedPropertiesWithNotes(response.data.savedProperties || []);
      } catch (error) {
        console.error('Failed to fetch saved properties:', error);
      }
    };

    if (!loading) {
      fetchSavedProperties();
    }
  }, [loading, bookmarkedProperties]);

  /** Navigate to the comparison page. */
  const handleCompareClick = () => {
    navigate('/compare', { state: { from: 'bookmarked' } });
  };

  /**
   * When a card is clicked:
   * - If logged in, we try to track a "view" event (non-blocking)
   * - Then navigate to the property detail page
   * @param propertyId
   */
  const handlePropertyClick = async (propertyId) => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await ApiService.trackView(propertyId);
      } catch {
        /* ignore non-blocking errors */
      }
    }
    navigate(`/property/${propertyId}`);
  };

  /**
   * Update notes for a specific saved property (optimistic UI).
   * @param propertyId
   * @param notes
   */
  const handleNotesUpdate = async (propertyId, notes) => {
    try {
      await ApiService.updateSavedPropertyNotes(propertyId, notes);
      setSavedPropertiesWithNotes((prev) =>
        prev.map((item) => (item.property.id === propertyId ? { ...item, notes } : item))
      );
    } catch (error) {
      console.error('Failed to update notes:', error);
    }
  };

  // Loading skeleton/state while the BookmarkContext is synchronizing
  if (loading) {
    return (
      <div className={styles.bookmarkedPage}>
        <Box className={styles.topBar}>
          <BackButton />
        </Box>
        <Box className={styles.centered}>
          <Typography className={styles.loadingText}>Loading...</Typography>
        </Box>
      </div>
    );
  }

  return (
    <div className={styles.bookmarkedPage}>
      <Box className={styles.topBar}>
        <BackButton />
        {savedPropertiesWithNotes.length >= 2 && (
          <Button variant="contained" onClick={handleCompareClick} className={styles.compareBtn}>
            Compare Bookmarked Properties
          </Button>
        )}
      </Box>

      <h4 className={styles.pageTitle}>My Bookmarked Properties</h4>

      {savedPropertiesWithNotes.length === 0 ? (
        <Box className={styles.centered}>
          <Typography variant="h6" className={styles.emptyTitle}>
            No bookmarked properties yet
          </Typography>
          <Typography className={styles.emptyText}>
            Start browsing properties and bookmark your favorites!
          </Typography>
        </Box>
      ) : (
        <Box className={styles.cardsGrid}>
          {savedPropertiesWithNotes.map((savedProperty) => (
            <PropertyCard
              key={savedProperty.property.id}
              id={savedProperty.property.id}
              images={savedProperty.property.images}
              price={savedProperty.property.price}
              address={savedProperty.property.address}
              suburb={savedProperty.property.suburb}
              postcode={savedProperty.property.postcode}
              bedrooms={savedProperty.property.bedrooms}
              bathrooms={savedProperty.property.bathrooms}
              carSpaces={savedProperty.property.carSpaces}
              landSize={savedProperty.property.landSize}
              explanation={savedProperty.property.propertyType}
              onClick={() => handlePropertyClick(savedProperty.property.id)}
              showNotesButton={true}
              notes={savedProperty.notes || ''}
              onNotesUpdate={handleNotesUpdate}
            />
          ))}
        </Box>
      )}
    </div>
  );
};

export default BookmarkedPropertiesPage;
