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

//creates the sign up function. It waits for bcrypt and the database. Express gives it req and res
const registerUser = async (req, res) => {
    const { username, email, password, role } = req.body; //If one is missing, it is undefined

    // 1. Clean input
    const cleanUsername = cleanText(username); //removes spaces at the start and end 
    const cleanEmail = sanitizeInput(email); //removes spaces AND makes it lower case to count both as same email

    // keeps the password exactly as typed
    const cleanPassword = password;

    // 2. Check required fields from validators.js 
    const requiredError = validateRequired(
        {
            username: cleanUsername,    
            email: cleanEmail,
            password: cleanPassword
        },
        ['username', 'email', 'password']
    );

    // if requiredError is true then give that error with this message 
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

    // 5. If the user asked to be a host, let them. But if they try to register as smth else (admin) block them
    let userRole = 'guest';
    if (role === 'host') {
        userRole = 'host';
    } else if (role && role !== 'guest') {  //check if the role is not undifined and smth else 
        return res.status(400).json({
            message: 'Role must be guest or host'
        });
    } 

    // 6. Hash password using bcrypt to hash password 2^12 times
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
        const token = signToken(result.insertId, userRole); //after putting the data in the db, it gives id

        // set token in the browser in a cookie called jwt with the following options
        res.cookie('jwt', token, {
            httpOnly: true, //js files cannot read the token so no xss will happen
            secure: false,
            sameSite: 'lax', //means other websites cannot send this cookie in hidden requests 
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
        if (error.code === 'ER_DUP_ENTRY') { //in db.js there is a command for duplicated email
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
    `; // select all from users table whose email = ? (placeholder)

    try {
        const [users] = await db.query(query, [ //searching of the cleanEmail of the user req in the db 
            cleanEmail
        ]);

        if (users.length === 0) {                 // searchin if the email exists
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0]; //Take the first person out of the users list so user is just a single object

        // Compare entered password with stored hash
        const isMatch = await bcrypt.compare(
            password,
            user.PASSWORD
        );

        if (!isMatch) {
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
    res.clearCookie('jwt', {      //To delete a cookie, the browser requires you to provide the exact same settings you used to create it.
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