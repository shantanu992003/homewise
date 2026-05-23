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
import styles from './TransportCard.module.css';

/**
 * TransportCard
 * ----------------
 * Displays a small, bordered table listing nearby public transport options.
 * Expects `publicTransports` to be an array of objects like:
 *   [{ name: 'Train Station', distance: '1.2 km' }, ...]
 * @param root0
 * @param root0.publicTransports
 */
export default function TransportCard({ publicTransports }) {
  const transports = Array.isArray(publicTransports) ? publicTransports : [];

  return (
    <Box sx={{ bgcolor: 'background.paper', p: 2, borderRadius: 2, height: 'fit-content' }}>
      {/* Section title */}
      <Typography variant="h6" gutterBottom>
        Nearest Public Transport
      </Typography>

      {/* Outlined table container to match the app's card style */}
      <TableContainer component={Paper} variant="outlined" className={styles.tableContainer}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell className={styles.th}>Transport</TableCell>
              <TableCell className={styles.th}>Distance</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {transports.map((pt, i) => (
              <TableRow key={i} hover>
                <TableCell className={styles.td}>{pt.name}</TableCell>
                <TableCell className={styles.td}>{pt.distance}</TableCell>
              </TableRow>
            ))}

            {transports.length === 0 && (
              <TableRow>
                <TableCell colSpan={2} className={styles.empty}>
                  No nearby public transport found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
