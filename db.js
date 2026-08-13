const mysql = require('mysql2/promise');

// Build MySQL Connection Pool configuration safely for local or Vercel production
function createDbPool() {
    const connectionUri = process.env.MYSQL_URL || process.env.DATABASE_URL || process.env.MYSQLURL || process.env.MYSQL_PUBLIC_URL;

    if (connectionUri) {
        try {
            const dbUrl = new URL(connectionUri);
            return mysql.createPool({
                host: dbUrl.hostname,
                port: dbUrl.port ? parseInt(dbUrl.port) : 3306,
                user: dbUrl.username,
                password: decodeURIComponent(dbUrl.password),
                database: dbUrl.pathname.replace(/^\//, ''),
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0,
                ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: false }
            });
        } catch (e) {
            console.warn('Using raw database URI string connection:', e.message);
            return mysql.createPool(connectionUri);
        }
    }

    const host = process.env.DB_HOST || '127.0.0.1';
    const isRemote = host !== '127.0.0.1' && host !== 'localhost';

    return mysql.createPool({
        host: host,
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_DATABASE || 'notes_hub',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        ssl: (process.env.DB_SSL === 'true' || isRemote) ? { rejectUnauthorized: false } : undefined
    });
}

const pool = createDbPool();

// Test the database connection and log status
pool.getConnection()
    .then(connection => {
        console.log('Database connected successfully.');
        connection.release();
    })
    .catch(err => {
        console.error('Database connection notice:', err.message);
        if (process.env.VERCEL) {
            console.error('VERCEL DEPLOYMENT WARNING: Ensure MySQL database environment variables (MYSQL_URL or DB_HOST, DB_USER, DB_PASSWORD, DB_DATABASE) are added in your Vercel project settings.');
        }
    });

module.exports = pool;

