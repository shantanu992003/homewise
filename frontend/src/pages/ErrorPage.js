// src/pages/ErrorPage.js
import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import styles from './ErrorPage.module.css';

/**
 * ErrorPage Component
 * -------------------
 * Displays a friendly 404 "Page Not Found" message.
 * Provides a button for the user to navigate back to the home page.
 */
export default function ErrorPage() {
  const navigate = useNavigate();

  /**
   * Handler for returning the user to the home page.
   */
  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <Box className={styles.pageContainer}>
      <Typography variant="h3" component="h1" gutterBottom className={styles.error}>
        404: page not found
      </Typography>
      <Typography variant="body1" className={styles.message}>
        The page you are looking for does not exist or has been moved.
      </Typography>
      <Button variant="contained" onClick={handleGoHome} className={styles.home}>
        Shall we head home?
      </Button>
    </Box>
  );
}
