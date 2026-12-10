const bcrypt = require('bcrypt');
const { db } = require('../db');
const dotenv = require('dotenv');
const {
    sanitizeInput,
    cleanText,
    validateRequired,
    validateEmail,
    validatePassword
} = require('../utils/validators');
const signToken = require('../utils/signToken')

dotenv.config();

const registerUser = async (req, res) => {
    const { username, email, password, role } = req.body;

    // 1. Clean input
    const cleanUsername = cleanText(username);
    const cleanEmail = sanitizeInput(email);

    // Do NOT trim or lowercase passwords
    const cleanPassword = password;

    // 2. Check required fields
    const requiredError = validateRequired(
        {
            username: cleanUsername,
            email: cleanEmail,
            password: cleanPassword
        },
        ['username', 'email', 'password']
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    // 3. Validate email
    const emailError = validateEmail(cleanEmail);

    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    // 4. Validate password
    const passwordError = validatePassword(cleanPassword);

    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    // 5. User can only pick guest or host (never admin)
    let userRole = 'guest';
    if (role === 'host') {
        userRole = 'host';
    } else if (role && role !== 'guest') {
        return res.status(400).json({
            message: 'Role must be guest or host'
        });
    }

    // 6. Hash password using bcrypt
    try {
        const hashedPassword = await bcrypt.hash(cleanPassword, 12);

        // 7. Parameterized query
        const query = `
            INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)
        `;

        const [result] = await db.query(query, [
            cleanUsername,
            cleanEmail,
            hashedPassword,
            userRole
        ]);

        // create token
        const token = signToken(result.insertId, userRole);

        // set token in cookie
        res.cookie('jwt', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        return res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: result.insertId,
                username: cleanUsername,
                email: cleanEmail,
                role: userRole
            }
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: 'Registration error'
        });
    }
};


const loginUser = async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || !password) {
        return res.status(400).json({
            message: 'Please provide both email and password.'
        });
    }

    // Parameterized query prevents SQL injection
    const query = `
        SELECT * FROM USERS WHERE EMAIL = ?
    `;

    try {
        const [users] = await db.query(query, [
            cleanEmail
        ]);

        if (users.length === 0) {
            console.log('Failed login for: ' + cleanEmail); // security log
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // Compare entered password with stored hash
        const isMatch = await bcrypt.compare(
            password,
            user.PASSWORD
        );

        if (!isMatch) {
            console.log('Failed login for: ' + cleanEmail); // security log
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // SOFT DELETE: a deleted (not active) account cannot log in
        if (!user.IS_ACTIVE) {
            return res.status(403).json({
                message: 'This account has been deleted.'
            });
        }

        // create token
        const token = signToken(user.ID, user.ROLE);

        // Set token in cookie
        res.cookie('jwt', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        console.log('User logged in: ' + cleanEmail); // security log

        return res.status(200).json({
            message: 'User logged in successfully',
            user: {
                id: user.ID,
                username: user.USERNAME,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Login error'
        });
    }
};


const logoutUser = (req, res) => {
    res.clearCookie('jwt', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: 'User logged out successfully'
    });
}

// Get the logged in user (the frontend uses it to know who is logged in)
const getMe = async (req, res) => {
    try {
        // we never send the password back
        const query = `SELECT ID, USERNAME, EMAIL, ROLE FROM USERS WHERE ID = ?`;
        const [users] = await db.query(query, [req.user.id]);

        if (users.length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            user: users[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getMe
};