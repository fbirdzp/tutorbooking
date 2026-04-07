const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth, requireRole } = require('../middleware/auth');
const dayjs = require('dayjs');

// 生成订单号
const genBookingNo = () => {
  const date = dayjs().format('YYYYMMDD');
  const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  return `BK${date}${random}`;
};

// ─── 创建预约（学员）────────────────────────────
router.post('/', auth, requireRole('student'), async (req, res) => {
  const { availability_id, subject, grade, requirement } = req.body;

  if (!availability_id || !subject) {
    return res.status(400).json({ code: 400, message: '请选择时段和科目' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 🔒 加行级锁，防止并发双重预订
    const [slots] = await conn.query(
      'SELECT * FROM availabilities WHERE id = ? AND is_booked = 0 FOR UPDATE',
      [availability_id]
    );

    if (slots.length === 0) {
      await conn.rollback();
      return res.status(400).json({ code: 400, message: '该时段已被预约或不存在' });
    }

    const slot = slots[0];

    // 获取教师价格（快照，防止价格变动影响历史订单）
    const [teachers] = await conn.query(
      'SELECT id, hourly_price FROM teachers WHERE id = ?', [slot.teacher_id]
    );
    const lessonPrice = teachers[0].hourly_price;

    // 标记时段为已预约
    await conn.query('UPDATE availabilities SET is_booked = 1 WHERE id = ?', [availability_id]);

    // 创建订单
    const bookingNo = genBookingNo();
    const [result] = await conn.query(`
      INSERT INTO bookings 
        (booking_no, student_id, teacher_id, availability_id, subject, grade, requirement, lesson_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [bookingNo, req.user.id, slot.teacher_id, availability_id, subject, grade, requirement, lessonPrice]);

    await conn.commit();

    res.json({
      code: 0,
      message: '预约成功，请尽快完成支付',
      data: { bookingId: result.insertId, bookingNo, lessonPrice },
    });
  } catch (err) {
    await conn.rollback();
    console.error('[Create Booking Error]', err);
    res.status(500).json({ code: 500, message: '预约失败，请重试' });
  } finally {
    conn.release();
  }
});

// ─── 学员查看自己的预约列表 ──────────────────────
router.get('/my', auth, async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const field = req.user.role === 'teacher' ? 'b.teacher_id' : 'b.student_id';

  // 教师需要查teacher_id对应的id
  let userId = req.user.id;
  let whereExtra = '';
  const params = [];

  if (req.user.role === 'teacher') {
    const [t] = await db.query('SELECT id FROM teachers WHERE user_id = ?', [userId]);
    if (!t.length) return res.json({ code: 0, data: { list: [], total: 0 } });
    params.push(t[0].id);
    whereExtra = 'b.teacher_id = ?';
  } else {
    params.push(userId);
    whereExtra = 'b.student_id = ?';
  }

  if (status) {
    whereExtra += ' AND b.status = ?';
    params.push(status);
  }

  const offset = (Number(page) - 1) * Number(limit);

  try {
    const [rows] = await db.query(`
      SELECT 
        b.id, b.booking_no, b.subject, b.grade,
        b.lesson_price, b.status, b.created_at,
        a.date, a.start_time, a.end_time,
        tu.name as teacher_name, tu.avatar as teacher_avatar,
        su.name as student_name
      FROM bookings b
      JOIN availabilities a ON b.availability_id = a.id
      JOIN teachers t ON b.teacher_id = t.id
      JOIN users tu ON t.user_id = tu.id
      JOIN users su ON b.student_id = su.id
      WHERE ${whereExtra}
      ORDER BY b.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, Number(limit), offset]);

    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM bookings b WHERE ${whereExtra}`,
      params
    );

    res.json({
      code: 0,
      data: { list: rows, total: countResult[0].total },
    });
  } catch (err) {
    console.error('[My Bookings Error]', err);
    res.status(500).json({ code: 500, message: '获取预约列表失败' });
  }
});

// ─── 取消预约（上课前24小时可取消）──────────────
router.post('/:id/cancel', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT b.*, a.date, a.start_time FROM bookings b JOIN availabilities a ON b.availability_id = a.id WHERE b.id = ?',
      [req.params.id]
    );

    if (rows.length === 0) return res.status(404).json({ code: 404, message: '订单不存在' });
    const booking = rows[0];

    // 检查是否是本人订单
    if (booking.student_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }

    // 检查状态
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ code: 400, message: '当前状态无法取消' });
    }

    // 检查时间（上课前24小时内不可取消）
    const lessonTime = dayjs(`${booking.date} ${booking.start_time}`);
    if (lessonTime.diff(dayjs(), 'hour') < 24) {
      return res.status(400).json({ code: 400, message: '上课前24小时内无法取消，请联系客服' });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        'UPDATE bookings SET status = "cancelled", cancel_reason = ? WHERE id = ?',
        [req.body.reason || '学员主动取消', req.params.id]
      );
      // 释放时段
      await conn.query(
        'UPDATE availabilities SET is_booked = 0 WHERE id = ?',
        [booking.availability_id]
      );
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    res.json({ code: 0, message: '取消成功' });
  } catch (err) {
    console.error('[Cancel Booking Error]', err);
    res.status(500).json({ code: 500, message: '取消失败' });
  }
});

module.exports = router;
