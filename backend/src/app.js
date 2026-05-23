const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

// Routes
const authRoutes = require('./routes/auth');
const propertyRoutes = require('./routes/properties');
const userRoutes = require('./routes/users');
const recommendationsRoutes = require('./routes/recommendations');

const app = express();

// Request logging middleware
app.use((req, res, next) => {
  next();
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check with more info
app.get('/api/health', (req, res) => {
  res.json({
    message: 'The HomeWise API is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    status: 'healthy',
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/interactions', require('./routes/interactions'));
app.use('/api/properties', propertyRoutes);
app.use('/api/users', userRoutes);
app.use('/api/saved', require('./routes/saved'));
app.use('/api/search', require('./routes/search'));
app.use('/api/debug', require('./routes/debug'));
app.use('/api/recommendations', recommendationsRoutes);
app.use('/api/suburbs', require('./routes/suburbs'));

// Swagger documentation
const setupSwaggerDocs = require('../swagger');
setupSwaggerDocs(app);

// 404 Error handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Error handling (**do not put any operations under this one**)
app.use(errorHandler);

module.exports = app;
