const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Welcome route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 Welcome to Kharcha App Backend API (PostgreSQL)!'
  });
});

// API Routes
app.use('/api/v1/auth', require('./routes/auth.route'));
app.use('/api/v1/users', require('./routes/user.route'));
app.use('/api/v1/categories', require('./routes/category.route'));
app.use('/api/v1/payment_modes', require('./routes/payment_mode.route'));
app.use('/api/v1/wallet', require('./routes/wallet.route'));
// Removed obsolete expenses route
app.use('/api/v1/dashboard', require('./routes/dashboard.route'));
app.use('/api/v1/reports', require('./routes/report.route'));
app.use('/api/v1/transactions', require('./routes/transaction.route'));
app.use('/api/v1/history', require('./routes/history.route'));
app.use('/api/v1/settings', require('./routes/settings.route'));

// App 2 Routes (v2)
app.use('/api/v2/auth', require('./routes/v2/auth.route'));
app.use('/api/v2/users', require('./routes/v2/user.route'));
app.use('/api/v2/categories', require('./routes/v2/category.route'));
app.use('/api/v2/payment_modes', require('./routes/v2/payment_mode.route'));
app.use('/api/v2/wallet', require('./routes/v2/wallet.route'));
app.use('/api/v2/dashboard', require('./routes/v2/dashboard.route'));
app.use('/api/v2/reports', require('./routes/v2/report.route'));
app.use('/api/v2/transactions', require('./routes/v2/transaction.route'));
app.use('/api/v2/history', require('./routes/v2/history.route'));
app.use('/api/v2/settings', require('./routes/v2/settings.route'));
app.use('/api/v2/budget', require('./routes/v2/budget.route'));
app.use('/api/v2/goal', require('./routes/v2/goal.route'));

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
});

module.exports = app;
