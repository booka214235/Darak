const express = require('express');
const {
    registerUser, 
    loginUser,
    logoutUser,
    getMe
} = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddlewares');
const loginLimiter = require('../middlewares/loginLimiter');

const authRouter = express.Router();

// Register a new user
authRouter.post('/register', registerUser);

// Login a user (max 5 tries in 1 minute)
authRouter.post('/login', loginLimiter, loginUser);

// Logout a user
authRouter.post('/logout', logoutUser);

// Get the logged in user (needs the cookie)
authRouter.get('/me', verifyToken, getMe);

module.exports = authRouter;