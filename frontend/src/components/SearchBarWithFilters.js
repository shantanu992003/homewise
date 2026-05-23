import React, { useState } from 'react';
import {
  Button,
  Box,
  Typography,
  Alert,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  Slider,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { useNavigate } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';
import Menu from '@mui/material/Menu';
import styles from './SearchBarWithFilters.module.css';

/**
 * -------- Formatting helpers --------
 * @param n
 */
// Money labels: clamp to $5M+, show M/K where sensible
const fmtMoney = (n) => {
  if (n >= 5_000_000) return '$5M+';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n}`;
};

// Land size labels: clamp to 2500m²+
const fmtLandSize = (n) => (n >= 2500 ? '2500m²+' : `${n}m²`);

/** -------- Filter bounds -------- */
const PRICE_MIN = 0;
const PRICE_MAX = 5_000_000;
const PRICE_STEP = 50_000;

const LAND_SIZE_MIN = 0;
const LAND_SIZE_MAX = 2500;
const LAND_SIZE_STEP = 50;

const SearchBarWithFilters = ({ onSearch }) => {
  const [query, setQuery] = useState('');
  const [priceRange, setPriceRange] = useState([PRICE_MIN, PRICE_MAX]);
  const [priceMenuAnchor, setPriceMenuAnchor] = useState(null);
  const [landSizeRange, setLandSizeRange] = useState([LAND_SIZE_MIN, LAND_SIZE_MAX]);
  const [landSizeMenuAnchor, setLandSizeMenuAnchor] = useState(null);
  const [bathrooms, setBathrooms] = useState('');
  const [carSpaces, setCarSpaces] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [minBeds, setMinBeds] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  /** -------- Submit search --------
   * Only include params that differ from defaults to keep URL state clean.
   * @param e
   */
  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const searchParams = {
      ...(query && { query }),
      ...(propertyType && { propertyType }),
      ...(minBeds && { minBedrooms: minBeds }),
      ...(bathrooms && { minBathrooms: bathrooms }),
      ...(carSpaces && { minCarSpaces: carSpaces }),
      ...(priceRange && priceRange[0] !== PRICE_MIN && { minPrice: priceRange[0] }),
      ...(priceRange && priceRange[1] !== PRICE_MAX && { maxPrice: priceRange[1] }),
      ...(landSizeRange && landSizeRange[0] !== LAND_SIZE_MIN && { minLandSize: landSizeRange[0] }),
      ...(landSizeRange && landSizeRange[1] !== LAND_SIZE_MAX && { maxLandSize: landSizeRange[1] }),
    };

    try {
      navigate('/search', { state: { searchParams } });
      onSearch?.(searchParams);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  /** -------- Reset everything to defaults -------- */
  const handleResetFilters = () => {
    setQuery('');
    setPropertyType('');
    setMinBeds('');
    setBathrooms('');
    setCarSpaces('');
    setPriceRange([PRICE_MIN, PRICE_MAX]);
    setLandSizeRange([LAND_SIZE_MIN, LAND_SIZE_MAX]);
  };

  return (
    <Box>
      <form onSubmit={handleSearch} className={styles.searchBar}>
        <div className={styles.searchInputContainer}>
          <IconButton size="medium" disableRipple className={styles.searchIconBtn}>
            <SearchIcon className={styles.searchIcon} />
          </IconButton>

          <input
            type="text"
            placeholder="Search for your perfect home."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={styles.searchInput}
          />

          <Button type="submit" variant="contained" className={styles.searchButton}>
            Search
          </Button>
        </div>
      </form>

      <div className={styles.filtersContainer}>
        {/* Property Type */}
        <FormControl variant="outlined" size="small" className={styles.selectControl}>
          <Select
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            displayEmpty
            className={styles.select}
            renderValue={(selected) => (selected ? selected : 'Type')}
          >
            <MenuItem value="">Type</MenuItem>
            <MenuItem value="House">House</MenuItem>
            <MenuItem value="Apartment">Apartment</MenuItem>
            <MenuItem value="Townhouse">Townhouse</MenuItem>
          </Select>
        </FormControl>

        {/* Price (Slider in dropdown) */}
        <Box>
          <Button
            onClick={(e) => setPriceMenuAnchor(e.currentTarget)}
            endIcon={<ArrowDropDownIcon />}
            className={`${styles.filterButton} ${styles.filterButtonMenu}`}
          >
            {priceRange[0] !== PRICE_MIN || priceRange[1] !== PRICE_MAX
              ? `${fmtMoney(priceRange[0])} - ${fmtMoney(priceRange[1])}`
              : 'Price'}
          </Button>

          <Menu
            anchorEl={priceMenuAnchor}
            open={Boolean(priceMenuAnchor)}
            onClose={() => setPriceMenuAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            transformOrigin={{ vertical: 'top', horizontal: 'center' }}
            slotProps={{
              paper: { className: styles.menuPaper },
            }}
          >
            <Typography variant="subtitle2" className={styles.menuTitle}>
              Price range
            </Typography>

            <Box className={styles.sliderRow}>
              <Slider
                value={priceRange}
                onChange={(_, v) => setPriceRange(v)}
                min={PRICE_MIN}
                max={PRICE_MAX}
                step={PRICE_STEP}
                valueLabelDisplay="on"
                valueLabelFormat={(v) => fmtMoney(v)}
                className={styles.slider}
              />
            </Box>

            <Box className={styles.menuActions}>
              <Button
                size="small"
                onClick={() => setPriceRange([PRICE_MIN, PRICE_MAX])}
                className={styles.clearBtn}
              >
                Clear
              </Button>

              <Button
                size="small"
                variant="contained"
                onClick={() => setPriceMenuAnchor(null)}
                className={styles.applyBtn}
              >
                Apply
              </Button>
            </Box>
          </Menu>
        </Box>

        {/* Bedrooms */}
        <FormControl variant="outlined" size="small" className={styles.selectControl}>
          <Select
            value={minBeds}
            onChange={(e) => setMinBeds(e.target.value)}
            displayEmpty
            className={styles.select}
            renderValue={(selected) => (selected ? `${selected}+` : 'Bedrooms')}
          >
            <MenuItem value="">Bedrooms</MenuItem>
            <MenuItem value="1">1+</MenuItem>
            <MenuItem value="2">2+</MenuItem>
            <MenuItem value="3">3+</MenuItem>
            <MenuItem value="4">4+</MenuItem>
          </Select>
        </FormControl>

        {/* Bathrooms */}
        <FormControl variant="outlined" size="small" className={styles.selectControl}>
          <Select
            value={bathrooms}
            onChange={(e) => setBathrooms(e.target.value)}
            displayEmpty
            className={styles.select}
            renderValue={(selected) => (selected ? `${selected}+` : 'Bathrooms')}
          >
            <MenuItem value="">Bathrooms</MenuItem>
            <MenuItem value="1">1+</MenuItem>
            <MenuItem value="2">2+</MenuItem>
            <MenuItem value="3">3+</MenuItem>
          </Select>
        </FormControl>

        {/* Car spaces */}
        <FormControl variant="outlined" size="small" className={styles.selectControl}>
          <Select
            value={carSpaces}
            onChange={(e) => setCarSpaces(e.target.value)}
            displayEmpty
            className={styles.select}
            renderValue={(selected) => (selected ? `${selected}+` : 'Car spaces')}
          >
            <MenuItem value="">Car spaces</MenuItem>
            <MenuItem value="1">1+</MenuItem>
            <MenuItem value="2">2+</MenuItem>
            <MenuItem value="3">3+</MenuItem>
          </Select>
        </FormControl>

        {/* Land Size (Slider in dropdown) */}
        <Box>
          <Button
            onClick={(e) => setLandSizeMenuAnchor(e.currentTarget)}
            endIcon={<ArrowDropDownIcon />}
            className={`${styles.filterButton} ${styles.filterButtonMenu}`}
          >
            {landSizeRange[0] !== LAND_SIZE_MIN || landSizeRange[1] !== LAND_SIZE_MAX
              ? `${fmtLandSize(landSizeRange[0])} - ${fmtLandSize(landSizeRange[1])}`
              : 'Land size'}
          </Button>

          <Menu
            anchorEl={landSizeMenuAnchor}
            open={Boolean(landSizeMenuAnchor)}
            onClose={() => setLandSizeMenuAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            transformOrigin={{ vertical: 'top', horizontal: 'center' }}
            slotProps={{
              paper: { className: styles.menuPaper },
            }}
          >
            <Typography variant="subtitle2" className={styles.menuTitle}>
              Land size range
            </Typography>

            <Box className={styles.sliderRow}>
              <Slider
                value={landSizeRange}
                onChange={(_, v) => setLandSizeRange(v)}
                min={LAND_SIZE_MIN}
                max={LAND_SIZE_MAX}
                step={LAND_SIZE_STEP}
                valueLabelDisplay="on"
                valueLabelFormat={(v) => fmtLandSize(v)}
                className={styles.slider}
              />
            </Box>

            <Box className={styles.menuActions}>
              <Button
                size="small"
                onClick={() => setLandSizeRange([LAND_SIZE_MIN, LAND_SIZE_MAX])}
                className={styles.clearBtn}
              >
                Clear
              </Button>

              <Button
                size="small"
                variant="contained"
                onClick={() => setLandSizeMenuAnchor(null)}
                className={styles.applyBtn}
              >
                Apply
              </Button>
            </Box>
          </Menu>
        </Box>

        <button type="button" className={styles.resetFiltersButton} onClick={handleResetFilters}>
          Reset filters
        </button>
      </div>

      {/* Search results section */}
      {loading && (
        <Box className={styles.centerRow}>
          <Typography>Searching properties...</Typography>
        </Box>
      )}

      {error && (
        <Box className={styles.errorRow}>
          <Alert severity="error" className={styles.errorAlert}>
            {error}
          </Alert>
        </Box>
      )}
    </Box>
  );
};

export default SearchBarWithFilters;
