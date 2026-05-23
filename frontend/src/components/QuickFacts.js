import { Box, Typography } from '@mui/material';
import BedIcon from '@mui/icons-material/Bed';
import BathtubIcon from '@mui/icons-material/Bathtub';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LandscapeIcon from '@mui/icons-material/Landscape';
import styles from './QuickFactsCard.module.css';

/**
 * QuickFactsCard
 * --------------
 * Compact summary of key property facts (beds, baths, cars, land size).
 * - Shows icons with labels
 * - Handles missing values gracefully with "-"
 * @param root0
 * @param root0.bedrooms
 * @param root0.bathrooms
 * @param root0.landSize
 * @param root0.carSpaces
 */
export default function QuickFactsCard({ bedrooms, bathrooms, landSize, carSpaces }) {
  // Build the facts list once per render.
  // Each fact has an icon and a label string with basic pluralization.
  const facts = [
    { icon: <BedIcon />, label: `${bedrooms ?? '-'} ${bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}` },
    {
      icon: <BathtubIcon />,
      label: `${bathrooms ?? '-'} ${bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}`,
    },
    {
      icon: <DirectionsCarIcon />,
      label: `${carSpaces ?? '-'} ${carSpaces === 1 ? 'Car Space' : 'Car Spaces'}`,
    },
    { icon: <LandscapeIcon />, label: `${landSize ?? '-'} m²` },
  ];

  return (
    <Box className={styles.card} component="section" aria-label="Property overview quick facts">
      <Typography variant="h6" gutterBottom className={styles.title}>
        Overview
      </Typography>

      <Box className={styles.facts} role="list">
        {facts.map((f, i) => (
          <Box key={i} className={styles.fact} role="listitem">
            <Box className={styles.icon}>{f.icon}</Box>
            <Typography className={styles.label}>{f.label}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
