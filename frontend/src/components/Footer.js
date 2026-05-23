import { Box, Typography, Button } from '@mui/material';
import styles from './Footer.module.css';

// Navigation links to be displayed in the footer
// Currently pointing to placeholder '/oopsies' paths until actual pages are created
const navigationLinks = [
  { name: 'About', url: '/oopsies' },
  { name: 'Socials', url: '/oopsies' },
  { name: 'Pricing', url: '/oopsies' },
  { name: 'Resources', url: '/oopsies' },
];

/**
 * Footer Component
 * ----------------
 * Displays the website footer with navigation links, copyright,
 * and a legal disclaimer.
 *
 * Features:
 *  - Renders a row of navigation buttons for key pages
 *  - Shows current year dynamically in the copyright
 *  - Displays a general property-related disclaimer
 *
 * Styling:
 *  - Uses `Footer.module.css` for layout and design
 *  - Buttons are styled with MUI's outlined variant
 */
const Footer = () => (
  <Box component="footer" className={styles.footer}>
    <div className="container">
      <Box className={styles.top}>
        <Box className={styles.links}>
          {navigationLinks.map((link) => (
            <Button key={link.name} href={link.url} className={styles.button} variant="outlined">
              {link.name}
            </Button>
          ))}
        </Box>
        <Typography variant="body2" className={styles.copyright}>
          © {new Date().getFullYear()} HomeWise
        </Typography>
      </Box>

      <Typography variant="body2" className={styles.disclaimer}>
        The information on this website is general and doesn't take into account your objectives,
        financial situation or needs. Consider whether it's appropriate for you and seek
        professional advice before making property decisions.
      </Typography>
    </div>
  </Box>
);

export default Footer;
