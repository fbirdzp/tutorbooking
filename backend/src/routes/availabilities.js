const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth, requireRole } = require('../middleware/auth');

// ─── 教师设置可用时段 ─────────────────────────────
router.post('/', auth, requireRole('teacher'), async (req, res) => {
  // slots: [{ date: '2026-04-10', start_time: '09:00', end_time: '10:00' }, ...]
  const { slots } = req.body;

  if (!Array.isArray(slots) || slots.length === 0) {
    return res.status(400).json({ code: 400, message: '时段数据不能为空' });
  }

  try {
    const [teacherRows] = await db.query(
      'SELECT id FROM teachers WHERE user_id = ?', [req.user.id]
    );
    if (teacherRows.length === 0) {
      return res.status(404).json({ code: 404, message: '教师信息不存在' });
    }
    const teacherId = teacherRows[0].id;

    // 批量插入，忽略重复
    const values = slots.map(s => [teacherId, s.date, s.start_time, s.end_time]);
    await db.query(
      'INSERT IGNORE INTO availabilities (teacher_id, date, start_time, end_time) VALUES ?',
      [values]
    );

    res.json({ code: 0, message: `成功设置 ${slots.length} 个时段` });
  } catch (err) {
    console.error('[Set Availability Error]', err);
    res.status(500).json({ code: 500, message: '设置时段失败' });
  }
});

// ─── 教师删除某个时段（未预约的才能删）────────────
router.delete('/:id', auth, requireRole('teacher'), async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.id, a.is_booked, t.user_id
      FROM availabilities a
      JOIN teachers t ON a.teacher_id = t.id
      WHERE a.id = ?
    `, [req.params.id]);

    if (rows.length === 0) return res.status(404).json({ code: 404, message: '时段不存在' });
    if (rows[0].user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作' });
    if (rows[0].is_booked) return res.status(400).json({ code: 400, message: '该时段已被预约，无法删除' });

    await db.query('DELETE FROM availabilities WHERE id = ?', [req.params.id]);
    res.json({ code: 0, message: '时段已删除' });
  } catch (err) {
    res.status(500).json({ code: 500, message: '删除失败' });
  }
});

module.exports = router;
