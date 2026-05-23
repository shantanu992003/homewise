import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Switch,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Edit, Visibility, VisibilityOff } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import './Profile.css'; // Import the CSS file

/**
 *
 */
export default function Profile() {
  /* ------------------------------
     State variables
     ------------------------------ */
  const [showPassword, setShowPassword] = useState(false); // Toggle visibility for current password
  const [showNewPassword, setShowNewPassword] = useState(false); // Toggle visibility for new password
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // Toggle visibility for confirm password

  const [user, setUser] = useState({ name: '', email: '' }); // Basic user details
  const [preferences, setPreferences] = useState({
    // Default preferences for property filtering
    minPrice: null,
    maxPrice: null,
    preferredSuburbs: [],
    propertyTypes: [],
    minBedrooms: null,
    maxBedrooms: null,
    rentalYieldEnabled: true,
    rentalYieldMin: null,
    capitalGrowthPotentialEnabled: true,
    capitalGrowthPotentialMin: null,
    schoolProximityEnabled: true,
    schoolProximityMax: null,
    transportProximityEnabled: true,
    transportProximityMax: null,
  });
  const [loading, setLoading] = useState(true); // Indicates profile data is being fetched
  const [saving, setSaving] = useState(false); // Indicates profile changes are being saved
  const [error, setError] = useState(''); // Holds API error messages
  const [success, setSuccess] = useState(''); // Holds success messages after saving
  const navigate = useNavigate();

  /* ------------------------------
     Fetch profile + preferences on mount
     ------------------------------ */
  useEffect(() => {
    const loadUserData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Fetch both profile and preferences in parallel
        const [userResponse, preferencesResponse] = await Promise.all([
          ApiService.getUserProfile(),
          ApiService.getUserPreferences(),
        ]);

        setUser(userResponse.data.user);
        setPreferences(preferencesResponse.data.preferences);
      } catch (error) {
        setError(error.message || 'Failed to load user data');
      } finally {
        setLoading(false);
      }
    };

    loadUserData();
  }, [navigate]);

  /* ------------------------------
     Handlers for updating state
     ------------------------------ */
  const handleUserChange = (field, value) => {
    setUser((prev) => ({ ...prev, [field]: value }));
  };

  const handlePreferenceChange = (field, value) => {
    setPreferences((prev) => ({ ...prev, [field]: value }));
  };

  /* ------------------------------
     Save updated profile + preferences
     ------------------------------ */
  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      // Update profile details
      await ApiService.updateUserProfile({
        name: user.name,
        email: user.email,
      });

      // Update property preferences
      await ApiService.updateUserPreferences(preferences);

      setSuccess('Profile updated successfully!');
    } catch (error) {
      setError(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------
     Loading state
     ------------------------------ */
  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        className="profile-container"
      >
        <CircularProgress />
      </Box>
    );
  }

  /* ------------------------------
     Render profile form
     ------------------------------ */
  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      minHeight="100vh"
      bgcolor="#fafafa"
      className="profile-container"
    >
      <Card sx={{ width: 600, p: 3 }} className="profile-card">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            User Profile
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          <Box display="flex" alignItems="center" mb={2}>
            <TextField
              label="Your Name"
              variant="outlined"
              fullWidth
              value={user.name}
              onChange={(e) => handleUserChange('name', e.target.value)}
            />
          </Box>

          <Box display="flex" alignItems="center" mb={2}>
            <TextField
              label="Email"
              variant="outlined"
              fullWidth
              value={user.email}
              onChange={(e) => handleUserChange('email', e.target.value)}
            />
            <IconButton sx={{ ml: 1 }}>
              <Edit />
            </IconButton>
          </Box>

          <Box display="flex" alignItems="center" mb={2}>
            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              variant="outlined"
              fullWidth
              placeholder="Enter new password"
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <IconButton sx={{ ml: 1 }}>
              <Edit />
            </IconButton>
          </Box>

          <TextField
            label="New Password"
            type={showNewPassword ? 'text' : 'password'}
            variant="outlined"
            fullWidth
            margin="normal"
            placeholder="Enter new password"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowNewPassword(!showNewPassword)}>
                    {showNewPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <TextField
            label="Confirm new Password"
            type={showConfirmPassword ? 'text' : 'password'}
            variant="outlined"
            fullWidth
            margin="normal"
            placeholder="Confirm new password"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                    {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Box mt={4} p={2} borderRadius={2} className="preferences-box">
            <Typography variant="h6" gutterBottom>
              User Property Preferences
            </Typography>

            {/* Basic Preferences */}
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={6}>
                <TextField
                  label="Minimum Price"
                  type="number"
                  fullWidth
                  value={preferences.minPrice || ''}
                  onChange={(e) =>
                    handlePreferenceChange('minPrice', parseInt(e.target.value) || null)
                  }
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Maximum Price"
                  type="number"
                  fullWidth
                  value={preferences.maxPrice || ''}
                  onChange={(e) =>
                    handlePreferenceChange('maxPrice', parseInt(e.target.value) || null)
                  }
                />
              </Grid>
            </Grid>

            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={6}>
                <TextField
                  label="Minimum Bedrooms"
                  type="number"
                  fullWidth
                  value={preferences.minBedrooms || ''}
                  onChange={(e) =>
                    handlePreferenceChange('minBedrooms', parseInt(e.target.value) || null)
                  }
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Maximum Bedrooms"
                  type="number"
                  fullWidth
                  value={preferences.maxBedrooms || ''}
                  onChange={(e) =>
                    handlePreferenceChange('maxBedrooms', parseInt(e.target.value) || null)
                  }
                />
              </Grid>
            </Grid>

            <TextField
              label="Preferred Property Types (comma-separated)"
              fullWidth
              sx={{ mb: 2 }}
              value={preferences.propertyTypes.join(', ')}
              onChange={(e) =>
                handlePreferenceChange(
                  'propertyTypes',
                  e.target.value
                    .split(',')
                    .map((type) => type.trim())
                    .filter((type) => type)
                )
              }
              placeholder="e.g. house, apartment, townhouse"
            />

            <TextField
              label="Preferred Suburbs (comma-separated)"
              fullWidth
              sx={{ mb: 3 }}
              value={preferences.preferredSuburbs.join(', ')}
              onChange={(e) =>
                handlePreferenceChange(
                  'preferredSuburbs',
                  e.target.value
                    .split(',')
                    .map((suburb) => suburb.trim())
                    .filter((suburb) => suburb)
                )
              }
              placeholder="e.g. Surry Hills, Sydney, Blacktown"
            />

            {[
              {
                label: 'Rental Yield Requirements',
                unit: '%',
                enabledField: 'rentalYieldEnabled',
                valueField: 'rentalYieldMin',
              },
              {
                label: 'Capital Yield Potential',
                unit: '%',
                enabledField: 'capitalGrowthPotentialEnabled',
                valueField: 'capitalGrowthPotentialMin',
              },
              {
                label: 'Proximity to Schools',
                unit: 'Kms',
                enabledField: 'schoolProximityEnabled',
                valueField: 'schoolProximityMax',
              },
              {
                label: 'Proximity to Transport',
                unit: 'Kms',
                enabledField: 'transportProximityEnabled',
                valueField: 'transportProximityMax',
              },
            ].map((pref, index) => (
              <Grid container spacing={1} alignItems="center" key={index} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={preferences[pref.enabledField] || false}
                        onChange={(e) =>
                          handlePreferenceChange(pref.enabledField, e.target.checked)
                        }
                      />
                    }
                    label={<Typography fontStyle="italic">Does this matter to you?</Typography>}
                  />
                  <Typography>{pref.label}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    placeholder={`Enter ${pref.unit === '%' ? 'Minimum' : 'Maximum'} preference (${pref.unit})`}
                    variant="outlined"
                    type="number"
                    value={preferences[pref.valueField] || ''}
                    onChange={(e) =>
                      handlePreferenceChange(pref.valueField, parseFloat(e.target.value) || null)
                    }
                    disabled={!preferences[pref.enabledField]}
                  />
                </Grid>
              </Grid>
            ))}
          </Box>

          <Button
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 3 }}
            onClick={handleSave}
            disabled={saving}
            className="profile-save-button"
          >
            {saving ? 'SAVING...' : 'CONFIRM CHANGES'}
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
