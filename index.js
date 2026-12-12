const express = require('express');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const cors = require('cors');

const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const stayRouter = require('./routes/stayRoutes');
const bookingRouter = require('./routes/bookingRoutes');

// Create variable called app to create instance from express to use it 
const app = express(); 

// Rate limiting middleware to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  message: { message: 'Too many requests from this IP, please try again later.' }
});

//change json body to JavaScript objectinside req.body
app.use(express.json());
// if no body was sent, use an empty object so destructuring never fails
app.use((req, res, next) => {
  if (!req.body) req.body = {};
  next();
});

app.use(cors({
  origin: 'http://127.0.0.1:5500', // the frontend runs with Live Server
  credentials: true
}));

app.use(cookieParser());
app.use(limiter); // Apply rate limiting to all requests

app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/stays', stayRouter);
app.use('/bookings', bookingRouter);

// unknown route
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// any other error: send a short message, never the error details
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ message: 'Bad request or server error' });
});

module.exports = {
  app,
};