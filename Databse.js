const mysql = require('mysql2/promise');

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'transaction_system',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

const initializeDatabase = async () => {
    try {
        const connection = await pool.getConnection();
        
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS transactions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                transaction_id VARCHAR(50) UNIQUE NOT NULL,
                amount DECIMAL(15,2) NOT NULL,
                currency VARCHAR(10) NOT NULL DEFAULT 'USD',
                type ENUM('income', 'expense', 'transfer') NOT NULL,
                category VARCHAR(100) NOT NULL,
                description TEXT,
                status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
                created_by VARCHAR(100) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_type (type),
                INDEX idx_category (category),
                INDEX idx_status (status),
                INDEX idx_created_at (created_at)
            )
        `);

        await connection.execute(`
            CREATE TABLE IF NOT EXISTS transaction_audit (
                id INT AUTO_INCREMENT PRIMARY KEY,
                transaction_id VARCHAR(50) NOT NULL,
                action VARCHAR(50) NOT NULL,
                old_values JSON,
                new_values JSON,
                changed_by VARCHAR(100) NOT NULL,
                changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_transaction_id (transaction_id)
            )
        `);

        console.log('Database tables initialized successfully');
        connection.release();
    } catch (error) {
        console.error('Database initialization failed:', error);
        throw error;
    }
};

module.exports = { pool, initializeDatabase };