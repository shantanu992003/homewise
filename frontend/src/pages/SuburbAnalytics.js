import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import {
  Button,
  Box,
  Typography,
  Divider,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
} from '@mui/material';
import ChartCard from '../components/Chart';

/**
 * SuburbAnalytics
 * ----------------
 * Displays detailed analytics and information about a specific suburb.
 * - Fetches suburb data from API based on `suburbName` from the URL.
 * - Shows demographics, property prices, transport, infrastructure, and other metrics.
 * - Displays a mock table of school rankings and proximities.
 * - Renders two charts for 5-year median price trends (houses and units).
 */
export default function SuburbAnalytics() {
  // Read the suburb name from the route parameters
  const { suburbName } = useParams();

  // Hook for navigation (used for back button)
  const navigate = useNavigate();

  // Local state for suburb data, loading indicator, and error message
  const [suburb, setSuburb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // State for nearby facilities and schools
  const [nearbyData, setNearbyData] = useState(null);
  const [facilitiesLoading, setFacilitiesLoading] = useState(false);
  const [facilitiesError, setFacilitiesError] = useState('');

  /**
   * Fetch suburb details from API when `suburbName` changes.
   */
  useEffect(() => {
    /**
     *
     */
    async function fetchSuburb() {
      setLoading(true);
      setError('');
      try {
        const response = await ApiService.getSuburbByName(suburbName);
        setSuburb(response.data.suburb);
        
        // Fetch nearby facilities after getting suburb data
        setFacilitiesLoading(true);
        setFacilitiesError('');
        try {
          const facilitiesResponse = await ApiService.getSuburbNearbyFacilities(suburbName);
          setNearbyData(facilitiesResponse.data);
        } catch (facilitiesErr) {
          console.error('Failed to fetch nearby facilities:', facilitiesErr);
          setFacilitiesError('Failed to load nearby facilities');
        } finally {
          setFacilitiesLoading(false);
        }
      } catch (err) {
        setError(err.message || 'Failed to load suburb data');
      } finally {
        setLoading(false);
      }
    }
    if (suburbName) fetchSuburb();
  }, [suburbName]);

  // Show loading state
  if (loading) {
    return (
      <div className="container" style={{ padding: '2rem' }}>
        Loading suburb analytics...
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="container" style={{ padding: '2rem', color: 'red' }}>
        {error}
      </div>
    );
  }

  // Show "no data" state
  if (!suburb) {
    return (
      <div className="container" style={{ padding: '2rem' }}>
        No data found for this suburb.
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      {/* Back button to previous page */}
      <Button
        variant="contained"
        onClick={() => navigate(-1)}
        sx={{
          mb: 4,
          bgcolor: 'var(--highlight-color)',
          color: 'var(--font-color-tertiary)',
          boxShadow: 'none',
          textTransform: 'none',
          '&:hover': { bgcolor: 'var(--highlight-color)' },
        }}
      >
        Back To Property Details
      </Button>

      {/* Suburb name and description */}
      <Typography
        variant="h2"
        fontWeight={800}
        color="var(--font-color-primary)"
        gutterBottom
        sx={{ mb: 2 }}
      >
        About {suburb.name}
      </Typography>
      <Typography
        variant="h5"
        fontWeight={600}
        color="var(--font-color-secondary)"
        gutterBottom
        sx={{ mb: 3 }}
      >
        {suburb.description}
      </Typography>
      <Divider sx={{ mb: 4 }} />

      {/* Key suburb stats - grouped in flex container */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 4, md: 8 }, mb: 6 }}>
        <Box sx={{ minWidth: 220, mb: 4 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Location
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Postcode:</strong> {suburb.postcode}
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>State:</strong> {suburb.state}
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Coordinates:</strong> {suburb.latitude}, {suburb.longitude}
          </Typography>
        </Box>

        {/* Demographics */}
        <Box sx={{ minWidth: 220, mb: 4 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Demographics
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Population:</strong> {suburb.population?.toLocaleString()}
          </Typography>
        </Box>

        {/* Property prices */}
        <Box sx={{ minWidth: 220, mb: 4 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Property Prices
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Median House Price:</strong> ${suburb.medianHousePrice?.toLocaleString()}
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Median Unit Price:</strong> ${suburb.medianUnitPrice?.toLocaleString()}
          </Typography>
        </Box>

        {/* Transport score */}
        <Box sx={{ minWidth: 220, mb: 4 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Transport
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Transport Score:</strong> {suburb.transportScore}
          </Typography>
        </Box>

        {/* Infrastructure / amenities */}
        <Box sx={{ minWidth: 220, mb: 4 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Infrastructure
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Amenity Score:</strong> {suburb.amenityScore}
          </Typography>
        </Box>

        {/* Other metrics */}
        <Box sx={{ minWidth: 220, mb: 4 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Other
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Crime Rate:</strong> {suburb.crimeRate}
          </Typography>
          <Typography sx={{ mb: 1 }}>
            <strong>Unemployment Rate:</strong> {suburb.unemploymentRate}%
          </Typography>
        </Box>
      </Box>

      {/* Local Schools and Facilities section */}
      <Box sx={{ mb: 6 }}>
        <Typography variant="h5" fontWeight={700} sx={{ mb: 2 }}>
          Local Schools and Facilities
        </Typography>
        <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, p: 2 }}>
          {facilitiesLoading ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, py: 4 }}>
              <CircularProgress size={32} />
              <Typography variant="h6" color="text.secondary">
                Finding nearby schools and facilities...
              </Typography>
              <Typography variant="body2" color="text.secondary">
                This may take a few moments
              </Typography>
            </Box>
          ) : facilitiesError ? (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="body1" color="error" sx={{ mb: 1 }}>
                {facilitiesError}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Unable to load real-time facility data
              </Typography>
            </Box>
          ) : nearbyData && nearbyData.facilitiesAndSchools ? (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <strong>Name</strong>
                    </TableCell>
                    <TableCell>
                      <strong>Distance</strong>
                    </TableCell>
                    <TableCell>
                      <strong>Type</strong>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {nearbyData.facilitiesAndSchools.map((facility, index) => (
                    <TableRow key={index}>
                      <TableCell>{facility.name}</TableCell>
                      <TableCell>{facility.distance}</TableCell>
                      <TableCell>
                        {facility.name.toLowerCase().includes('school') ? 'School' :
                         facility.name.toLowerCase().includes('train') ? 'Transport' :
                         facility.name.toLowerCase().includes('shopping') || 
                         facility.name.toLowerCase().includes('westfield') || 
                         facility.name.toLowerCase().includes('center') ? 'Shopping' : 'Facility'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
              No facility data available for this suburb
            </Typography>
          )}
        </Box>
      </Box>

      {/* Charts for price trends */}
      <Box sx={{ mt: 6 }}>
        <Typography
          variant="h4"
          fontWeight={700}
          color="var(--font-color-primary)"
          gutterBottom
          sx={{ mb: 4 }}
        >
          5 Year Median Price Trends
        </Typography>

        <ChartCard suburb={suburb.name} propertyType="house" title="House Price Trend" />

        <ChartCard suburb={suburb.name} propertyType="unit" title="Unit Price Trend" />
      </Box>
    </div>
  );
}
