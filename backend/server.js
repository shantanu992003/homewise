/**
 * Homewise Backend Server Entry Point
 * Configures and starts the Express application server
 * @author Homewise Team
 * @version 1.0.0
 */

require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

/**
 * Start the Express server
 * @listens {number} PORT - Server port from environment or default 5000
 */
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});