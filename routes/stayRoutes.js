const express = require('express');
const { 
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
} = require('../controllers/stayController');

const { verifyToken, verifyRole } = require('../middlewares/authMiddlewares');

const stayRouter = express.Router();

// anyone can see the stays (no login needed)
stayRouter.get('/', retrieveAllStays);

// fixed routes must come BEFORE /:id
stayRouter.get('/last-viewed', getLastViewedStay);
stayRouter.delete('/last-viewed', clearLastViewedStay);
stayRouter.get('/my-stays', verifyToken, verifyRole(['host']), getMyStays);
stayRouter.get('/pending', verifyToken, verifyRole(['admin']), getPendingStays);

stayRouter.get('/:id', retrieveStayById);

// only hosts can add or edit stays, hosts and admin can delete
stayRouter.post('/', verifyToken, verifyRole(['host']), createStay);
stayRouter.put('/:id', verifyToken, verifyRole(['host']), updateStay);
stayRouter.delete('/:id', verifyToken, verifyRole(['host', 'admin']), deleteStay);

// only the admin can approve or reject a stay
stayRouter.put('/:id/status', verifyToken, verifyRole(['admin']), updateStayStatus);

module.exports = stayRouter;