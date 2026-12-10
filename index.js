const express = require('express');
const cookieParser = require('cookie-parser');

const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const stayRouter = require('./routes/stayRoutes');
const bookingRouter = require('./routes/bookingRoutes');

// Create an instance of the Express application
const app = express(); 

// Use middleware to parse JSON data from request bodies
app.use(express.json());
app.use(cookieParser());
app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/stays', stayRouter);
app.use('/bookings', bookingRouter);

module.exports = {
  app,
};