import { Box, IconButton, Typography } from '@mui/material';
import { FaBookmark, FaRegBookmark } from 'react-icons/fa';
import styles from './HeaderCard.module.css';

/**
 * HeaderCard Component
 *
 * Displays a property title alongside a bookmark icon.
 * Allows the user to toggle bookmarking status for the current property.
 *
 * Props:
 * - title (string): The property title to display.
 * - isBookmarked (boolean): Whether the property is currently bookmarked.
 * - onBookmark (function): Callback function triggered when the bookmark icon is clicked.
 * @param root0
 * @param root0.title
 * @param root0.isBookmarked
 * @param root0.onBookmark
 */
export default function HeaderCard({ title, isBookmarked, onBookmark }) {
  return (
    <Box className={styles.headerCard}>
      <Typography variant="h6" className={styles.title}>
        {title}
      </Typography>
      <IconButton
        onClick={onBookmark}
        aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
        className={styles.bookmarkButton}
      >
        {isBookmarked ? <FaBookmark /> : <FaRegBookmark />}
      </IconButton>
    </Box>
  );
}
