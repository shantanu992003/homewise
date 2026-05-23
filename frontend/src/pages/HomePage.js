import React, { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import SearchBarWithFilters from '../components/SearchBarWithFilters';
import PropertyCard from '../components/PropertyCard';
import './HomePage.css';
import ApiService from '../services/api';

/**
 * HomePage component
 * Displays a search bar and either personalised property recommendations (for logged-in users)
 * or "Top Picks" (for guests). Supports dynamic updates when user interactions occur.
 * @param root0
 * @param root0.recommendedProperties
 * @param root0.isLoggedIn
 * @param root0.handleSearch
 * @param root0.handlePropertyClick
 * @param root0.propertyCardProps
 */
const HomePage = ({
  recommendedProperties,
  isLoggedIn,
  handleSearch,
  handlePropertyClick,
  propertyCardProps,
}) => {
  // State for recommendations (logged-in) and top picks (guest)
  const [, setRecs] = useState(recommendedProperties || []);
  const [topPicks, setTopPicks] = useState([]);
  const [loadingTopPicks, setLoadingTopPicks] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  /**
   * Effect 1: Listen for `interactionTracked` events
   * Whenever this event fires, refetch updated recommendations from API.
   */
  useEffect(() => {
    const fetchRecs = async () => {
      try {
        const res = await ApiService.getRecommendedProperties();
        setRecs(res.data);
      } catch (err) {
        console.error('Failed to fetch recommendations:', err);
      }
    };
    const handleEvent = () => fetchRecs();

    // Subscribe to interaction events
    window.addEventListener('interactionTracked', handleEvent);

    // Cleanup on unmount
    return () => window.removeEventListener('interactionTracked', handleEvent);
  }, []);

  /**
   * Effect 2: Fetch content based on login state
   * - Logged-in: fetch personalised recommendations
   * - Guest: fetch top picks with a min price filter
   */
  useEffect(() => {
    // Refresh recommendations when component mounts or when returning to homepage
    if (isLoggedIn) {
      const fetchUpdatedRecs = async () => {
        setLoadingRecommendations(true);
        try {
          const res = await ApiService.getRecommendedProperties();
          setRecs(res.data);
        } catch (err) {
          console.error('Failed to refresh recommendations:', err);
        } finally {
          setLoadingRecommendations(false);
        }
      };
      fetchUpdatedRecs();
    } else {
      // Fetch top picks for logged out users
      const fetchTopPicks = async () => {
        setLoadingTopPicks(true);
        try {
          const res = await ApiService.getProperties({ minPrice: 2000000, limit: 6 });
          setTopPicks(res.data.properties || []);
        } catch (err) {
          console.error('Failed to fetch top picks:', err);
        } finally {
          setLoadingTopPicks(false);
        }
      };
      fetchTopPicks();
    }
  }, [isLoggedIn]);

  // Check if there are non-fallback recommendations
  const hasTrueRecommendations = recommendedProperties.some((p) => p.isFallback === false);

  /**
   * PropertyGrid: reusable component for displaying up to 6 PropertyCards
   * @param root0
   * @param root0.properties
   */
  const PropertyGrid = ({ properties }) => (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 2,
        maxWidth: 1200,
        margin: '0 auto',
      }}
    >
      {properties.slice(0, 6).map((property) => (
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
          explanations={property.explanations || []}
          onClick={handlePropertyClick}
          isLoggedIn={isLoggedIn}
        />
      ))}
    </Box>
  );

  return (
    <Box sx={{ mt: 4 }}>
      <Typography
        variant="h3"
        sx={{
          fontFamily: 'Inter, sans-serif',
          fontWeight: 400,
          color: 'var(--font-color-primary)',
          fontSize: '2rem',
          textAlign: 'center',
          marginTop: 12,
        }}
      >
        Find a place you'll love living in.
      </Typography>
      <Typography
        variant="subtitle1"
        sx={{
          textAlign: 'center',
          color: 'text.secondary',
          marginBottom: 0,
          marginTop: 0,
        }}
      >
        Smart property recommendations tailored just for you.
      </Typography>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          width: '100%',
          mt: 6,
          mb: 6,
        }}
      >
        <Box
          sx={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 2,
            px: 3,
            py: 3,
            width: '100%',
          }}
        >
          <SearchBarWithFilters onSearch={handleSearch} />
        </Box>
      </Box>

      {/* Logged in user content */}
      {isLoggedIn ? (
        <div>
          {loadingRecommendations ? (
            <div className="recommendations-section">
              <Typography className="recommendations-message">
                Loading personalised recommendations...
              </Typography>
            </div>
          ) : hasTrueRecommendations ? (
            <div className="recommendations-section">
              <Typography variant="h4" className="recommendations-title">
                Your Recommendations
              </Typography>
              <Typography className="recommendations-message">
                Keep browsing properties to get more personalised recommendations!
              </Typography>
              <PropertyGrid properties={recommendedProperties} />
            </div>
          ) : (
            <div className="recommendations-section">
              <Typography variant="h4" className="recommendations-title">
                Your Recommendations
              </Typography>
              <Typography className="recommendations-message">
                Start browsing properties to get more personalised recommendations!
              </Typography>
              <PropertyGrid properties={recommendedProperties} />
            </div>
          )}
        </div>
      ) : (
        <div className="recommendations-section">
          <Typography variant="h4" className="recommendations-title">
            Top Picks
          </Typography>
          <Typography sx={{ textAlign: 'center', color: 'text.secondary', mt: 0, mb: 4 }}>
            Login to get personalised recommendations.
          </Typography>
          {loadingTopPicks ? (
            <Typography sx={{ textAlign: 'center', color: 'text.secondary', mt: 2 }}>
              Loading top picks...
            </Typography>
          ) : (
            <PropertyGrid properties={topPicks} />
          )}
        </div>
      )}
    </Box>
  );
};
export default HomePage;
