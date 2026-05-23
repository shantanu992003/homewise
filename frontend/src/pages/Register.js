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
  FormControlLabel,
  Switch,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import styles from './Register.module.css';
import { Chip } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';

/**
 * Register Component
 * ------------------
 * Renders a sign-up form with:
 * - Name, email, password, confirm password fields
 * - Optional initial property preferences (switch + numeric input)
 * Includes:
 * - Client-side validation
 * - Show/hide password toggles
 * - API call to register new users
 * - Redirect on successful registration
 * @param root0
 * @param root0.onAuthChange
 */
export default function Register({ onAuthChange }) {
  // Toggles for showing/hiding password fields
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Account form data
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  // Property preference criteria
  const [preferences, setPreferences] = useState({
    rentalYieldEnabled: false,
    rentalYieldMin: null,
    capitalGrowthPotentialEnabled: false,
    capitalGrowthPotentialMin: null,
    schoolProximityEnabled: false,
    schoolProximityMax: null,
    transportProximityEnabled: false,
    transportProximityMax: null,
  });

  // Submission and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // React Router hook for page navigation
  const navigate = useNavigate();

  const validatePassword = (password) => {
    const requirements = [
      { key: 'minLength', test: password.length >= 8, label: 'At least 8 characters' },
      { key: 'hasUpperCase', test: /[A-Z]/.test(password), label: 'One uppercase letter' },
      { key: 'hasLowerCase', test: /[a-z]/.test(password), label: 'One lowercase letter' },
      { key: 'hasNumber', test: /\d/.test(password), label: 'One number' },
      { key: 'hasSpecialChar', test: /[!@#$%^&*(),.?":{}|<>]/.test(password), label: 'One special character' },
    ];
    
    const metRequirements = requirements.filter(req => req.test).length;
    const strength = (metRequirements / requirements.length) * 100;
    
    return { requirements, strength, isValid: metRequirements === requirements.length };
  };

  const PasswordStrengthIndicator = ({ password }) => {
    if (!password) return null;
    
    const { requirements, strength } = validatePassword(password);
    
    const getStrengthInfo = () => {
      if (strength < 40) return { label: 'Weak', color: '#f44336' };
      if (strength < 80) return { label: 'Medium', color: '#ff9800' };
      return { label: 'Strong', color: '#4caf50' };
    };
    
    const strengthInfo = getStrengthInfo();
    
    return (
      <Box sx={{ mt: 1, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Typography variant="caption" sx={{ minWidth: 80 }}>
            Password strength:
          </Typography>
          <Box sx={{
            flex: 1,
            mx: 1,
            height: 6,
            borderRadius: 3,
            backgroundColor: '#e0e0e0',
            overflow: 'hidden'
          }}>
            <Box sx={{
              width: `${strength}%`,
              height: '100%',
              backgroundColor: strengthInfo.color,
              transition: 'width 0.3s ease'
            }} />
          </Box>
          <Typography variant="caption" sx={{ color: strengthInfo.color, fontWeight: 600, minWidth: 60 }}>
            {strengthInfo.label}
          </Typography>
        </Box>
        
        <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
          Password must contain:
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {requirements.map((req) => (
            <Chip
              key={req.key}
              size="small"
              icon={req.test ? <CheckCircleIcon /> : <CancelIcon />}
              label={req.label}
              variant={req.test ? 'filled' : 'outlined'}
              color={req.test ? 'success' : 'default'}
              sx={{ fontSize: '0.75rem', height: 24 }}
            />
          ))}
        </Box>
      </Box>
    );
  };

  /**
   * Updates text field values in formData.
   * Also clears any existing error message when user starts typing.
   * @param field
   * @param value
   */
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  /**
   * Updates switch or numeric input values in preferences state.
   * Logs updated preferences for debugging.
   * @param field
   * @param value
   */
  const handlePreferenceChange = (field, value) => {
    setPreferences((prev) => ({ ...prev, [field]: value }));
  };

  /**
   * Validates form data, sends registration request, and navigates to home page on success.
   * Performs:
   *  - Required field checks
   *  - Password match check
   *  - Minimum password length check
   * @param e
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Required field validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      setError('Please fill in all required fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    const { isValid } = validatePassword(formData.password);
    if (!isValid) {
      setError('Password does not meet security requirements');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    // Begin loading
    setLoading(true);

    try {
      // Call API to register user
      await ApiService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        preferences: preferences,
      });

      // Inform parent that authentication state has changed
      onAuthChange(true);

      navigate('/');
    } catch (error) {
      // Show API error or fallback message
      setError(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className={styles.registerPageContainer}>
      <Card className={styles.registerCard}>
        <CardContent className={styles.cardContent}>
          {/* Navigation tabs for switching between Login and Sign Up */}
          <Box className={styles.tabsContainer}>
            <Link to="/login" className={styles.tabLink}>
              <button className={styles.tabButton}>Log In</button>
            </Link>
            <button className={`${styles.tabButton} ${styles.active}`}>Sign up</button>
          </Box>

          {/* Registration form */}
          <form onSubmit={handleSubmit}>
            {/* Error alert displayed if validation or API call fails */}
            {error && (
              <Alert severity="error" className={styles.alert}>
                {error}
              </Alert>
            )}

            {/* Name input field */}
            <Typography className={styles.formLabel}>your name</Typography>
            <TextField
              variant="outlined"
              fullWidth
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              required
              className={styles.textField}
            />

            {/* Email input field */}
            <Typography className={styles.formLabel}>email</Typography>
            <TextField
              variant="outlined"
              fullWidth
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
              className={styles.textField}
            />

            {/* Password input field with show/hide toggle */}
            <Typography className={styles.formLabel}>password</Typography>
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

            {/* Confirm password input field with show/hide toggle */}
            <PasswordStrengthIndicator password={formData.password} />

            <Typography className={styles.formLabel}>confirm password</Typography>
            <TextField
              variant="outlined"
              fullWidth
              type={showConfirmPassword ? 'text' : 'password'}
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              required
              className={styles.textField}
              error={formData.confirmPassword && formData.password !== formData.confirmPassword}
              helperText={
                formData.confirmPassword && formData.password !== formData.confirmPassword
                  ? 'Passwords do not match'
                  : ''
              }
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className={styles.visibilityIcon}
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            {/* Preferences section */}
            <Box className={styles.preferencesBox}>
              <Typography variant="h6" className={styles.preferencesTitle}>
                Initial Property Preferences
              </Typography>
              <Typography variant="body2" className={styles.preferencesSubtitle}>
                Set your initial criteria, these can be updated later.
              </Typography>

              {/* Map over preference configs to render switch + numeric field */}
              {[
                {
                  label: 'Rental Yield Requirements',
                  unit: '%',
                  enabledField: 'rentalYieldEnabled',
                  valueField: 'rentalYieldMin',
                  placeholder: 'Minimum rental yield percentage',
                },
                {
                  label: 'Capital Growth Potential',
                  unit: '%',
                  enabledField: 'capitalGrowthPotentialEnabled',
                  valueField: 'capitalGrowthPotentialMin',
                  placeholder: 'Minimum capital growth percentage',
                },
                {
                  label: 'Proximity to Schools',
                  unit: 'km',
                  enabledField: 'schoolProximityEnabled',
                  valueField: 'schoolProximityMax',
                  placeholder: 'Maximum distance to schools',
                },
                {
                  label: 'Proximity to Transport',
                  unit: 'km',
                  enabledField: 'transportProximityEnabled',
                  valueField: 'transportProximityMax',
                  placeholder: 'Maximum distance to transport',
                },
              ].map((pref, index) => (
                <Box key={index} className={styles.preferenceItem}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={preferences[pref.enabledField]}
                        onChange={(e) =>
                          handlePreferenceChange(pref.enabledField, e.target.checked)
                        }
                        name={pref.enabledField}
                        className={styles.preferenceSwitch}
                      />
                    }
                    label={
                      <Typography className={styles.formControlLabelText}>{pref.label}</Typography>
                    }
                    className={styles.formControlLabel}
                  />

                  <TextField
                    variant="outlined"
                    fullWidth
                    placeholder={pref.placeholder}
                    type="number"
                    value={preferences[pref.valueField] || ''}
                    onChange={(e) =>
                      handlePreferenceChange(pref.valueField, parseFloat(e.target.value) || null)
                    }
                    disabled={!preferences[pref.enabledField]}
                    className={styles.preferenceInputField}
                    InputProps={{
                      endAdornment: pref.unit && (
                        <InputAdornment position="end">
                          <Typography className={styles.preferenceUnit}>{pref.unit}</Typography>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>
              ))}
            </Box>

            {/* Submit button */}
            <Button
              type="submit"
              variant="contained"
              fullWidth
              className={styles.login}
              disabled={
                loading || 
                !validatePassword(formData.password).isValid || 
                formData.password !== formData.confirmPassword || 
                !formData.name || 
                !formData.email
              }
            >
              {loading ? 'Creating Account...' : 'Get started'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
