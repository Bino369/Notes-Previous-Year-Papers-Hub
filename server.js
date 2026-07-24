const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure local /uploads directory exists on server startup
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
    console.log('Created local /uploads directory.');
}

// --- MIDDLEWARES ---
// Body parsing for JSON and URL-encoded forms
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'bca_notes_hub_secret_key_1298',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Keep false for local HTTP development
        httpOnly: true, // Prevent client-side JS access to session cookie (security best practice)
        maxAge: 24 * 60 * 60 * 1000 // Session lasts for 1 day
    }
}));

// Serve static frontend files from /public directory
app.use(express.static(path.join(__dirname, 'public')));

// --- ROUTES REGISTRATION ---
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const filesRoutes = require('./routes/files');

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/files', filesRoutes);

// Fallback: If route not found, redirect to home page or show 404
app.get('*', (req, res, next) => {
    // If it's an API request, send JSON error
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API Endpoint not found.' });
    }
    // For other requests, serve index.html or redirect
    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled server error:', err);
    return res.status(500).json({ error: 'Something went wrong on the server.' });
});

// Start the Express server
app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(` Notes & Previous Year Papers Hub is running!`);
    console.log(` Server URL: http://localhost:${PORT}`);
    console.log(` Database: mysql://root@127.0.0.1:3306/notes_hub`);
    console.log(`==================================================`);
});
