import React from 'react';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { useNavigate } from 'react-router-dom';

import BedIcon from '@mui/icons-material/Bed';
import BathtubIcon from '@mui/icons-material/Bathtub';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import NotesIcon from '@mui/icons-material/Notes';
import LandscapeIcon from '@mui/icons-material/Landscape';
import { useBookmarks } from '../context/BookmarkContext';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from '@mui/material';

import styles from './PropertyCard.module.css';

/**
 * PropertyCard component
 * Displays property details with image, price, features, bookmark button, and optional notes.
 * @param root0
 * @param root0.id
 * @param root0.images
 * @param root0.price
 * @param root0.address
 * @param root0.suburb
 * @param root0.postcode
 * @param root0.bedrooms
 * @param root0.bathrooms
 * @param root0.carSpaces
 * @param root0.landSize
 * @param root0.onClick
 * @param root0.explanations
 * @param root0.showNotesButton
 * @param root0.notes
 * @param root0.onNotesUpdate
 * @param root0.isLoggedIn
 */
const PropertyCard = ({
  id,
  images,
  price,
  address,
  suburb,
  postcode,
  bedrooms,
  bathrooms,
  carSpaces,
  landSize,
  onClick,
  explanations = [],
  showNotesButton = false,
  notes = '',
  onNotesUpdate,
  isLoggedIn = false,
}) => {
  const navigate = useNavigate();
  const { isBookmarked: checkIsBookmarked, addBookmark, removeBookmark } = useBookmarks();

  // State for notes dialog
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [tempNotes, setTempNotes] = useState(notes || '');

  // State for bookmark status
  const [bookmarkedStatus, setBookmarkedStatus] = useState(false);

  /** On mount/update: check if property is bookmarked */
  useEffect(() => {
    setBookmarkedStatus(checkIsBookmarked(id));
  }, [checkIsBookmarked, id]);

  /** Handle card click → navigate to property details */
  const handleCardClick = () => {
    if (onClick) onClick(id);
    navigate(`/property/${id}`);
  };

  /**
   * Handle bookmark icon click
   * @param e
   */
  const handleBookmarkClick = (e) => {
    e.stopPropagation();
    if (!isLoggedIn) {
      // Redirect to login if not logged in
      navigate('/login', { state: { from: `/property/${id}` } });
      return;
    }
    if (bookmarkedStatus) {
      removeBookmark(id);
      setBookmarkedStatus(false);
    } else {
      addBookmark({
        id,
        imageUrl: images?.[0] || 'https://via.placeholder.com/400x200?text=No+Image',
        price,
        address,
        suburb,
        postcode,
        bedrooms,
        bathrooms,
        carSpaces,
        landSize,
        explanations,
      });
      setBookmarkedStatus(true);
    }
  };

  /** Prepare explanation sentence */
  const phrases = explanations.map((s) =>
    s.replace(/^This property is\s*/i, '').replace(/^You asked to\s*/i, '')
  );

  let sentence = '';
  if (phrases.length === 0) sentence = `This property is popular`;
  else if (phrases.length === 1) sentence = `This property is ${phrases[0]}`;
  else if (phrases.length === 2)
    sentence = `This property is ${phrases[0]}`; // and ${phrases[1]}`;
  else if (phrases.length >= 3) sentence = `This property is ${phrases[0]}`; //, ${phrases[1]}, and is ${phrases[2]}`;

  sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);

  /**
   * Handle opening notes dialog
   * @param e
   */
  const handleNotesClick = (e) => {
    e.stopPropagation();
    setTempNotes(notes || '');
    setNotesDialogOpen(true);
  };

  /** Save notes */
  const handleNotesSave = async () => {
    if (onNotesUpdate) {
      await onNotesUpdate(id, tempNotes);
    }
    setNotesDialogOpen(false);
  };

  /** Cancel notes edit */
  const handleNotesCancel = () => {
    setTempNotes(notes || '');
    setNotesDialogOpen(false);
  };

  // Full property title for display
  const propertyTitle = `${address}, ${suburb}`;

  return (
    <Card onClick={handleCardClick} className={styles.card}>
      {/* IMAGE */}
      <Box className={styles.imageContainer}>
        <CardMedia
          component="img"
          image={images?.[0] || 'https://via.placeholder.com/400x200?text=No+Image'}
          alt={`Photo of ${address}`}
          className={styles.propertyImage}
        />
        {/* HOVER TITLE OVERLAY */}
        <Box className={styles.titleOverlay}>
          <Typography variant="h6" className={styles.hoverTitle}>
            {propertyTitle}
          </Typography>
        </Box>
      </Box>

      {/* INFO */}
      <Box className={styles.infoContainer}>
        {/* PRICE & BOOKMARK & NOTES */}
        <Box className={styles.priceBox}>
          <Box className={styles.priceTextContainer}>
            <Typography component="span" className={styles.priceText}>
              ${typeof price === 'number' ? price.toLocaleString() : price}
            </Typography>
          </Box>

          <Box className={styles.actionButtons}>
            {showNotesButton && (
              <IconButton
                size="small"
                onClick={handleNotesClick}
                aria-label="Edit notes"
                className={styles.notesButton}
                title={notes ? 'Has notes' : 'Add notes'}
              >
                <NotesIcon style={{ color: notes ? '#4848CC' : '#757575' }} />
              </IconButton>
            )}
            <IconButton
              size="small"
              onClick={handleBookmarkClick}
              aria-label={bookmarkedStatus ? 'Remove bookmark' : 'Add bookmark'}
              className={styles.bookmarkButton}
            >
              {bookmarkedStatus ? <BookmarkIcon /> : <BookmarkBorderIcon />}
            </IconButton>
          </Box>
        </Box>

        {/* ADDRESS */}
        <Box className={styles.location}>
          <Typography variant="body1" className={styles.addressText}>
            {address}
          </Typography>
          <Typography variant="body1" className={styles.suburbPostcode}>
            {suburb} {postcode} NSW
          </Typography>
        </Box>

        {/* DETAILS */}
        <Box className={styles.details}>
          <Box className={styles.detailItem}>
            <Typography variant="body2" className={styles.detailText}>
              {bedrooms ? bedrooms : '-'}
            </Typography>
            <BedIcon fontSize="small" className={styles.detailItemIcon} />
          </Box>
          <Box className={styles.detailItem}>
            <Typography variant="body2" className={styles.detailText}>
              {bathrooms ? bathrooms : '-'}
            </Typography>
            <BathtubIcon fontSize="small" className={styles.detailItemIcon} />
          </Box>
          <Box className={styles.detailItem}>
            <Typography variant="body2" className={styles.detailText}>
              {carSpaces ? carSpaces : '-'}
            </Typography>
            <DirectionsCarIcon fontSize="small" className={styles.detailItemIcon} />
          </Box>
          <Box className={styles.detailItem}>
            <Typography variant="body2" className={styles.detailText}>
              {landSize ? `${Math.floor(landSize)} m²` : '-'}
            </Typography>
            <LandscapeIcon fontSize="small" className={styles.detailItemIcon} />
          </Box>
        </Box>

        {explanations.length > 0 && (
          <Box className={styles.explanationList}>
            {sentence && (
              <Typography variant="body2" color="text.secondary" className={styles.explanations}>
                {sentence}
              </Typography>
            )}
          </Box>
        )}
      </Box>
      {/* Notes Dialog */}
      <Dialog
        open={notesDialogOpen}
        onClose={handleNotesCancel}
        maxWidth="sm"
        fullWidth
        onClick={(e) => e.stopPropagation()}
      >
        <DialogTitle>Property Notes</DialogTitle>
        <DialogContent>
          <TextField
            multiline
            rows={4}
            fullWidth
            value={tempNotes}
            onChange={(e) => setTempNotes(e.target.value)}
            placeholder="Add your notes about this property..."
            variant="outlined"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleNotesCancel}>Cancel</Button>
          <Button onClick={handleNotesSave} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default PropertyCard;
