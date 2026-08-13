const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../db');

// --- SIGNUP ROUTE ---
// POST /api/auth/signup
// Registers a new user in the system
router.post('/signup', async (req, res) => {
    const { name, email, password } = req.body;

    // Simple validation
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Please enter all fields (name, email, password).' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    try {
        // 1. Check if user already exists in the database
        const [existingUsers] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'User with this email already exists.' });
        }

        // 2. Hash the password with bcrypt (salt rounds = 10)
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // 3. Insert the new user into the database
        const [result] = await db.execute(
            'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
            [name, email, passwordHash]
        );

        // 4. Create session for the newly registered user (auto-login)
        req.session = req.session || {};
        req.session.userId = result.insertId;
        req.session.userName = name;
        req.session.userEmail = email;

        console.log(`User registered successfully: ${name} (${email})`);
        return res.status(201).json({ 
            message: 'User registered and logged in successfully.',
            user: { id: result.insertId, name, email } 
        });

    } catch (err) {
        console.error('Signup error:', err);
        if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT') {
            return res.status(500).json({ error: 'Database connection failed. Please ensure MySQL environment variables (MYSQL_URL or DB_HOST, DB_USER, DB_PASSWORD, DB_DATABASE) are configured in Vercel settings.' });
        }
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'User with this email already exists.' });
        }
        return res.status(500).json({ error: err.message || 'Internal Server Error. Please try again later.' });
    }
});

// --- LOGIN ROUTE ---
// POST /api/auth/login
// Authenticates user and sets session
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    // Simple validation
    if (!email || !password) {
        return res.status(400).json({ error: 'Please enter email and password.' });
    }

    try {
        // 1. Find user by email in the database
        const [users] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        const user = users[0];

        // 2. Compare entered password with hashed password in database
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid email or password.' });
        }

        // 3. Set session variables
        req.session = req.session || {};
        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.userEmail = user.email;

        console.log(`User logged in: ${user.name} (${user.email})`);
        return res.json({
            message: 'Logged in successfully.',
            user: { id: user.id, name: user.name, email: user.email }
        });

    } catch (err) {
        console.error('Login error:', err);
        if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT') {
            return res.status(500).json({ error: 'Database connection failed. Please ensure MySQL environment variables (MYSQL_URL or DB_HOST, DB_USER, DB_PASSWORD, DB_DATABASE) are configured in Vercel settings.' });
        }
        return res.status(500).json({ error: 'Internal Server Error. Please try again later.' });
    }
});

// --- LOGOUT ROUTE ---
// POST /api/auth/logout
// Destroys the current user session
router.post('/logout', (req, res) => {
    const userName = req.session ? req.session.userName : null;
    req.session = null; // Clear cookie session state
    if (userName) {
        console.log(`User logged out: ${userName}`);
    }
    return res.json({ message: 'Logged out successfully.' });
});

// --- GET LOGGED IN USER PROFILE ---
// GET /api/auth/me
// Returns current session profile details if logged in
router.get('/me', (req, res) => {
    if (req.session && req.session.userId) {
        return res.json({
            loggedIn: true,
            user: {
                id: req.session.userId,
                name: req.session.userName,
                email: req.session.userEmail
            }
        });
    } else {
        return res.json({ loggedIn: false });
    }
});

module.exports = router;

