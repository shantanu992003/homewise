import { Box, Typography } from '@mui/material';

/**
 * MapCard Component
 *
 * Displays a location map for a property using a Google Maps iframe embed.
 *
 * Props:
 * - embedUrl (string|null): A custom Google Maps embed URL.
 *   - If provided, the iframe will use this URL.
 *   - If not provided, a default map centered on UNSW Sydney will be shown.
 * @param root0
 * @param root0.embedUrl
 */
export default function MapCard({ embedUrl }) {
  return (
    <Box sx={{ bgcolor: 'background.paper', p: 2, ml: 0, borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>
        Location Map
      </Typography>
      <Box
        component="iframe"
        title="Property Location"
        src={
          embedUrl ||
          'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6621.848666172192!2d151.2286925756395!3d-33.91734697320808!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6b12b18b0302c1a7%3A0x1d017d69037a07a0!2sUNSW%20Sydney!5e0!3m2!1sen!2sau!4v1751015739556!5m2!1sen!2sau'
        }
        width="100%"
        height={300}
        sx={{ border: 0, borderRadius: 1 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </Box>
  );
}