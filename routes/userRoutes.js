const express = require('express');
const {
  updateMyProfile,
  retrieveAllUsers,
  deleteUserById
} = require('../controllers/userController');

const { verifyToken, verifyRole } = require('../middlewares/authMiddlewares');

const userRouter = express.Router();

// For every single route that comes into this file must be logged in 
userRouter.use(verifyToken);

// My account
userRouter.put('/me', updateMyProfile);   // Update my name or password

// Admin only
userRouter.get('/', verifyRole(['admin']), retrieveAllUsers);         // Get all users  '/' means the root path (/users)
userRouter.delete('/:id', verifyRole(['admin']), deleteUserById);     // Delete a user  ':id' : means a variable(id) users/5

module.exports = userRouter; 
