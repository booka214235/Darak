const jwt = require('jsonwebtoken');
const { db } = require('../db');

const verifyToken = async (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token){
        return res.status(401).json({
            message: "Authentication required: please log in"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // SOFT DELETE: a deleted (not active) user is stopped here, even with a valid token
        const [users] = await db.query("SELECT IS_ACTIVE FROM USERS WHERE ID = ?", [decoded.id]);
        if (users.length === 0 || !users[0].IS_ACTIVE) {
            return res.status(401).json({
                message: "This account is not active"
            });
        }

        req.user = {
            id: decoded.id,
            role: decoded.role
        }

        next();

    } catch (error){
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

}


// check the role of the user (use it after verifyToken)
// example: verifyRole(['host']) or verifyRole(['host', 'admin'])
const verifyRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.role)){
            return res.status(403).json({
                message: "Access denied: you are not allowed to do this"
            });
        }

        next();
    }
}

module.exports = {
    verifyToken,
    verifyRole
}
