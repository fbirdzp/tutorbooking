const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth } = require('../middleware/auth');

// 提交评价
router.post('/', auth, async (req, res) => {
  const { booking_id, rating, comment, is_anonymous = false } = req.body;
  if (!booking_id || !rating || rating < 1 || rating > 5) {
    return res.status(400).json({ code: 400, message: '评分1-5分' });
  }
  try {
    const [bookings] = await db.query(
      'SELECT * FROM bookings WHERE id = ? AND student_id = ? AND status = "completed"',
      [booking_id, req.user.id]
    );
    if (!bookings.length) return res.status(400).json({ code: 400, message: '订单不存在或未完成' });

    await db.query(
      'INSERT INTO reviews (booking_id, student_id, teacher_id, rating, comment, is_anonymous) VALUES (?, ?, ?, ?, ?, ?)',
      [booking_id, req.user.id, bookings[0].teacher_id, rating, comment, is_anonymous ? 1 : 0]
    );

    // 更新教师平均评分
    await db.query(`
      UPDATE teachers SET rating = (
        SELECT AVG(rating) FROM reviews WHERE teacher_id = ?
      ) WHERE id = ?
    `, [bookings[0].teacher_id, bookings[0].teacher_id]);

    res.json({ code: 0, message: '评价成功' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ code: 400, message: '已评价过该订单' });
    res.status(500).json({ code: 500, message: '提交失败' });
  }
});

module.exports = router;
