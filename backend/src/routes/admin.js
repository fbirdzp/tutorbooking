const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth, requireRole } = require('../middleware/auth');

// ─── 教师审核列表 ─────────────────────────────────
router.get('/teachers/pending', auth, requireRole('admin'), async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT t.id, t.subjects, t.grade_levels, t.bio, t.hourly_price, 
             t.cert_images, t.school, t.review_status, t.created_at,
             u.name, u.phone, u.avatar
      FROM teachers t JOIN users u ON t.user_id = u.id
      WHERE t.review_status = 'pending'
      ORDER BY t.created_at ASC
    `);
    res.json({ code: 0, data: rows });
  } catch (err) {
    res.status(500).json({ code: 500, message: '获取失败' });
  }
});

// ─── 审核教师（通过/拒绝）────────────────────────
router.post('/teachers/:id/review', auth, requireRole('admin'), async (req, res) => {
  const { status, reason } = req.body; // status: 'approved' | 'rejected'
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ code: 400, message: '状态无效' });
  }

  try {
    await db.query(
      'UPDATE teachers SET review_status = ? WHERE id = ?',
      [status, req.params.id]
    );
    // TODO: 发短信通知教师审核结果
    res.json({ code: 0, message: `审核${status === 'approved' ? '通过' : '拒绝'}` });
  } catch (err) {
    res.status(500).json({ code: 500, message: '操作失败' });
  }
});

// ─── 数据概览（首页统计）─────────────────────────
router.get('/stats', auth, requireRole('admin'), async (req, res) => {
  try {
    const [[users]]    = await db.query('SELECT COUNT(*) as c FROM users WHERE role = "student"');
    const [[teachers]] = await db.query('SELECT COUNT(*) as c FROM teachers WHERE review_status = "approved"');
    const [[bookings]] = await db.query('SELECT COUNT(*) as c FROM bookings WHERE status != "cancelled"');
    const [[revenue]]  = await db.query('SELECT COALESCE(SUM(amount),0) as c FROM payments WHERE status = "paid"');

    res.json({
      code: 0,
      data: {
        students: users.c,
        teachers: teachers.c,
        bookings: bookings.c,
        revenue: revenue.c,
      },
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: '获取统计数据失败' });
  }
});

module.exports = router;
