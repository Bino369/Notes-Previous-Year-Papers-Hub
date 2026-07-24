const mysql = require('mysql2/promise');

// Create a connection pool to the MySQL database
// We use process.env to allow easy customization, but default to our local setup values
const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'notes_hub',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test the database connection and log success/failure
pool.getConnection()
    .then(connection => {
        console.log('Database connected successfully to notes_hub pool.');
        connection.release();
    })
    .catch(err => {
        console.error('Database connection failed:', err.message);
    });

module.exports = pool;
