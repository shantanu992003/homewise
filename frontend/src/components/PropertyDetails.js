import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Alert, Button, Typography, CircularProgress } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import PropertyPage from '../pages/PropertyPage';
import ApiService from '../services/api';
import { useBookmarks } from '../context/BookmarkContext';
import styles from './PropertyDetails.module.css';

/**
 * PropertyDetails Component
 * -------------------------
 * Displays the details of a single property, including:
 * - Loading state
 * - Error handling
 * - Bookmark and Compare functionality
 * - Data fetching from API
 *
 * Props: None (ID is taken from the URL via useParams)
 */
const PropertyDetails = () => {
  const { id } = useParams(); // Property ID from route
  const navigate = useNavigate();

  // Component state
  const [property, setProperty] = useState(null); // Stores property data
  const [loading, setLoading] = useState(true); // Loading state
  const [error, setError] = useState(''); // Error message (if any)

  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const isAuthed = !!localStorage.getItem('token'); // Check if user is logged in

  /**
   * Fetches property details from the API and optionally tracks the view.
   */
  useEffect(() => {
    const loadProperty = async () => {
      try {
        // Fetch property data
        const propertyResponse = await ApiService.getProperty(id);
        setProperty(propertyResponse.data.property);

        // Track the view if the user is logged in
        if (isAuthed) {
          await ApiService.trackView(id);
          window.dispatchEvent(new Event('interactionTracked'));
        }
      } catch (err) {
        setError(err.message || 'Failed to load property');
      } finally {
        setLoading(false);
      }
    };

    if (id) loadProperty();
  }, [id, isAuthed]);

  /**
   * Handles bookmarking/unbookmarking the property.
   * - Redirects to login if user not logged in
   */
  const bookmarked = isBookmarked(id);
  const handleBookmark = async () => {
    if (!isAuthed) {
      // navigate to login and return to this property after login
      navigate('/login', { state: { from: `/property/${id}` } });
      return;
    }
    try {
      if (bookmarked) {
        try {
          await ApiService.trackUnsave(id);
        } catch (e) {
          console.error(e);
        }
        removeBookmark(id);
      } else {
        try {
          await ApiService.trackSave(id);
          window.dispatchEvent(new Event('interactionTracked'));
        } catch (e) {
          console.error(e);
        }
        addBookmark(property);
      }
    } catch (err) {
      console.error('Failed to log SAVE:', err);
    }
  };

  /**
   * Navigates to the compare page for this property.
   */
  const handleCompare = () => {
    if (!isAuthed) {
      navigate('/login');
      return;
    }
    navigate(`/compare/${id}`);
  };

  /**
   * ==============================
   * CONDITIONAL RENDERING STATES
   * ==============================
   */

  // Loading state
  if (loading) {
    return (
      <Box className={styles.centered}>
        <CircularProgress className={styles.progress} />
        <Typography>Hang in there while we hunt for that property...</Typography>
      </Box>
    );
  }

  // Error state
  if (error) {
    return (
      <Box className={styles.centered}>
        <Alert severity="error" className={styles.alert}>
          {error}
        </Alert>
        <Button variant="outlined" onClick={() => navigate('/')} className={styles.outlinedBtn}>
          Back To Home
        </Button>
      </Box>
    );
  }

  // Property not found
  if (!property) {
    return (
      <Box className={styles.centered}>
        <Alert severity="warning" className={styles.alert}>
          Property not found!
        </Alert>
        <Button variant="outlined" onClick={() => navigate('/')} className={styles.outlinedBtn}>
          Back To Home
        </Button>
      </Box>
    );
  }

  /**
   * Prepare props for the PropertyPage component
   * Includes formatted data, default images, and mock nearby facilities
   */
  const propertyPageProps = {
    title: `${property.propertyType} in ${property.suburb}`,
    address: `${property.address}`,
    price: Number(property.price) ?? null,
    suburb: `${property.suburb}`,
    images:
      property.images?.length > 0
        ? property.images
        : [
            'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&h=600&fit=crop',
            'https://images.unsplash.com/photo-1605146769289-440113cc3d00?w=800&h=600&fit=crop',
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&h=600&fit=crop',
          ],
    description:
      property.description ||
      `Beautiful ${property.propertyType} located in ${property.suburb}. This property offers ${property.bedrooms} bedrooms and ${property.bathrooms} bathrooms with modern amenities and great access to local facilities.`,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    landSize: Number(property.landSize) ?? null,
    carSpaces: property.carSpaces,
    isBookmarked: bookmarked,
    onBookmark: handleBookmark,
    onCompare: handleCompare,
    // mock data for demo
    facilities: [
      { name: 'Westfield Shopping Centre', distance: '1.2 km' },
      { name: `${property.suburb} Primary School`, distance: '500 m' },
      { name: `${property.suburb} High School`, distance: '900 m' },
      { name: 'Community Hospital', distance: '1.2 km' },
    ],
    publicTransports: [
      { name: 'Bus Stop', distance: '200 m' },
      { name: 'Train Station', distance: '3.2 km' },
      { name: 'Metro Station', distance: '4.1 km' },
      { name: 'Light Rail', distance: '1.1 km' },
    ],
    rentalYield: property.rentalYield ?? null,
    capitalGrowthPotential: property.capitalGrowthPotential ?? null,
    latitude: property.latitude,
    longitude: property.longitude,
    mapEmbedUrl:
      property.mapEmbedUrl ||
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6621.848666172192!2d151.2286925756395!3d-33.91734697320808!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6b12b18b0302c1a7%3A0x1d017d69037a07a0!2sUNSW%20Sydney!5e0!3m2!1sen!2sau!4v1751015739556!5m2!1sen!2sau',
  };

  /**
   * ==============================
   * MAIN RENDER
   * ==============================
   */
  return (
    <Box className={styles.root}>
      <Box className={styles.content}>
        <Box className={styles.header}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate(-1)}
            variant="outlined"
            className={styles.backBtn}
          >
            Back
          </Button>
        </Box>
        <PropertyPage {...propertyPageProps} />
      </Box>
    </Box>
  );
};

export default PropertyDetails;
