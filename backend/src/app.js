const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── 安全中间件 ───────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://yourdomain.com', 'https://www.yourdomain.com']
    : '*',
  credentials: true,
}));

// 限流：每IP每15分钟最多100次请求
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { code: 429, message: '请求过于频繁，请稍后再试' },
});
app.use('/api/', limiter);

// ─── 请求体解析 ───────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── 静态文件（上传的图片）────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ─── 路由注册 ─────────────────────────────────────
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/users',        require('./routes/users'));
app.use('/api/teachers',     require('./routes/teachers'));
app.use('/api/availabilities', require('./routes/availabilities'));
app.use('/api/bookings',     require('./routes/bookings'));
app.use('/api/payment',      require('./routes/payment'));
app.use('/api/reviews',      require('./routes/reviews'));
app.use('/api/admin',        require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));

// ─── 健康检查 ─────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ─── 404 处理 ─────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ code: 404, message: '接口不存在' });
});

// ─── 全局错误处理 ─────────────────────────────────
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}`, err);
  const status = err.status || 500;
  res.status(status).json({
    code: status,
    message: process.env.NODE_ENV === 'production'
      ? '服务器内部错误'
      : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 API 服务启动: http://localhost:${PORT}`);
  console.log(`📅 环境: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
