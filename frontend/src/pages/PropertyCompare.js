import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import ApiService from '../services/api';
import {
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Button,
  TextField,
  CircularProgress,
  IconButton,
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { FaBookmark, FaRegBookmark } from 'react-icons/fa';
import DescriptionCard from '../components/Description';
import QuickFactsCard from '../components/QuickFacts';
//import ChartPlaceholderCard from '../components/Chart';
import MapCard from '../components/Map';
import EnquireCard from '../components/Enquire';
import CarouselCard from '../components/Carousel';
import { useBookmarks } from '../context/BookmarkContext';

function FacilitiesTable({ facilities }) {
  if (!facilities || facilities.length === 0)
    return <Typography color="text.secondary">No data</Typography>;
  return (
    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
      <thead>
        <tr>
          <th style={{ textAlign: 'left', padding: 4 }}>Facility</th>
          <th style={{ textAlign: 'left', padding: 4 }}>Distance</th>
        </tr>
      </thead>
      <tbody>
        {facilities.map((f, i) => (
          <tr key={i}>
            <td style={{ padding: 4 }}>{f.name}</td>
            <td style={{ padding: 4 }}>{f.distance}</td>
          </tr>
        ))}
      </tbody>
    </Box>
  );
}

/**
 *
 * @param root0
 * @param root0.publicTransports
 */
function TransportTable({ publicTransports }) {
  if (!publicTransports || publicTransports.length === 0)
    return <Typography color="text.secondary">No data</Typography>;
  return (
    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
      <thead>
        <tr>
          <th style={{ textAlign: 'left', padding: 4 }}>Transport</th>
          <th style={{ textAlign: 'left', padding: 4 }}>Distance</th>
        </tr>
      </thead>
      <tbody>
        {publicTransports.map((t, i) => (
          <tr key={i}>
            <td style={{ padding: 4 }}>{t.name}</td>
            <td style={{ padding: 4 }}>{t.distance}</td>
          </tr>
        ))}
      </tbody>
    </Box>
  );
}

/* ---------- Mock fallbacks when API lacks data ---------- */
const facilities = [
  { name: 'Westfield Shopping Centre', distance: '0.8km' },
  { name: 'Local Primary School', distance: '0.5km' },
  { name: 'Community Hospital', distance: '1.2km' },
  { name: 'Library', distance: '0.7km' },
];
const transport = [
  { name: 'Bus Stop 439', distance: '0.2km' },
  { name: 'Train Station', distance: '0.8km' },
  { name: 'Light Rail', distance: '1.1km' },
];

/**
 *
 */
export default function PropertyComparison() {
  /* ---------- Routing & query params ---------- */
  const { propertyId } = useParams(); // Optional: start comparison using a property detail page
  const navigate = useNavigate();
  const location = useLocation();

  /* ---------- Data & selection state ---------- */
  const [, setProperties] = useState([]); // Full list of properties (not directly rendered; used for existence checks)
  const [bookmarked, setBookmarked] = useState([]); // Bookmarked items (with notes)
  const [firstId, setFirstId] = useState(''); // Left comparison property ID
  const [secondId, setSecondId] = useState(''); // Right comparison property ID
  const [loading, setLoading] = useState(true); // Initial data loading
  const [error, setError] = useState(null); // Load error (if any)

  /* ---------- Bookmark hooks + helpers ---------- */
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const firstBookmarked = isBookmarked(firstId);
  const secondBookmarked = isBookmarked(secondId);
  const handleBookmark = async (propertyId) => {
    // Toggle bookmark for a given property ID
    if (isBookmarked(propertyId)) {
      await removeBookmark(propertyId);
    } else {
      await addBookmark({ id: propertyId });
    }
  };

  /* ---------- Full property payloads ---------- */
  const [firstFull, setFirstFull] = useState(null);
  const [secondFull, setSecondFull] = useState(null);

  /* ---------- Dynamic geocoded facilities and transport ---------- */
  const [firstFacilities, setFirstFacilities] = useState([]);
  const [firstTransports, setFirstTransports] = useState([]);
  const [secondFacilities, setSecondFacilities] = useState([]);
  const [secondTransports, setSecondTransports] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState({ first: false, second: false });
  const [facilitiesError, setFacilitiesError] = useState({ first: null, second: null });

  /* ---------- Notes state + debounced saving ---------- */
  const [notes, setNotes] = useState({});
  const [notesLoading, setNotesLoading] = useState({});
  const [notesSaved, setNotesSaved] = useState({});
  const debounceTimers = useRef({});
  const savedTimers = useRef({});

  /* ---------- Initial load: properties & saved list ---------- */
  useEffect(() => {
    /**
     *
     */
    async function loadProperties() {
      setLoading(true);
      try {
        // 1) Load general list (for fallback/existence checks)
        const response = await ApiService.getProperties();
        let list;
        if (response.data?.properties) {
          list = response.data.properties;
        } else if (response.data) {
          list = response.data;
        } else if (Array.isArray(response)) {
          list = response;
        } else {
          list = [];
        }
        setProperties(list);

        // 2) Load saved (bookmarked) properties to populate dropdowns
        const savedResponse = await ApiService.getSavedProperties();
        let savedList = [];
        if (Array.isArray(savedResponse.data?.savedProperties)) {
          savedList = savedResponse.data.savedProperties;
        }

        // Do not allow comparing the same initial property with itself if coming from detail page
        if (propertyId) {
          savedList = savedList.filter((p) => p.property && p.property.id !== propertyId);
        }
        setBookmarked(savedList);

        // 3) Establish defaults for first/second dropdowns based on navigation source
        if (propertyId) {
          // Coming from property details page - preselect current property and first bookmark
          setFirstId(propertyId);
          // If firstId isn't in the general list, fetch its full payload and append
          const propertyExists = list.find((p) => p.id === propertyId);
          if (!propertyExists) {
            try {
              const individualPropertyResponse = await ApiService.getProperty(propertyId);
              const individualProperty = individualPropertyResponse.data.property;
              if (individualProperty) {
                setProperties((prev) => [...prev, individualProperty]);
              }
            } catch {
              // ignore
            }
          }
          
          // Preselect first bookmark as second property (excluding current property)
          if (savedList.length > 0) {
            setSecondId(savedList[0].property.id);
          } else {
            setSecondId('');
          }
        } else if (location.state && location.state.from === 'bookmarked') {
          // Coming from bookmark page - preselect first two bookmarks
          if (savedList.length >= 2) {
            setFirstId(savedList[0].property.id);
            setSecondId(savedList[1].property.id);
          } else if (savedList.length === 1) {
            setFirstId(savedList[0].property.id);
            setSecondId('');
          } else {
            setFirstId('');
            setSecondId('');
          }
        } else {
          // Fallback: coming from elsewhere or direct access
          if (savedList.length >= 2) {
            setFirstId(savedList[0].property.id);
            setSecondId(savedList[1].property.id);
          } else if (savedList.length === 1) {
            setFirstId(savedList[0].property.id);
            setSecondId('');
          } else if (list.length > 0) {
            setFirstId(list[0].id);
            setSecondId('');
          } else {
            setFirstId('');
            setSecondId('');
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to load properties');
      } finally {
        setLoading(false);
      }
    }
    loadProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  /* ---------- Load full payload for selected “first” property ---------- */
  useEffect(() => {
    /**
     *
     */
    async function fetchFirst() {
      if (firstId) {
        try {
          const res = await ApiService.getProperty(firstId);
          setFirstFull(res.data.property);
          
          // Fetch geocoded facilities for first property
          setFacilitiesLoading(prev => ({ ...prev, first: true }));
          setFacilitiesError(prev => ({ ...prev, first: null }));
          try {
            const facilitiesRes = await ApiService.getNearbyFacilities(firstId);
            const { facilities, publicTransports } = facilitiesRes.data;
            setFirstFacilities(facilities || []);
            setFirstTransports(publicTransports || []);
          } catch (facilitiesErr) {
            console.error('Failed to fetch nearby facilities for first property:', facilitiesErr);
            setFacilitiesError(prev => ({ ...prev, first: 'Failed to load nearby facilities' }));
            setFirstFacilities([]);
            setFirstTransports([]);
          } finally {
            setFacilitiesLoading(prev => ({ ...prev, first: false }));
          }
        } catch {
          setFirstFull(null);
        }
      } else {
        setFirstFull(null);
        setFirstFacilities([]);
        setFirstTransports([]);
      }
    }
    fetchFirst();
  }, [firstId]);

  /* ---------- Load full payload for selected “second” property ---------- */
  useEffect(() => {
    /**
     *
     */
    async function fetchSecond() {
      if (secondId) {
        try {
          const res = await ApiService.getProperty(secondId);
          setSecondFull(res.data.property);
          
          // Fetch geocoded facilities for second property
          setFacilitiesLoading(prev => ({ ...prev, second: true }));
          setFacilitiesError(prev => ({ ...prev, second: null }));
          try {
            const facilitiesRes = await ApiService.getNearbyFacilities(secondId);
            const { facilities, publicTransports } = facilitiesRes.data;
            setSecondFacilities(facilities || []);
            setSecondTransports(publicTransports || []);
          } catch (facilitiesErr) {
            console.error('Failed to fetch nearby facilities for second property:', facilitiesErr);
            setFacilitiesError(prev => ({ ...prev, second: 'Failed to load nearby facilities' }));
            setSecondFacilities([]);
            setSecondTransports([]);
          } finally {
            setFacilitiesLoading(prev => ({ ...prev, second: false }));
          }
        } catch {
          setSecondFull(null);
        }
      } else {
        setSecondFull(null);
        setSecondFacilities([]);
        setSecondTransports([]);
      }
    }
    fetchSecond();
  }, [secondId]);

  /* ---------- Seed notes state from bookmarked items ---------- */
  useEffect(() => {
    if (bookmarked && bookmarked.length > 0) {
      const notesMap = {};
      bookmarked.forEach((item) => {
        if (item.property && item.notes !== undefined) {
          notesMap[item.property.id] = item.notes;
        }
      });
      setNotes(notesMap);
    }
  }, [bookmarked]);

  /* ---------- Debounced save of notes per property ---------- */
  const handleNoteChange = (propertyId, value) => {
    setNotes((prev) => ({ ...prev, [propertyId]: value }));

    // reset pending debounce
    if (debounceTimers.current[propertyId]) {
      clearTimeout(debounceTimers.current[propertyId]);
    }

    // show spinner
    setNotesLoading((prev) => ({ ...prev, [propertyId]: true }));

    // debounce API update
    debounceTimers.current[propertyId] = setTimeout(async () => {
      try {
        await ApiService.updateSavedPropertyNotes(propertyId, value || '');
        setNotesSaved((prev) => ({ ...prev, [propertyId]: true }));

        // auto-hide “Saved ✓” after a moment
        if (savedTimers.current[propertyId]) {
          clearTimeout(savedTimers.current[propertyId]);
        }
        savedTimers.current[propertyId] = setTimeout(() => {
          setNotesSaved((prev) => ({ ...prev, [propertyId]: false }));
        }, 1200);
      } catch (error) {
      } finally {
        setNotesLoading((prev) => ({ ...prev, [propertyId]: false }));
      }
    }, 600);
  };

  /* ---------- Back button respects entry point ---------- */
  const handleBack = () => {
    if (location.state && location.state.from === 'bookmarked') {
      navigate('/bookmarked', { replace: true });
    } else if (propertyId) {
      navigate(`/property/${propertyId}`, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  /* ---------- Loading & error states ---------- */
  if (loading) return <Typography>Loading properties…</Typography>;
  if (error) return <Typography color="error">Error: {error}</Typography>;

  const first = firstFull;
  const second = secondFull;

  /* ---------- Empty-state if user has no bookmarks ---------- */
  if (bookmarked.length === 0) {
    return (
      <div className="container" style={{ paddingTop: 32, paddingBottom: 32 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Button
            startIcon={<ArrowBack />}
            variant="outlined"
            sx={{
              bgcolor: '#4848CC',
              color: 'white',
              textTransform: 'none',
              '&:hover': { bgcolor: '#333' },
            }}
            onClick={handleBack}
          >
            Back
          </Button>
        </Box>
        <Typography
          variant="h4"
          align="center"
          gutterBottom
          sx={{ color: 'var(--font-color-primary)', fontWeight: 700 }}
        >
          Property Comparison
        </Typography>
        <Typography align="center" color="text.secondary" sx={{ mt: 4 }}>
          You have no bookmarked properties to compare. Please bookmark properties first.
        </Typography>
      </div>
    );
  }

  /* ---------- Shared card wrappers for consistent layout ---------- */
  const cardWrapper = {
    border: '1px solid',
    borderColor: 'grey.300',
    borderRadius: 1,
    p: 2,
    boxSizing: 'border-box',
    '& h6': { fontWeight: 'bold' },
  };

  const headerWrapper = {
    p: 2,
    bgcolor: 'grey.50',
    textAlign: 'center',
  };

  const enquireWrapper = {
    p: 2,
    textAlign: 'center',
  };

  /* ---------- Main comparison grid ---------- */
  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 32, maxWidth: '1400px', margin: '0 auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Button
          startIcon={<ArrowBack />}
          variant="outlined"
          sx={{
            bgcolor: '#4848CC',
            color: 'white',
            textTransform: 'none',
            '&:hover': { bgcolor: '#333' },
          }}
          onClick={handleBack}
        >
          Back
        </Button>
      </Box>
      <Typography
        variant="h4"
        align="center"
        gutterBottom
        sx={{ color: 'var(--font-color-primary)', fontWeight: 700 }}
      >
        Property Comparison
      </Typography>
      <Box sx={{ 
        display: 'grid',
        gridTemplateColumns: '400px 400px',
        columnGap: 6,
        justifyContent: 'center',
        mb: 4,
        margin: '0 auto'
      }}>
        <FormControl sx={{ width: '100%', justifySelf: 'end' }}>
          <InputLabel
            id="left-label"
            sx={{
              backgroundColor: 'white',
              px: 1,
              '&.Mui-focused': {
                backgroundColor: 'white',
                px: 1,
              },
            }}
          >
            Select First Property
          </InputLabel>
          <Select
            labelId="left-label"
            value={firstId}
            onChange={(e) => setFirstId(e.target.value)}
            disabled={!!propertyId}
            displayEmpty={!!propertyId}
            label="Select First Property"
            sx={{
              textAlign: 'right',
              '& .MuiSelect-select': {
                textAlign: 'right',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }
            }}
            renderValue={(selected) => {
              if (propertyId && firstFull) {
                // Clean up address format - ensure no ID is appended
                const cleanAddress = String(firstFull.address || '').trim();
                const cleanSuburb = String(firstFull.suburb || '').trim();
                return `${cleanAddress}${cleanSuburb ? ', ' + cleanSuburb : ''}`;
              }
              if (!selected) {
                return 'Select First Property';
              }
              const found = bookmarked.find((p) => p.property.id === selected);
              if (found) {
                const cleanAddress = String(found.property.address || '').trim();
                const cleanSuburb = String(found.property.suburb || '').trim();
                return `${cleanAddress}${cleanSuburb ? ', ' + cleanSuburb : ''}`;
              }
              return '';
            }}
          >
            {propertyId && firstFull ? (
              <MenuItem
                value={firstFull.id}
                disabled
              >
                {(() => {
                  const cleanAddress = String(firstFull.address || '').trim();
                  const cleanSuburb = String(firstFull.suburb || '').trim();
                  return `${cleanAddress}${cleanSuburb ? ', ' + cleanSuburb : ''}`;
                })()}
              </MenuItem>
            ) : (
              bookmarked.map((p) => (
                <MenuItem
                  key={p.property.id}
                  value={p.property.id}
                >
                  {(() => {
                    const cleanAddress = String(p.property.address || '').trim();
                    const cleanSuburb = String(p.property.suburb || '').trim();
                    return `${cleanAddress}${cleanSuburb ? ', ' + cleanSuburb : ''}`;
                  })()}
                </MenuItem>
              ))
            )}
          </Select>
        </FormControl>
        <FormControl sx={{ width: '100%', justifySelf: 'start' }}>
          <InputLabel
            id="second-label"
            sx={{
              backgroundColor: 'white',
              px: 1,
              '&.Mui-focused': {
                backgroundColor: 'white',
                px: 1,
              },
            }}
          >
            Select Second Property
          </InputLabel>
          <Select
            labelId="second-label"
            value={secondId}
            label="Select Second Property"
            onChange={(e) => setSecondId(e.target.value)}
            sx={{
              '& .MuiSelect-select': {
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }
            }}
            renderValue={(selected) => {
              if (!selected) return 'Select Second Property';
              const found = bookmarked.find((p) => p.property.id === selected);
              return found
                ? `${found.property.address}${found.property.suburb ? ', ' + found.property.suburb : ''}`
                : '';
            }}
          >
            {bookmarked.map((p) => (
              <MenuItem
                key={p.property.id}
                value={p.property.id}
              >{`${p.property.address}${p.property.suburb ? ', ' + p.property.suburb : ''}`}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
      {!first && firstId && (
        <Typography color="error" align="center" sx={{ mb: 2 }}>
          First property not found. ID: {firstId}
        </Typography>
      )}
      {!second && secondId && (
        <Typography color="error" align="center" sx={{ mb: 2 }}>
          Second property not found. ID: {secondId}
        </Typography>
      )}
      {first && second && (
        <Box
          component="section"
          sx={{
            display: 'grid',
            gridTemplateColumns: '400px 400px',
            rowGap: 4,
            columnGap: 6,
            justifyContent: 'center',
            margin: '0 auto',
          }}
        >
          <Box sx={{ ...headerWrapper, position: 'relative' }}>
            <IconButton
              onClick={() => handleBookmark(first.id)}
              aria-label={firstBookmarked ? 'Remove bookmark' : 'Add bookmark'}
              sx={{
                position: 'absolute',
                top: 8,
                left: 8,
                color: firstBookmarked ? '#4848CC' : '#666',
                '&:hover': { backgroundColor: 'rgba(72, 72, 204, 0.1)' }
              }}
            >
              {firstBookmarked ? <FaBookmark /> : <FaRegBookmark />}
            </IconButton>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#4848CC', mb: 1 }}>
              ${first.price ? first.price.toLocaleString() : 'Price not available'}
            </Typography>
            <Typography variant="h6" sx={{ color: '#333' }}>
              {first.propertyType 
                ? `${first.propertyType.charAt(0).toUpperCase() + first.propertyType.slice(1)} in ${first.suburb}`
                : `Property in ${first.suburb}`
              }
            </Typography>
          </Box>
          <Box sx={{ ...headerWrapper, position: 'relative' }}>
            <IconButton
              onClick={() => handleBookmark(second.id)}
              aria-label={secondBookmarked ? 'Remove bookmark' : 'Add bookmark'}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                color: secondBookmarked ? '#4848CC' : '#666',
                '&:hover': { backgroundColor: 'rgba(72, 72, 204, 0.1)' }
              }}
            >
              {secondBookmarked ? <FaBookmark /> : <FaRegBookmark />}
            </IconButton>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#4848CC', mb: 1 }}>
              ${second.price ? second.price.toLocaleString() : 'Price not available'}
            </Typography>
            <Typography variant="h6" sx={{ color: '#333' }}>
              {second.propertyType 
                ? `${second.propertyType.charAt(0).toUpperCase() + second.propertyType.slice(1)} in ${second.suburb}`
                : `Property in ${second.suburb}`
              }
            </Typography>
          </Box>

          <Box sx={cardWrapper}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Notes
            </Typography>
            {propertyId === first.id && !firstBookmarked && (
              <Box sx={{ 
                bgcolor: '#fff3cd', 
                border: '1px solid #ffeaa7', 
                borderRadius: 1, 
                p: 1.5, 
                mb: 2 
              }}>
                <Typography variant="body2" sx={{ color: '#856404', fontWeight: 500 }}>
                  This property hasn't been saved to your bookmarks yet. Notes will not be saved until you bookmark this property.
                </Typography>
              </Box>
            )}
            <TextField
              multiline
              minRows={3}
              fullWidth
              value={notes[first.id] || ''}
              onChange={(e) => handleNoteChange(first.id, e.target.value)}
              placeholder={notes[first.id] ? '' : 'Add a note'}
              variant="outlined"
              InputProps={{
                sx: { bgcolor: '#fafbfc', borderRadius: 2 },
                endAdornment: notesLoading[first.id] ? <CircularProgress size={20} /> : null,
              }}
              InputLabelProps={{ shrink: false }}
              sx={{
                mb: 1,
                '& .MuiInputBase-input::placeholder': {
                  color: '#888',
                  opacity: 1,
                  fontStyle: 'italic',
                },
              }}
            />
            {notesSaved[first.id] && (
              <Typography
                sx={{
                  color: 'green',
                  fontWeight: 500,
                  fontSize: 14,
                  mt: 0.5,
                  transition: 'opacity 0.3s',
                }}
              >
                Saved ✓
              </Typography>
            )}
          </Box>
          <Box sx={cardWrapper}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Notes
            </Typography>
            {propertyId === second.id && !secondBookmarked && (
              <Box sx={{ 
                bgcolor: '#fff3cd', 
                border: '1px solid #ffeaa7', 
                borderRadius: 1, 
                p: 1.5, 
                mb: 2 
              }}>
                <Typography variant="body2" sx={{ color: '#856404', fontWeight: 500 }}>
                  This property hasn't been saved to your bookmarks yet. Notes will not be saved until you bookmark this property.
                </Typography>
              </Box>
            )}
            <TextField
              multiline
              minRows={3}
              fullWidth
              value={notes[second.id] || ''}
              onChange={(e) => handleNoteChange(second.id, e.target.value)}
              placeholder={notes[second.id] ? '' : 'Add a note'}
              variant="outlined"
              InputProps={{
                sx: { bgcolor: '#fafbfc', borderRadius: 2 },
                endAdornment: notesLoading[second.id] ? <CircularProgress size={20} /> : null,
              }}
              InputLabelProps={{ shrink: false }}
              sx={{
                mb: 1,
                '& .MuiInputBase-input::placeholder': {
                  color: '#888',
                  opacity: 1,
                  fontStyle: 'italic',
                },
              }}
            />
            {notesSaved[second.id] && (
              <Typography
                sx={{
                  color: 'green',
                  fontWeight: 500,
                  fontSize: 14,
                  mt: 0.5,
                  transition: 'opacity 0.3s',
                }}
              >
                Saved ✓
              </Typography>
            )}
          </Box>
          <Box sx={cardWrapper}>
            <CarouselCard 
              images={first.images && first.images.length > 0 ? first.images : ['https://via.placeholder.com/400x200?text=No+Image']}
              title={first.title || first.address}
            />
          </Box>
          <Box sx={cardWrapper}>
            <CarouselCard 
              images={second.images && second.images.length > 0 ? second.images : ['https://via.placeholder.com/400x200?text=No+Image']}
              title={second.title || second.address}
            />
          </Box>
          <Box sx={cardWrapper}>
            <DescriptionCard description={first.description} />
          </Box>
          <Box sx={cardWrapper}>
            <DescriptionCard description={second.description} />
          </Box>
          <Box sx={cardWrapper}>
            <QuickFactsCard
              bedrooms={first.bedrooms}
              bathrooms={first.bathrooms}
              landSize={first.landSize}
            />
          </Box>
          <Box sx={cardWrapper}>
            <QuickFactsCard
              bedrooms={second.bedrooms}
              bathrooms={second.bathrooms}
              landSize={second.landSize}
            />
          </Box>
          <Box sx={cardWrapper}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Public Transport
            </Typography>
            {facilitiesLoading.first ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">Loading transport...</Typography>
              </Box>
            ) : facilitiesError.first ? (
              <Box sx={{ py: 1 }}>
                <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                  {facilitiesError.first}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Showing default transport options
                </Typography>
              </Box>
            ) : null}
            <TransportTable
              publicTransports={
                firstTransports.length > 0
                  ? firstTransports
                  : (first.publicTransports && first.publicTransports.length > 0
                      ? first.publicTransports
                      : transport)
              }
            />
          </Box>
          <Box sx={cardWrapper}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Public Transport
            </Typography>
            {facilitiesLoading.second ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">Loading transport...</Typography>
              </Box>
            ) : facilitiesError.second ? (
              <Box sx={{ py: 1 }}>
                <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                  {facilitiesError.second}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Showing default transport options
                </Typography>
              </Box>
            ) : null}
            <TransportTable
              publicTransports={
                secondTransports.length > 0
                  ? secondTransports
                  : (second.publicTransports && second.publicTransports.length > 0
                      ? second.publicTransports
                      : transport)
              }
            />
          </Box>
          <Box sx={cardWrapper}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Nearby Facilities
            </Typography>
            {facilitiesLoading.first ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">Loading facilities...</Typography>
              </Box>
            ) : facilitiesError.first ? (
              <Box sx={{ py: 1 }}>
                <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                  {facilitiesError.first}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Showing default facilities
                </Typography>
              </Box>
            ) : null}
            <FacilitiesTable
              facilities={
                firstFacilities.length > 0
                  ? firstFacilities
                  : (first.facilities && first.facilities.length > 0 ? first.facilities : facilities)
              }
            />
          </Box>
          <Box sx={cardWrapper}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Nearby Facilities
            </Typography>
            {facilitiesLoading.second ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">Loading facilities...</Typography>
              </Box>
            ) : facilitiesError.second ? (
              <Box sx={{ py: 1 }}>
                <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                  {facilitiesError.second}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Showing default facilities
                </Typography>
              </Box>
            ) : null}
            <FacilitiesTable
              facilities={
                secondFacilities.length > 0
                  ? secondFacilities
                  : (second.facilities && second.facilities.length > 0 ? second.facilities : facilities)
              }
            />
          </Box>
          <Box sx={cardWrapper}>
            <MapCard 
              embedUrl={first.mapEmbedUrl}
              address={first.address}
              suburb={first.suburb}
              latitude={first.latitude}
              longitude={first.longitude}
            />
          </Box>
          <Box sx={cardWrapper}>
            <MapCard 
              embedUrl={second.mapEmbedUrl}
              address={second.address}
              suburb={second.suburb}
              latitude={second.latitude}
              longitude={second.longitude}
            />
          </Box>
          <Box sx={enquireWrapper}>
            <EnquireCard onEnquire={first.onEnquire} />
          </Box>
          <Box sx={enquireWrapper}>
            <EnquireCard onEnquire={second.onEnquire} />
          </Box>
        </Box>
      )}
    </div>
  );
}
