const express = require('express');
const cookieParser = require('cookie-parser');

const cors = require('cors');

const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const stayRouter = require('./routes/stayRoutes');
const bookingRouter = require('./routes/bookingRoutes');

// Create variable called app to create instance from express to use it 
const app = express(); 

//change json body to JavaScript objectinside req.body
app.use(express.json());

app.use(cors({
  origin: 'http://127.0.0.1:5500', // the frontend runs with Live Server
  credentials: true
}));

app.use(cookieParser());
app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/stays', stayRouter);
app.use('/bookings', bookingRouter);

module.exports = {
  app,
};