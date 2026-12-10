const { db } = require('../db');
const { isValidId, isValidDate } = require('../utils/validators');

// Guest: book a stay
const createBooking = async (req, res) => {
    const { stayId, checkIn, checkOut, guests } = req.body;
    const guestsNumber = Number(guests);

    // 1. check the input
    if (!isValidId(stayId)) {
        return res.status(400).json({
            message: "Invalid stay ID"
        });
    }

    if (!isValidDate(checkIn) || !isValidDate(checkOut)) {
        return res.status(400).json({
            message: "Please choose valid dates"
        });
    }

    // today as text like 2026-12-01 (dates in this format can be compared as text)
    const today = new Date().toISOString().slice(0, 10);

    if (checkIn < today) {
        return res.status(400).json({
            message: "Check-in date can not be in the past"
        });
    }

    if (checkOut <= checkIn) {
        return res.status(400).json({
            message: "Check-out must be after check-in"
        });
    }

    if (!Number.isInteger(guestsNumber) || guestsNumber < 1) {
        return res.status(400).json({
            message: "Number of guests must be at least 1"
        });
    }

    try {
        // 2. find the stay
        const [stays] = await db.query("SELECT * FROM STAYS WHERE ID = ?", [stayId]);

        // only approved stays can be booked (SOFT DELETE: and the stay must be active)
        if (stays.length === 0 || stays[0].STATUS !== 'approved' || !stays[0].IS_ACTIVE) {
            return res.status(404).json({
                message: "Stay not found"
            });
        }

        const stay = stays[0];

        if (guestsNumber > stay.MAX_GUESTS) {
            return res.status(400).json({
                message: "This place allows up to " + stay.MAX_GUESTS + " guests"
            });
        }

        // 3. check availability: is there a booking that overlaps these dates?
        const checkQuery = `SELECT ID FROM BOOKINGS
            WHERE STAY_ID = ? AND CHECK_IN < ? AND CHECK_OUT > ?`;
        const [overlaps] = await db.query(checkQuery, [stayId, checkOut, checkIn]);

        if (overlaps.length > 0) {
            return res.status(409).json({
                message: "Sorry, this place is not available on these dates"
            });
        }

        // 4. calculate the total price on the server (never trust the price from the browser)
        const oneDay = 24 * 60 * 60 * 1000;
        const nights = (new Date(checkOut) - new Date(checkIn)) / oneDay;
        const totalPrice = nights * Number(stay.PRICE_PER_NIGHT);

        // 5. save the booking
        const query = `INSERT INTO BOOKINGS (STAY_ID, GUEST_ID, CHECK_IN, CHECK_OUT, GUESTS, TOTAL_PRICE)
            VALUES (?, ?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [
            stayId,
            req.user.id, // i have the verify token middleware (passes the user to the next function) therefore i can pull the user from the req
            checkIn,
            checkOut,
            guestsNumber,
            totalPrice
        ]);

        return res.status(201).json({
            message: "Booking confirmed",
            data: {
                id: result.insertId,
                nights: nights,
                totalPrice: totalPrice
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Guest: my trips (JOIN to get the stay title and city)
const getMyBookings = async (req, res) => {
    try {
        const query = `SELECT b.ID, b.STAY_ID, b.CHECK_IN, b.CHECK_OUT, b.GUESTS, b.TOTAL_PRICE,
            s.TITLE, s.CITY, s.IMAGE
            FROM BOOKINGS AS b
            INNER JOIN STAYS AS s ON b.STAY_ID = s.ID
            WHERE b.GUEST_ID = ?
            ORDER BY b.CHECK_IN`;
        const [bookings] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            results: bookings.length,
            data: bookings
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Guest: cancel my booking
const cancelBooking = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "Invalid booking ID"
        });
    }

    try {
        // the GUEST_ID check makes sure you can only cancel your own booking
        const query = "DELETE FROM BOOKINGS WHERE ID = ? AND GUEST_ID = ?";
        const [result] = await db.query(query, [id, req.user.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        return res.status(200).json({
            message: "Booking cancelled"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Host: see bookings on my stays (JOIN 3 tables)
const getHostBookings = async (req, res) => {
    try {
        const query = `SELECT b.ID, b.CHECK_IN, b.CHECK_OUT, b.GUESTS, b.TOTAL_PRICE,
            s.TITLE, u.USERNAME AS GUEST_NAME
            FROM BOOKINGS AS b
            INNER JOIN STAYS AS s ON b.STAY_ID = s.ID
            INNER JOIN USERS AS u ON b.GUEST_ID = u.ID
            WHERE s.HOST_ID = ?
            ORDER BY b.CHECK_IN`;
        const [bookings] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            results: bookings.length,
            data: bookings
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    createBooking,
    getMyBookings,
    cancelBooking,
    getHostBookings
};