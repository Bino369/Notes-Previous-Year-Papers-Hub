const mysql = require('mysql2/promise');

// Build MySQL / TiDB Serverless Connection Pool optimized for Vercel production
function createDbPool() {
    const connectionUri = process.env.TIDB_URL || process.env.MYSQL_URL || process.env.DATABASE_URL || process.env.MYSQLURL || process.env.MYSQL_PUBLIC_URL;

    if (connectionUri) {
        const isTiDB = connectionUri.includes('tidbcloud.com');
        try {
            const dbUrl = new URL(connectionUri);
            const targetDb = dbUrl.pathname.replace(/^\//, '');
            return mysql.createPool({
                host: dbUrl.hostname,
                port: dbUrl.port ? parseInt(dbUrl.port) : (isTiDB ? 4000 : 3306),
                user: dbUrl.username,
                password: decodeURIComponent(dbUrl.password),
                database: (targetDb && targetDb !== 'sys') ? targetDb : 'test',
                waitForConnections: true,
                connectionLimit: 5,
                maxIdle: 5,
                idleTimeout: 60000,
                queueLimit: 0,
                enableKeepAlive: true,
                keepAliveInitialDelay: 0,
                ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: false }
            });
        } catch (e) {
            console.warn('Using direct URI string for MySQL/TiDB pool:', e.message);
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

// Automatically verify and create missing tables on connection
async function initDbTables(connection) {
    try {
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL
            )
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS subjects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                semester INT NOT NULL
            )
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS files (
                id INT AUTO_INCREMENT PRIMARY KEY,
                uploaded_by INT NOT NULL,
                subject_id INT NOT NULL,
                type ENUM('Notes', 'Previous Year Paper', 'Assignment') NOT NULL,
                filename VARCHAR(255) NOT NULL,
                filepath VARCHAR(255) NOT NULL,
                upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Check if subjects are populated
        const [rows] = await connection.query('SELECT COUNT(*) AS count FROM subjects');
        if (rows[0].count === 0) {
            await connection.query(`
                INSERT INTO subjects (name, semester) VALUES
                ('Programming in C', 1),
                ('Mathematical Foundation of Computer Science', 1),
                ('Principles of Management', 1),
                ('Technical Communication', 1),
                ('Data Structures using C', 2),
                ('Digital Electronics & Computer Organization', 2),
                ('Discrete Mathematics', 2),
                ('Environmental Studies', 2),
                ('Object Oriented Programming using C++', 3),
                ('Database Management Systems (DBMS)', 3),
                ('Software Engineering', 3),
                ('Computer Architecture', 3),
                ('Java Programming', 4),
                ('Operating Systems', 4),
                ('Computer Networks', 4),
                ('Web Technologies (HTML, CSS, JS)', 4),
                ('Full stack Development', 5),
                ('Cyber security', 5),
                ('Disaster Management', 5),
                ('Introduction to Data Science', 5),
                ('Machine Learning', 5),
                ('Software Development lab', 6),
                ('Generative AI', 6),
                ('Cloud Computing for Data Analytics', 6)
            `);
        }
        console.log('Database tables verified and initialized.');
    } catch (err) {
        console.warn('Table initialization notice:', err.message);
    }
}

// Test the database connection and log status
pool.getConnection()
    .then(async connection => {
        console.log('Database connected successfully.');
        await initDbTables(connection);
        connection.release();
    })
    .catch(err => {
        console.error('Database connection notice:', err.message);
        if (process.env.VERCEL) {
            console.error('VERCEL DEPLOYMENT WARNING: Ensure MySQL database environment variables (MYSQL_URL or DB_HOST, DB_USER, DB_PASSWORD, DB_DATABASE) are added in your Vercel project settings.');
        }
    });

module.exports = pool;


