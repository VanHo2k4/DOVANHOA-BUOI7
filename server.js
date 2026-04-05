const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const reservationRoutes = require('./routes/reservationRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Auth middleware placeholder
app.use((req, res, next) => {
  // Assume user id is in header 'user-id'
  req.user = req.headers['user-id'];
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  next();
});

// Routes
app.use('/reservations', reservationRoutes);

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/reservationDB', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('Connected to MongoDB');
}).catch(err => {
  console.error('MongoDB connection error:', err);
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});