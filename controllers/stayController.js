const { db } = require('../db');
const { cleanText, isValidId } = require('../utils/validators');

// Get all approved stays
const retrieveAllStays = async (req, res) => {
    // SOFT DELETE: only active stays (IS_ACTIVE = 1) are shown
    const query = `SELECT s.ID, s.TITLE, s.CITY, s.PRICE_PER_NIGHT, s.MAX_GUESTS, s.IMAGE
        FROM STAYS AS s
        WHERE s.STATUS = 'approved' AND s.IS_ACTIVE = 1
        ORDER BY s.ID DESC`;

    try {
        const [stays] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: stays.length,
            data: stays
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error',
        });
    }
};

// Get one stay with the host name
const retrieveStayById = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "Invalid stay ID"
        });
    }

    try {
        const query = `SELECT s.*, u.USERNAME AS HOST_NAME
            FROM STAYS AS s
            INNER JOIN USERS AS u ON s.HOST_ID = u.ID
            WHERE s.ID = ? AND s.STATUS = 'approved' AND s.IS_ACTIVE = 1`;
        const [stays] = await db.query(query, [id]);

        if (stays.length === 0) {
            return res.status(404).json({
                message: "Stay not found"
            });
        }

        // Remember the last viewed stay
        res.cookie('lastViewedStay', String(id), {
            maxAge: 24 * 60 * 60 * 1000, // 1 day
            httpOnly: true,
            secure: false,
            sameSite: 'lax'
        });

        return res.status(200).json({
            data: stays[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

const getLastViewedStay = async (req, res) => {
    const id = Number(req.cookies.lastViewedStay);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "No valid last viewed stay"
        });
    }

    try {
        const query = "SELECT ID, TITLE, CITY, PRICE_PER_NIGHT, IMAGE FROM STAYS WHERE ID = ? AND STATUS = 'approved' AND IS_ACTIVE = 1";
        const [stays] = await db.query(query, [id]);

        if (stays.length === 0) {
            return res.status(404).json({
                message: "Stay not found"
            });
        }

        return res.status(200).json({
            data: stays[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// remove only the lastViewedStay cookie (the login cookie stays)
const clearLastViewedStay = (req, res) => {
    res.clearCookie('lastViewedStay', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: "Last viewed stay cleared"
    });
};

// Host: get my own stays
const getMyStays = async (req, res) => {
    try {
        const query = "SELECT * FROM STAYS WHERE HOST_ID = ? AND IS_ACTIVE = 1 ORDER BY ID DESC";
        const [stays] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            results: stays.length,
            data: stays
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// check the stay fields (used by create and update)
const checkStayFields = (title, city, price, maxGuests, image) => {
    if (!title || !city || !price || !maxGuests) {
        return "Please provide all required fields";
    }
    if (title.length > 150 || city.length > 100) {
        return "Title or city is too long";
    }
    if (isNaN(price) || price <= 0) {
        return "Price must be a positive number";
    }
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 30) {
        return "Max guests must be a whole number from 1 to 30";
    }
    // the picture must be one of our images or an https link
    if (!image.startsWith('images/') && !image.startsWith('https://')) {
        return "Image must start with images/ or https://";
    }
    return null;
};

// Host: add a new stay
const createStay = async (req, res) => {
    const { title, city, description, price, maxGuests, image } = req.body;

    const cleanTitle = cleanText(title);
    const cleanCity = cleanText(city);
    const cleanDescription = cleanText(description);
    const cleanImage = cleanText(image) || 'images/default.svg';
    const priceNumber = Number(price);
    const guestsNumber = Number(maxGuests);

    const fieldError = checkStayFields(cleanTitle, cleanCity, priceNumber, guestsNumber, cleanImage);
    if (fieldError) {
        return res.status(400).json({
            message: fieldError
        });
    }

    try {
        // the host id comes from the token, not from the user
        const query = `INSERT INTO STAYS (HOST_ID, TITLE, CITY, DESCRIPTION, PRICE_PER_NIGHT, MAX_GUESTS, IMAGE)
            VALUES (?, ?, ?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [
            req.user.id,
            cleanTitle,
            cleanCity,
            cleanDescription,
            priceNumber,
            guestsNumber,
            cleanImage
        ]);

        return res.status(201).json({
            message: "Stay created. It will show after the admin approves it",
            data: { id: result.insertId }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Host: update my own stay (the admin cannot edit stays)
const updateStay = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "Invalid stay ID"
        });
    }

    try {
        const [stays] = await db.query("SELECT * FROM STAYS WHERE ID = ? AND IS_ACTIVE = 1", [id]);

        if (stays.length === 0) {
            return res.status(404).json({
                message: "Stay not found"
            });
        }

        const stay = stays[0];

        // a host can only edit his own stay
        if (stay.HOST_ID !== req.user.id) {
            return res.status(403).json({
                message: "You can only edit your own stays"
            });
        }

        const { title, city, description, price, maxGuests, image } = req.body;

        // keep the old value if a field is empty (partial update)
        const newTitle = cleanText(title) || stay.TITLE;
        const newCity = cleanText(city) || stay.CITY;
        const newDescription = cleanText(description) || stay.DESCRIPTION;
        const newImage = cleanText(image) || stay.IMAGE;
        const newPrice = price ? Number(price) : Number(stay.PRICE_PER_NIGHT);
        const newGuests = maxGuests ? Number(maxGuests) : stay.MAX_GUESTS;

        const fieldError = checkStayFields(newTitle, newCity, newPrice, newGuests, newImage);
        if (fieldError) {
            return res.status(400).json({
                message: fieldError
            });
        }

        // after an edit the admin must approve the stay again
        const query = `UPDATE STAYS
            SET TITLE = ?, CITY = ?, DESCRIPTION = ?, PRICE_PER_NIGHT = ?, MAX_GUESTS = ?, IMAGE = ?, STATUS = 'pending'
            WHERE ID = ?`;
        await db.query(query, [newTitle, newCity, newDescription, newPrice, newGuests, newImage, id]);

        return res.status(200).json({
            message: "Stay updated. The admin must approve it again"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Host: delete my stay (admin can delete any stay)
const deleteStay = async (req, res) => {
    const id = Number(req.params.id);

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "Invalid stay ID"
        });
    }

    try {
        const [stays] = await db.query("SELECT HOST_ID FROM STAYS WHERE ID = ? AND IS_ACTIVE = 1", [id]);

        if (stays.length === 0) {
            return res.status(404).json({
                message: "Stay not found"
            });
        }

        if (req.user.role !== 'admin' && stays[0].HOST_ID !== req.user.id) {
            return res.status(403).json({
                message: "You can only delete your own stays"
            });
        }

        // SOFT DELETE: the stay is only marked as not active, so its bookings and reviews stay
        await db.query("UPDATE STAYS SET IS_ACTIVE = 0 WHERE ID = ?", [id]);

        return res.status(200).json({
            message: "Stay deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: get the stays that wait for approval
const getPendingStays = async (req, res) => {
    try {
        const query = `SELECT s.ID, s.TITLE, s.CITY, s.PRICE_PER_NIGHT, s.MAX_GUESTS, u.USERNAME AS HOST_NAME
            FROM STAYS AS s
            INNER JOIN USERS AS u ON s.HOST_ID = u.ID
            WHERE s.STATUS = 'pending' AND s.IS_ACTIVE = 1
            ORDER BY s.ID`;
        const [stays] = await db.query(query);

        return res.status(200).json({
            results: stays.length,
            data: stays
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: approve or reject a stay
const updateStayStatus = async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "Invalid stay ID"
        });
    }

    if (status !== 'approved' && status !== 'rejected') {
        return res.status(400).json({
            message: "Status must be approved or rejected"
        });
    }

    try {
        const query = "UPDATE STAYS SET STATUS = ? WHERE ID = ? AND IS_ACTIVE = 1";
        const [result] = await db.query(query, [status, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Stay not found"
            });
        }

        return res.status(200).json({
            message: "Stay " + status
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveAllStays,
    retrieveStayById,
    getLastViewedStay,
    clearLastViewedStay,
    getMyStays,
    createStay,
    updateStay,
    deleteStay,
    getPendingStays,
    updateStayStatus
};