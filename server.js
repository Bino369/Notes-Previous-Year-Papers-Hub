const express = require('express');
const cookieSession = require('cookie-session');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure local or Vercel /tmp uploads directory exists
const isVercel = Boolean(process.env.VERCEL);
const uploadsPath = isVercel ? path.join('/tmp', 'uploads') : path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
    try {
        fs.mkdirSync(uploadsPath, { recursive: true });
        console.log(`Created uploads directory at ${uploadsPath}`);
    } catch (err) {
        console.warn('Uploads directory creation notice:', err.message);
    }
}

// --- MIDDLEWARES ---
// Enable trust proxy for Vercel edge reverse proxy (crucial for secure cookies over HTTPS)
app.set('trust proxy', 1);

// Body parsing for JSON and URL-encoded forms
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie Session configuration for stateless Vercel Serverless compatibility
app.use(cookieSession({
    name: 'notes_hub_session',
    keys: [process.env.SESSION_SECRET || 'bca_notes_hub_secret_key_1298'],
    maxAge: 24 * 60 * 60 * 1000, // Session lasts for 1 day
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true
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
    return res.status(500).json({ error: err.message || 'Something went wrong on the server.' });
});

// Start server if executed directly
if (require.main === module || !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`==================================================`);
        console.log(` Notes & Previous Year Papers Hub is running!`);
        console.log(` Server URL: http://localhost:${PORT}`);
        console.log(`==================================================`);
    });
}

// Export Express app for Vercel Serverless Functions
module.exports = app;

