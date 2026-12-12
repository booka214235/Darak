const { db } = require('../db');
const bcrypt = require('bcrypt');
const {
    cleanText,
    validatePassword,
    isValidId
} = require('../utils/validators');

// Update my username or my password 
const updateMyProfile = async (req, res) => {
    const { username, currentPassword, newPassword } = req.body;
    const cleanUsername = cleanText(username);

    if (!cleanUsername && !newPassword) {   //check if the request has at least username or npassword
        return res.status(400).json({
            message: "Please provide at least one field to update."
        });
    }

    try {
        const selectQuery = `SELECT * FROM USERS WHERE ID = ?`;
        const [users] = await db.query(selectQuery, [req.user.id]);

        if (users.length === 0) {                      //check if the user is in the db
            return res.status(404).json({
                message: "User not found"
            });
        }

        const user = users[0];
        let updatedUsername = cleanUsername || user.USERNAME; // || reads from left to right and stops at the first real value 
        let updatedPassword = user.PASSWORD; // keep the password as it was saved in the db

        // to change the password you must type the old one first
        if (newPassword) {                       //Does the newPassword variable actually have a value in it
            const isMatch = await bcrypt.compare(currentPassword || '', user.PASSWORD);

            if (!isMatch) {                                      //check if the typed password is the same as in db
                return res.status(401).json({
                    message: "Current password is wrong"
                });
            }

            const passwordError = validatePassword(newPassword); //check if the new password is valid
            if (passwordError) {
                return res.status(400).json({
                    message: passwordError
                });
            }

            updatedPassword = await bcrypt.hash(newPassword, 12); // update the password and use bvrypt
        }

        const query = `UPDATE USERS SET USERNAME = ?, PASSWORD = ? WHERE ID = ?`; // go to users table Change username and password columns aacording to the id 
        await db.query(query, [updatedUsername, updatedPassword, req.user.id]);

        return res.status(200).json({
            message: "Profile updated successfully",
            data: {
                id: user.ID,
                username: updatedUsername,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Retrieve all users (admin only)
const retrieveAllUsers = async (req, res) => {
    try {
        const query = "SELECT ID, USERNAME, EMAIL, ROLE, IS_ACTIVE, CREATED_AT FROM USERS";
        const [users] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

// Delete a specific user by ID (admin only)
// SOFT DELETE: the user is only marked as not active (IS_ACTIVE = 0), so the bookings stay
const deleteUserById = async (req, res) => {
    const id = Number(req.params.id); //(The URL Path): Used to identify WHICH specific item to act on

    if (!isValidId(id)) {        //It checks if the ID is a whole number bigger than 0 (function in validators)
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    try {
        const query = `UPDATE USERS SET IS_ACTIVE = 0 WHERE ID = ?`; 
        const [result] = await db.query(query, [id]);

        if (result.affectedRows === 0) {   //How many rows in the table actually got changed by my command if zero
            return res.status(404).json({
                message: "User not found"
            });
        }

        // if the user is a host, his stays are not shown anymore
        await db.query("UPDATE STAYS SET IS_ACTIVE = 0 WHERE HOST_ID = ?", [id]);

        return res.status(200).json({
            message: "User deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error",
        });
    }
};

module.exports = {
    updateMyProfile,
    retrieveAllUsers,
    deleteUserById
};