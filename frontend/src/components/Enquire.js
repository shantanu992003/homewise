import { Box, Button } from '@mui/material';

/**
 * EnquireCard Component
 * ---------------------
 * Displays a centered "Enquire Now" button for property enquiries.
 *
 * Props:
 *  - onEnquire (function): Callback function triggered when the button is clicked.
 * @param root0
 * @param root0.onEnquire
 */
export default function EnquireCard({ onEnquire }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
      <Button
        variant="contained"
        size="large"
        onClick={onEnquire}
        sx={{ borderRadius: 1, px: 4, textTransform: 'none' }}
      >
        Enquire Now
      </Button>
    </Box>
  );
}
