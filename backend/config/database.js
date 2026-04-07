const mysql = require('mysql2/promise');
require('dotenv').config();

// 创建连接池（比单连接更稳定，适合生产环境）
const pool = mysql.createPool({
  host:     process.env.DB_HOST || '127.0.0.1',
  port:     parseInt(process.env.DB_PORT) || 3306,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,        // 最大连接数
  queueLimit: 0,
  timezone: '+08:00',         // 北京时间
  charset: 'utf8mb4',
  connectTimeout: 10000,
});

// 测试连接
pool.getConnection().then(conn => {
  console.log('✅ MySQL 数据库连接成功');
  conn.release();
}).catch(err => {
  console.error('❌ MySQL 连接失败:', err.message);
  process.exit(1);
});

module.exports = pool;
