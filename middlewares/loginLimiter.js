const rateLimit = require('express-rate-limit');

// only 5 login tries in 1 minute from the same IP
// this stops people from guessing passwords (brute force)
const loginLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5, // 5 tries
    message: {
        message: 'Too many login attempts, please try again after 1 minute.'
    }
});

module.exports = loginLimiter;