const express = require('express');
const {
  updateMyProfile,
  retrieveAllUsers,
  deleteUserById
} = require('../controllers/userController');

const { verifyToken, verifyRole } = require('../middlewares/authMiddlewares');

const userRouter = express.Router();

// every user route needs login
userRouter.use(verifyToken);

// My account
userRouter.put('/me', updateMyProfile);   // Update my name or password

// Admin only
userRouter.get('/', verifyRole(['admin']), retrieveAllUsers);         // Get all users
userRouter.delete('/:id', verifyRole(['admin']), deleteUserById);     // Delete a user

module.exports = userRouter; 
