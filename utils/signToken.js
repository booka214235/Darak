//take a user's ID and role, and turn it into a secure, tamper-proof JWT (JSON Web Token).
const jwt = require('jsonwebtoken'); // NOT encrypted JSON object that acts as a ticket wristband
const dotenv = require('dotenv');
dotenv.config();

// sign the token 
const signToken = (id, role) =>{
    return jwt.sign({id, role}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    })
}

module.exports = signToken