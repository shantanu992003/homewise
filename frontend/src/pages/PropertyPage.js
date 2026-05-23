import { Container, Box, Typography, Button, CircularProgress } from '@mui/material';
import { CompareArrows } from '@mui/icons-material';
import HeaderCard from '../components/Header';
import CarouselCard from '../components/Carousel';
import DescriptionCard from '../components/Description';
import QuickFactsCard from '../components/QuickFacts';
import TransportCard from '../components/Transport';
import FacilitiesCard from '../components/Facilities';
import MapCard from '../components/Map';
import { useNavigate } from 'react-router-dom';
import InvestmentInsights from '../components/InvestmentInsights';
import { useState, useEffect } from 'react';
import ApiService from '../services/api';

/**
 *
 * @param root0
 * @param root0.title
 * @param root0.images
 * @param root0.price
 * @param root0.address
 * @param root0.suburb
 * @param root0.description
 * @param root0.facilities
 * @param root0.publicTransports
 * @param root0.trends
 * @param root0.rentalYield
 * @param root0.capitalGrowthPotential
 * @param root0.bedrooms
 * @param root0.bathrooms
 * @param root0.landSize
 * @param root0.carSpaces
 * @param root0.isBookmarked
 * @param root0.onBookmark
 * @param root0.onCompare
 * @param root0.onEnquire
 * @param root0.mapEmbedUrl
 * @param root0.latitude
 * @param root0.longitude
 */
