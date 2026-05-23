import { AppBar, Toolbar, Typography, Button, Box, IconButton } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import BookmarkBorderOutlinedIcon from '@mui/icons-material/BookmarkBorderOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ApiService from '../services/api';
import styles from './Navbar.module.css';
import logo from '../assets/logo.svg';

/**
 * Navbar Component
 *
 * A responsive top navigation bar with:
 * - Logo and site title (links to home page)
 * - Navigation buttons for bookmarks, profile, login/logout
 * - Conditional rendering based on authentication status
 *
 * Props:
 * - isLoggedIn (boolean): Whether the user is logged in.
 * - onAuthChange (function): Callback to update login status after logout.
 * @param root0
 * @param root0.isLoggedIn
 * @param root0.onAuthChange
 */
export default function Navbar({ isLoggedIn, onAuthChange }) {
  const navigate = useNavigate();

  /**
   * Handles user logout:
   * - Calls API service to clear session
   * - Updates auth state
   * - Navigates back to the home page
   */
  const handleLogout = () => {
    ApiService.logout();
    onAuthChange(false);
    navigate('/');
  };

  return (
    <AppBar position="static" elevation={1} className={styles.navbar}>
      <Toolbar className={styles.toolbar}>
        <Box display="flex" alignItems="center" sx={{ flexGrow: 1 }}>
          <img src={logo} alt="Homewise Logo" className={styles.logo} />
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            className={styles.title}
            onClick={() => window.location.pathname === '/' && window.location.reload()}
          >
            Homewise
          </Typography>
        </Box>
        <Box display="flex" alignItems="center" gap={2}>
          {isLoggedIn ? (
            <>
              <IconButton component={RouterLink} to="/bookmarked" className={styles.icon}>
                <BookmarkBorderOutlinedIcon />
              </IconButton>
              <IconButton component={RouterLink} to="/profile" className={styles.icon}>
                <PersonOutlineOutlinedIcon />
              </IconButton>
              <Button onClick={handleLogout} variant="outlined" className={styles.logout}>
                Logout
              </Button>
            </>
          ) : (
            <Button component={RouterLink} to="/login" variant="outlined" className={styles.login}>
              <span className={styles.loginTextFull}>Login or Sign up</span>
              <span className={styles.loginTextShort}>Login</span>
            </Button>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
