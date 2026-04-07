const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../../config/database');

// ─── 发送手机验证码（示例：实际需接阿里云SMS）────────
router.post('/send-code', [
  body('phone').matches(/^1[3-9]\d{9}$/).withMessage('手机号格式不正确'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ code: 400, errors: errors.array() });

  const { phone } = req.body;
  // TODO: 集成阿里云SMS，发送6位随机验证码，存入Redis（TTL 5分钟）
  // 开发阶段固定验证码 123456
  console.log(`[SMS] 向 ${phone} 发送验证码（开发模式固定：123456）`);
  res.json({ code: 0, message: '验证码已发送' });
});

// ─── 注册 ─────────────────────────────────────────
router.post('/register', [
  body('phone').matches(/^1[3-9]\d{9}$/).withMessage('手机号格式不正确'),
  body('password').isLength({ min: 6 }).withMessage('密码至少6位'),
  body('name').trim().isLength({ min: 2, max: 20 }).withMessage('姓名2-20个字符'),
  body('role').isIn(['student', 'teacher']).withMessage('角色无效'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ code: 400, errors: errors.array() });

  const { phone, password, name, role } = req.body;

  try {
    // 检查手机号是否已注册
    const [existing] = await db.query('SELECT id FROM users WHERE phone = ?', [phone]);
    if (existing.length > 0) {
      return res.status(400).json({ code: 400, message: '该手机号已注册' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (phone, password, name, role) VALUES (?, ?, ?, ?)',
      [phone, hashedPassword, name, role]
    );

    // 教师注册同时创建教师详情记录（待完善资料）
    if (role === 'teacher') {
      await db.query(
        'INSERT INTO teachers (user_id, subjects, grade_levels, hourly_price) VALUES (?, ?, ?, ?)',
        [result.insertId, '', '', 0]
      );
    }

    const token = jwt.sign(
      { id: result.insertId, phone, role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      code: 0,
      message: '注册成功',
      data: { token, userId: result.insertId, role, name },
    });
  } catch (err) {
    console.error('[Register Error]', err);
    res.status(500).json({ code: 500, message: '注册失败，请稍后重试' });
  }
});

// ─── 登录 ─────────────────────────────────────────
router.post('/login', [
  body('phone').matches(/^1[3-9]\d{9}$/).withMessage('手机号格式不正确'),
  body('password').notEmpty().withMessage('密码不能为空'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ code: 400, errors: errors.array() });

  const { phone, password } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT id, phone, password, name, role, status, avatar FROM users WHERE phone = ?',
      [phone]
    );

    if (rows.length === 0) {
      return res.status(400).json({ code: 400, message: '手机号或密码错误' });
    }

    const user = rows[0];

    if (user.status === 'disabled') {
      return res.status(403).json({ code: 403, message: '账号已被禁用，请联系客服' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ code: 400, message: '手机号或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      code: 0,
      message: '登录成功',
      data: {
        token,
        userId: user.id,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    console.error('[Login Error]', err);
    res.status(500).json({ code: 500, message: '登录失败，请稍后重试' });
  }
});

module.exports = router;
