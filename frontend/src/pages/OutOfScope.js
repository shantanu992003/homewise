// src/pages/ErrorPage.js
// ============================================================================
// ErrorPage Component
// ---------------------------------------------------------------------------
// PURPOSE:
// - Display a user-friendly error page when the user tries to access a
//   feature or page that doesn't exist or isn't available yet.
// - Specifically handles a "403: Feature Not Found" scenario.
//
// KEY FEATURES:
// - Shows a clear title and descriptive message.
// - Provides a "Go Home" button that navigates back to the homepage.
// - Displays a visual cue (Sad Cat image) for a friendlier UX.
// - Uses MUI components for consistent styling and theming.
// ============================================================================

import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import sadCat from '../assets/sad-cat.jpg';
import styles from './ErrorPage.module.css';

/**
 *
 */
export default function ErrorPage() {
  // React Router hook for programmatic navigation
  const navigate = useNavigate();

  // Handler: Navigate the user back to the home page
  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <Box className={styles.pageContainer}>
      <Typography variant="h3" component="h1" gutterBottom className={styles.error}>
        403: feature not found
      </Typography>
      <Typography variant="body1" className={styles.message}>
        The feature you are looking for does not exist, yet...
      </Typography>
      <Button variant="contained" onClick={handleGoHome} className={styles.home}>
        Shall we head home?
      </Button>
      <Box className={styles.image}>
        <img src={sadCat} alt="Sad Cat" className={styles.sadCatImage} />
      </Box>
    </Box>
  );
}
