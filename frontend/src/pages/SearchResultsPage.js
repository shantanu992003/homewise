import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import { Box, Typography, Alert, Button } from '@mui/material';
import PropertyCard from '../components/PropertyCard';
import styles from './SearchResultsPage.module.css';

/**
 * SearchResultsPage
 * -----------------
 * Displays the list of properties returned from a search query.
 * - Fetches properties using `searchParams` passed via React Router location state.
 * - Shows loading state, error messages, and "no results" message as needed.
 * - Allows navigation back to the search page and to individual property detail pages.
 */
const SearchResultsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const searchParams = location.state?.searchParams || {};
  const [properties, setProperties] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  /** Fetches properties from API when searchParams changes. */
  useEffect(() => {
    const fetchProperties = async () => {
      setLoading(true);
      try {
        const response = await ApiService.searchProperties(searchParams);
        setProperties(response.data.properties);
      } catch (err) {
        setError(err.message || 'Search failed');
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [searchParams]);

  /**
   * Navigate to property details
   * @param propertyId
   */
  const handlePropertyClick = (propertyId) => {
    navigate(`/property/${propertyId}`);
  };

  return (
    <Box className={styles.page}>
      {/* Top bar with Back button */}
      <Box className={styles.topBar}>
        <Button variant="contained" onClick={() => navigate('/')} className={styles.backBtn}>
          Back To Search
        </Button>
      </Box>

      {/* Page title */}
      <Typography variant="h4" align="center" gutterBottom className={styles.title}>
        Search Results
      </Typography>

      {/* Loading state */}
      {loading && (
        <Typography align="center" className={styles.loadingText}>
          Loading properties...
        </Typography>
      )}

      {/* Error alert */}
      {error && (
        <Box className={styles.errorRow}>
          <Alert severity="error" className={styles.errorAlert}>
            {error}
          </Alert>
        </Box>
      )}

      {/* No results message */}
      {properties.length === 0 && !loading && !error && (
        <Typography align="center" className={styles.emptyText}>
          No properties found. Try adjusting your search criteria.
        </Typography>
      )}

      {/* Results grid */}
      <Box className={styles.resultsGrid}>
        {properties.map((property) => (
          <PropertyCard
            key={property.id}
            id={property.id}
            images={property.images}
            price={property.price}
            address={property.address}
            suburb={property.suburb}
            postcode={property.postcode}
            bedrooms={property.bedrooms}
            bathrooms={property.bathrooms}
            carSpaces={property.carSpaces}
            landSize={property.landSize}
            onClick={() => handlePropertyClick(property.id)}
            explanation={property.explanation}
            isLoggedIn={!!localStorage.getItem('token')}
          />
        ))}
      </Box>
    </Box>
  );
};

export default SearchResultsPage;
