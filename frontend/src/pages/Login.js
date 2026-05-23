import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  InputAdornment,
  IconButton,
  Alert,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import styles from './Login.module.css';

/**
 * Login
 * -----------------------------------------------------------------------------
 * Presents a login form (email + password) with client-side validation and
 * a password visibility toggle. On success, stores auth via ApiService and
 * informs parent via onAuthChange(true), then navigates home.
 *
 * Props:
 * - onAuthChange: (isAuthed: boolean) => void
 *     Callback to lift auth state changes up to the app shell.
 *
 * UX:
 * - Shows error banner for validation or API failures
 * - Disables submit button while request is in-flight
 * - Provides a tab-like link to the Register page
 * @param root0
 * @param root0.onAuthChange
 */
export default function Login({ onAuthChange }) {
  // Toggle to show/hide the password field contents
  const [showPassword, setShowPassword] = useState(false);

  // Controlled form fields
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  // Request state + error message for user feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Router navigation helper
  const navigate = useNavigate();

  /**
   * handleInputChange
   * Update a single field in formData and clear existing error message.
   * @param field
   * @param value
   */
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  /**
   * handleSubmit
   * - Prevent default form submission
   * - Validate required fields
   * - Call login API
   * - If success: notify parent + redirect to homepage
   * - If failure: surface error to user
   * @param e
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Basic validation
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      await ApiService.login(formData.email, formData.password);
      onAuthChange(true);
      navigate('/');
    } catch (error) {
      setError(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className={styles.loginPageContainer}>
      <Card className={styles.loginCard}>
        <CardContent className={styles.cardContent}>
          <Box className={styles.tabsContainer}>
            <button className={`${styles.tabButton} ${styles.active}`}>Log In</button>
            <Link to="/register" className={styles.tabLink}>
              <button className={styles.tabButton}>Sign up</button>
            </Link>
          </Box>

          <form onSubmit={handleSubmit}>
            {error && (
              <Alert severity="error" className={styles.alert}>
                {error}
              </Alert>
            )}

            <Typography className={styles.formLabel}>Email</Typography>
            <TextField
              variant="outlined"
              fullWidth
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
              className={styles.textField}
            />
            <Typography className={styles.formLabel}>Password</Typography>
            <TextField
              variant="outlined"
              fullWidth
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              required
              className={styles.textField}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      className={styles.visibilityIcon}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              variant="contained"
              fullWidth
              className={styles.login}
              sx={{ textTransform: 'none' }}
              disabled={loading}
            >
              {loading ? 'Logging In...' : 'Log In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
