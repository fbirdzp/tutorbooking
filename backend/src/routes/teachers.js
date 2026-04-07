const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth } = require('../middleware/auth');

// ─── 获取教师列表（学员端：筛选+分页）───────────────
router.get('/', async (req, res) => {
  const {
    subject,      // 科目筛选
    grade,        // 年级筛选
    min_price,    // 最低价格
    max_price,    // 最高价格
    sort = 'rating', // 排序：rating / price_asc / price_desc
    page = 1,
    limit = 12,
  } = req.query;

  try {
    let where = ['t.review_status = "approved"', 'u.status = "active"'];
    const params = [];

    if (subject) {
      where.push('FIND_IN_SET(?, t.subjects)');
      params.push(subject);
    }
    if (grade) {
      where.push('FIND_IN_SET(?, t.grade_levels)');
      params.push(grade);
    }
    if (min_price) {
      where.push('t.hourly_price >= ?');
      params.push(Number(min_price));
    }
    if (max_price) {
      where.push('t.hourly_price <= ?');
      params.push(Number(max_price));
    }

    const orderMap = {
      rating: 't.rating DESC',
      price_asc: 't.hourly_price ASC',
      price_desc: 't.hourly_price DESC',
      lessons: 't.total_lessons DESC',
    };
    const orderBy = orderMap[sort] || 't.rating DESC';

    const offset = (Number(page) - 1) * Number(limit);

    const sql = `
      SELECT 
        t.id, u.name, u.avatar,
        t.subjects, t.grade_levels, t.bio,
        t.experience, t.hourly_price, t.school,
        t.rating, t.total_lessons
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE ${where.join(' AND ')}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;
    params.push(Number(limit), offset);

    const [rows] = await db.query(sql, params);

    // 获取总数
    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM teachers t JOIN users u ON t.user_id = u.id WHERE ${where.join(' AND ')}`,
      params.slice(0, -2)
    );

    res.json({
      code: 0,
      data: {
        list: rows,
        total: countResult[0].total,
        page: Number(page),
        limit: Number(limit),
      },
    });
  } catch (err) {
    console.error('[Teachers List Error]', err);
    res.status(500).json({ code: 500, message: '获取教师列表失败' });
  }
});

// ─── 获取教师详情（含近7天可用时段）────────────────
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        t.id, u.name, u.avatar, u.phone,
        t.subjects, t.grade_levels, t.bio,
        t.experience, t.hourly_price, t.school,
        t.cert_images, t.rating, t.total_lessons
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = ? AND t.review_status = 'approved'
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ code: 404, message: '教师不存在' });
    }

    // 查询近30天可用时段
    const [slots] = await db.query(`
      SELECT id, date, start_time, end_time, is_booked
      FROM availabilities
      WHERE teacher_id = ? AND date >= CURDATE() AND date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      ORDER BY date, start_time
    `, [req.params.id]);

    // 查询近10条评价
    const [reviews] = await db.query(`
      SELECT r.rating, r.comment, r.created_at, r.is_anonymous,
             IF(r.is_anonymous, '匿名学员', u.name) as student_name
      FROM reviews r
      JOIN bookings b ON r.booking_id = b.id
      JOIN users u ON r.student_id = u.id
      WHERE r.teacher_id = ?
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [req.params.id]);

    const teacher = rows[0];
    teacher.cert_images = teacher.cert_images ? JSON.parse(teacher.cert_images) : [];

    res.json({
      code: 0,
      data: { teacher, slots, reviews },
    });
  } catch (err) {
    console.error('[Teacher Detail Error]', err);
    res.status(500).json({ code: 500, message: '获取教师详情失败' });
  }
});

// ─── 教师更新自己的资料 ───────────────────────────
router.put('/profile', auth, async (req, res) => {
  const { subjects, grade_levels, bio, experience, hourly_price, school } = req.body;

  try {
    const [teacherRows] = await db.query(
      'SELECT id FROM teachers WHERE user_id = ?', [req.user.id]
    );
    if (teacherRows.length === 0) {
      return res.status(404).json({ code: 404, message: '教师信息不存在' });
    }

    await db.query(`
      UPDATE teachers SET 
        subjects = ?, grade_levels = ?, bio = ?,
        experience = ?, hourly_price = ?, school = ?
      WHERE user_id = ?
    `, [subjects, grade_levels, bio, experience, hourly_price, school, req.user.id]);

    res.json({ code: 0, message: '资料更新成功' });
  } catch (err) {
    console.error('[Update Teacher Profile Error]', err);
    res.status(500).json({ code: 500, message: '更新失败' });
  }
});

module.exports = router;
