import {
  Box,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
} from '@mui/material';

/**
 * FacilitiesCard Component
 * ------------------------
 * Displays a list of nearby facilities in a table format.
 *
 * Props:
 *  - facilities (array): Array of facility objects, each with:
 *      - name (string): Name of the facility
 *      - distance (string): Distance to the facility (e.g., '500 m', '1.2 km')
 *
 * Features:
 *  - Renders a title "Nearby Facilities"
 *  - Shows each facility with its distance in a styled Material-UI table
 * @param root0
 * @param root0.facilities
 */
export default function FacilitiesCard({ facilities }) {
  // Ensure facilities is always an array to avoid runtime errors
  const facilitiesList = Array.isArray(facilities) ? facilities : [];
  return (
    <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 2, height: 'fit-content' }}>
      <Typography variant="h6" gutterBottom>
        Nearby Facilities
      </Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Facility</TableCell>
              <TableCell>Distance</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {facilitiesList.map((f, i) => (
              <TableRow key={i}>
                <TableCell>{f.name}</TableCell>
                <TableCell>{f.distance}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
