import { Box, Typography } from '@mui/material';

/**
 * DescriptionCard Component
 * -------------------------
 * Displays a titled card containing a textual description of the property.
 *
 * Props:
 *  - description (string): The descriptive text to display.
 * @param root0
 * @param root0.description
 */
export default function DescriptionCard({ description }) {
  return (
    <Box sx={{ bgcolor: 'background.paper', pt: 2, pr: 2, pb: 2, pl: 0, borderRadius: 2 }}>
      <Typography variant="h6" gutterBottom>
        Description
      </Typography>
      <Typography>{description}</Typography>
    </Box>
  );
}
