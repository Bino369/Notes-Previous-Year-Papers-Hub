const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');

const isVercel = Boolean(process.env.VERCEL);
const uploadDir = isVercel ? path.join('/tmp', 'uploads') : path.join(__dirname, '../uploads');

if (!fs.existsSync(uploadDir)) {
    try {
        fs.mkdirSync(uploadDir, { recursive: true });
    } catch (err) {
        console.warn('Upload directory creation notice:', err.message);
    }
}

// Configure Multer Disk Storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Sanitize the original file name and append a unique timestamp to prevent collisions
        const ext = path.extname(file.originalname);
        const originalNameSanitized = path.basename(file.originalname, ext)
            .replace(/[^a-zA-Z0-9]/g, '_'); // Replace non-alphanumeric chars with underscore
        
        const uniqueName = `${originalNameSanitized}-${Date.now()}${ext}`;
        cb(null, uniqueName);
    }
});

// Create Multer upload middleware instance
// Limits file size to 10MB as a safety measure
const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } 
});

// Middleware to protect the upload route
function isAuthenticated(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }
    return res.status(401).json({ error: 'Unauthorized. Please login first to upload files.' });
}

// --- FILE UPLOAD ENDPOINT ---
// POST /api/upload
// Handles file upload, saves metadata to database
router.post('/', isAuthenticated, upload.single('file'), async (req, res) => {
    const { subject_id, type } = req.body;

    // 1. Validate form fields
    if (!subject_id || !type) {
        // If file was uploaded by multer, clean it up before returning error
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ error: 'Please select a subject and a document type.' });
    }

    // 2. Validate file uploaded
    if (!req.file) {
        return res.status(400).json({ error: 'Please choose a file to upload.' });
    }

    const allowedTypes = ['Notes', 'Previous Year Paper', 'Assignment'];
    if (!allowedTypes.includes(type)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: 'Invalid document type selected.' });
    }

    try {
        const uploaderId = req.session.userId;
        const filename = req.file.originalname; // Original filename (for display)
        
        // Save relative path inside project so that it remains portable
        const filepath = path.join('uploads', req.file.filename);

        // 3. Verify subject exists in the database
        const [subjects] = await db.execute('SELECT id FROM subjects WHERE id = ?', [subject_id]);
        if (subjects.length === 0) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'Invalid subject selected.' });
        }

        // 4. Save metadata into the database
        const [result] = await db.execute(
            'INSERT INTO files (uploaded_by, subject_id, type, filename, filepath) VALUES (?, ?, ?, ?, ?)',
            [uploaderId, subject_id, type, filename, filepath]
        );

        console.log(`File uploaded successfully: ${filename} (ID: ${result.insertId}) by User ID: ${uploaderId}`);

        return res.status(201).json({
            message: 'File uploaded and registered successfully.',
            fileId: result.insertId,
            filename: filename
        });

    } catch (err) {
        console.error('File upload database error:', err);
        // Clean up the uploaded file from server disk if database fails
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return res.status(500).json({ error: 'Database transaction failed during upload.' });
    }
});

module.exports = router;
