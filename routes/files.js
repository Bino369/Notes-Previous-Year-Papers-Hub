const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const db = require('../db');

// Middleware to check if user is logged in
function isAuthenticated(req, res, next) {
    if (req.session && req.session.userId) {
        return next();
    }
    return res.status(401).json({ error: 'Unauthorized. Please login first.' });
}

// --- GET SUBJECTS LIST ---
// GET /api/subjects
// Returns list of subjects, optionally filtered by semester
router.get('/subjects', async (req, res) => {
    const { semester } = req.query;
    try {
        let sql = 'SELECT * FROM subjects';
        let params = [];

        if (semester) {
            sql += ' WHERE semester = ?';
            params.push(parseInt(semester));
        }

        sql += ' ORDER BY name ASC';

        const [subjects] = await db.execute(sql, params);
        return res.json(subjects);
    } catch (err) {
        console.error('Error fetching subjects:', err);
        return res.status(500).json({ error: 'Failed to retrieve subjects.' });
    }
});

// --- BROWSE & SEARCH FILES ---
// GET /api/files
// Fetches all uploaded files with filters for semester, subject, type, and keyword search
router.get('/', isAuthenticated, async (req, res) => {
    const { semester, subject_id, type, query } = req.query;

    try {
        // Base SQL joining files with users (for uploader name) and subjects (for semester/subject details)
        let sql = `
            SELECT 
                f.id, 
                f.filename, 
                f.type, 
                f.upload_date,
                u.name AS uploader_name,
                s.name AS subject_name,
                s.semester
            FROM files f
            JOIN users u ON f.uploaded_by = u.id
            JOIN subjects s ON f.subject_id = s.id
            WHERE 1=1
        `;
        let params = [];

        // Apply semester filter
        if (semester) {
            sql += ' AND s.semester = ?';
            params.push(parseInt(semester));
        }

        // Apply subject filter
        if (subject_id) {
            sql += ' AND f.subject_id = ?';
            params.push(parseInt(subject_id));
        }

        // Apply file type filter (Notes, Paper, Assignment)
        if (type) {
            sql += ' AND f.type = ?';
            params.push(type);
        }

        // Apply keyword search (matches filename or subject name)
        if (query) {
            sql += ' AND (f.filename LIKE ? OR s.name LIKE ?)';
            const searchPattern = `%${query}%`;
            params.push(searchPattern, searchPattern);
        }

        // Order by latest uploaded files first
        sql += ' ORDER BY f.upload_date DESC';

        const [files] = await db.execute(sql, params);
        return res.json(files);
    } catch (err) {
        console.error('Error fetching files:', err);
        return res.status(500).json({ error: 'Failed to retrieve files.' });
    }
});

// --- DOWNLOAD FILE ---
// GET /api/files/download/:id
// Handles the secure download of a file from the server
router.get('/download/:id', isAuthenticated, async (req, res) => {
    const fileId = req.params.id;

    try {
        // Find file metadata in database
        const [files] = await db.execute('SELECT * FROM files WHERE id = ?', [fileId]);
        if (files.length === 0) {
            return res.status(404).json({ error: 'File not found in database.' });
        }

        const file = files[0];
        let resolvedPath = path.resolve(file.filepath);

        // Check if file exists physically on disk with fallback paths for Vercel
        if (!fs.existsSync(resolvedPath)) {
            const filenameOnly = path.basename(file.filepath);
            const tmpPath = path.join('/tmp', 'uploads', filenameOnly);
            const localPath = path.join(__dirname, '../uploads', filenameOnly);

            if (fs.existsSync(tmpPath)) {
                resolvedPath = tmpPath;
            } else if (fs.existsSync(localPath)) {
                resolvedPath = localPath;
            } else {
                console.error(`Physical file not found at: ${resolvedPath}`);
                return res.status(404).json({ error: 'Physical file not found on server.' });
            }
        }

        console.log(`Downloading file: ${file.filename} (Path: ${resolvedPath}) by user ID: ${req.session.userId}`);
        
        // Use res.download to send file as download attachment with original filename
        return res.download(resolvedPath, file.filename, (err) => {
            if (err) {
                console.error('Error during file transmission:', err);
                if (!res.headersSent) {
                    return res.status(500).json({ error: 'Error transmitting file.' });
                }
            }
        });

    } catch (err) {
        console.error('Download error:', err);
        return res.status(500).json({ error: 'Internal Server Error.' });
    }
});

module.exports = router;
