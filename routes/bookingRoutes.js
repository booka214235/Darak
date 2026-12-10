const express = require('express');
const {
    createBooking,
    getMyBookings,
    cancelBooking,
    getHostBookings
} = require('../controllers/bookingController');

const { verifyToken, verifyRole } = require('../middlewares/authMiddlewares');

const bookingRouter = express.Router();

// every booking route needs login
bookingRouter.use(verifyToken);

bookingRouter.post('/', verifyRole(['guest']), createBooking);        // Book a stay
bookingRouter.get('/my', verifyRole(['guest']), getMyBookings);       // My trips
bookingRouter.get('/host', verifyRole(['host']), getHostBookings);    // Bookings on my stays
bookingRouter.delete('/:id', verifyRole(['guest']), cancelBooking);   // Cancel my booking

module.exports = bookingRouter;
