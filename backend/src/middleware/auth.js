const jwt = require('jsonwebtoken');

/**
 * JWT 鉴权中间件
 * 在需要登录的路由前使用：router.get('/xxx', auth, controller)
 */
const auth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ code: 401, message: '未登录，请先登录' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, phone, role }
    next();
  } catch (err) {
    return res.status(401).json({ code: 401, message: 'Token 已过期，请重新登录' });
  }
};

/**
 * 角色权限中间件
 * 用法：router.get('/admin', auth, requireRole('admin'), controller)
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ code: 403, message: '权限不足' });
  }
  next();
};

module.exports = { auth, requireRole };
