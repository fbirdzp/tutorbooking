const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth } = require('../middleware/auth');

// 获取我的通知
router.get('/', auth, async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
    [req.user.id]
  );
  res.json({ code: 0, data: rows });
});

// 标记已读
router.post('/read-all', auth, async (req, res) => {
  await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  res.json({ code: 0, message: 'ok' });
});

module.exports = router;