export default function PropertyPage({
  title,
  images,
  price,
  address,
  suburb,
  description,
  facilities,
  publicTransports,
  trends,
  rentalYield,
  capitalGrowthPotential,
  bedrooms,
  bathrooms,
  landSize,
  carSpaces,
  isBookmarked,
  onBookmark,
  onCompare,
  onEnquire,
  mapEmbedUrl,
  latitude,
  longitude,
}) {
  const navigate = useNavigate();

  // Mock fallback data for facilities and public transport
  const mockFacilities = [
    { name: 'Westfield Shopping Centre', distance: '1.2 km' },
    { name: `${suburb} Primary School`, distance: '500 m' },
    { name: `${suburb} High School`, distance: '900 m' },
    { name: 'Community Hospital', distance: '1.2 km' },
  ];

  const mockPublicTransports = [
    { name: 'Bus Stop', distance: '200 m' },
    { name: 'Train Station', distance: '3.2 km' },
    { name: 'Metro Station', distance: '4.1 km' },
    { name: 'Light Rail', distance: '1.1 km' },
  ];

  const [dynamicFacilities, setDynamicFacilities] = useState([]);
  const [dynamicTransports, setDynamicTransports] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(false);
  const [facilitiesError, setFacilitiesError] = useState(null);

  useEffect(() => {
      const fetchNearbyFacilities = async () => {
        // Extract property ID from current URL or pass it as a prop
        const propertyId = window.location.pathname.split('/').pop();
        
        if (propertyId && propertyId !== 'property') {
          setFacilitiesLoading(true);
          setFacilitiesError(null);
          try {
            const response = await ApiService.getNearbyFacilities(propertyId);
            const { facilities, publicTransports } = response.data;
            
            setDynamicFacilities(facilities || []);
            setDynamicTransports(publicTransports || []);
          } catch (error) {
            console.error('Failed to fetch nearby facilities:', error);
            setFacilitiesError('Failed to load nearby facilities');
            // Keep mock data as fallback
          } finally {
            setFacilitiesLoading(false);
          }
        }
      };
  
      fetchNearbyFacilities();
    }, []); // Run once when component mounts

  const facilitiesToShow = dynamicFacilities.length > 0 ? dynamicFacilities : (facilities || mockFacilities);
  const transportsToShow = dynamicTransports.length > 0 ? dynamicTransports : (publicTransports || mockPublicTransports);

  return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Image Carousel */}
        <CarouselCard images={images} title={title} />
  
        <Box
          sx={{
            width: { xs: '100%', md: '50%' },
            bgcolor: 'background.paper',
            mt: 4,
            p: 0,
            borderRadius: 2,
            ml: 0,
          }}
        >
          <Typography variant="h4" fontWeight="bold" color="text.000">
            {`$${price.toLocaleString()}`}
          </Typography>
          {/* Header Card */}
          <HeaderCard
            title={`${address}${suburb ? `, ${suburb}` : ''}`}
            isBookmarked={isBookmarked}
            onBookmark={onBookmark}
          />
        </Box>
  
        {/* Property Details Split Layout */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 4,
            mt: 4,
          }}
        >
          {/* Left Section - 50% */}
          <Box
            sx={{
              flexBasis: { md: '50%' },
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <QuickFactsCard
              bedrooms={bedrooms ? bedrooms : '-'}
              bathrooms={bathrooms ? bathrooms : '-'}
              landSize={landSize ? landSize : '-'}
              carSpaces={carSpaces ? carSpaces : '-'}
            />
            <DescriptionCard description={description} />
          </Box>
  
          {/* Right Section - 50% */}
          <Box
            sx={{
              flexBasis: { md: '50%' },
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <MapCard 
              embedUrl={mapEmbedUrl}
              address={address}
              suburb={suburb}
              latitude={latitude}
              longitude={longitude}
            />
  
            {/* Buttons BELOW the image */}
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
              {suburb && (
                <Button
                  variant="contained"
                  size="medium"
                  onClick={() => navigate(`/suburb/${encodeURIComponent(suburb)}`)}
                  sx={{
                    borderRadius: 1,
                    px: 4,
                    bgcolor: '#4848CC',
                    color: 'white',
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#333' },
                  }}
                >
                  Suburb Analytics
                </Button>
              )}
              {onCompare && (
                <Button
                  size="medium"
                  variant="contained"
                  startIcon={<CompareArrows />}
                  onClick={onCompare}
                  sx={{
                    borderRadius: 1,
                    px: 4,
                    bgcolor: '#4848CC',
                    color: 'white',
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#333' },
                  }}
                >
                  Compare This Property
                </Button>
              )}
            </Box>
          </Box>
        </Box>
  
        {/* Additional Details */}
        <Box sx={{ mt: 4 }}>
          {/* Facilities and Transport Section */}
          <Box sx={{ mb: 4 }}>
            {facilitiesLoading ? (
              <Box 
                sx={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  gap: 2,
                  py: 4,
                  bgcolor: 'background.paper',
                  borderRadius: 2,
                  border: '1px solid var(--border-color)'
                }}
              >
                <CircularProgress size={32} />
                <Typography variant="h6" color="text.secondary">
                  Finding nearby facilities and transport...
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  This may take a few moments
                </Typography>
              </Box>
            ) : facilitiesError ? (
              <Box 
                sx={{ 
                  textAlign: 'center',
                  py: 2,
                  bgcolor: 'background.paper',
                  borderRadius: 2,
                  border: '1px solid #ffcdd2'
                }}
              >
                <Typography variant="body1" color="error" sx={{ mb: 1 }}>
                  {facilitiesError}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Showing default nearby facilities
                </Typography>
              </Box>
            ) : null}
  
            <Box sx={{ 
              display: 'flex', 
              flexDirection: { xs: 'column', md: 'row' }, 
              gap: 4,
              mt: facilitiesLoading || facilitiesError ? 2 : 0
            }}>
              <Box sx={{ flex: 1 }}>
                <FacilitiesCard facilities={facilitiesToShow} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <TransportCard publicTransports={transportsToShow} />
              </Box>
            </Box>
          </Box>
  
          {/* Insights: Rental Yield & Capital Growth */}
          <Box sx={{ mt: 4 }}>
            <InvestmentInsights
              rentalYield={rentalYield}         
              capitalGrowth5y={capitalGrowthPotential} 
              price={Number(price)}
              landSize={Number(landSize)}
              title="Investment Insights"
            />
          </Box>
        </Box>
      </Container>
    );
  }