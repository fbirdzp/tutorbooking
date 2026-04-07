const express = require('express');
const router = express.Router();
const db = require('../../config/database');
const { auth } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// ─── 创建支付订单（统一下单）──────────────────────
router.post('/create', auth, async (req, res) => {
  const { booking_id, method } = req.body; // method: 'wechat' | 'alipay'

  if (!['wechat', 'alipay'].includes(method)) {
    return res.status(400).json({ code: 400, message: '支付方式无效' });
  }

  try {
    // 获取订单
    const [bookings] = await db.query(
      'SELECT * FROM bookings WHERE id = ? AND student_id = ? AND status = "pending"',
      [booking_id, req.user.id]
    );
    if (!bookings.length) {
      return res.status(400).json({ code: 400, message: '订单不存在或已支付' });
    }
    const booking = bookings[0];

    // 检查是否已有未支付的支付记录
    const [existPay] = await db.query(
      'SELECT id, out_trade_no FROM payments WHERE booking_id = ? AND status = "pending"',
      [booking_id]
    );

    let outTradeNo;
    if (existPay.length > 0) {
      outTradeNo = existPay[0].out_trade_no;
    } else {
      outTradeNo = uuidv4().replace(/-/g, '');
      await db.query(
        'INSERT INTO payments (booking_id, out_trade_no, amount, method) VALUES (?, ?, ?, ?)',
        [booking_id, outTradeNo, booking.lesson_price, method]
      );
    }

    // ─── 根据支付方式调用不同SDK ──────────────────
    if (method === 'wechat') {
      // TODO: 接入微信支付 JSAPI 或 H5
      // 文档：https://pay.weixin.qq.com/wiki/doc/apiv3/
      // 这里返回模拟数据，实际需要调用微信统一下单API
      res.json({
        code: 0,
        message: '微信支付下单成功（开发模式）',
        data: {
          method: 'wechat',
          out_trade_no: outTradeNo,
          amount: booking.lesson_price,
          // 实际返回：appId, timeStamp, nonceStr, package, signType, paySign（给前端调起支付）
          mock: true,
          pay_url: `https://wx.tenpay.com/cgi-bin/mmpayweb-bin/checkmweb?prepay_id=xxx`,
        },
      });
    } else {
      // TODO: 接入支付宝 H5 支付
      // 文档：https://opendocs.alipay.com/open/203/
      res.json({
        code: 0,
        message: '支付宝下单成功（开发模式）',
        data: {
          method: 'alipay',
          out_trade_no: outTradeNo,
          amount: booking.lesson_price,
          // 实际返回：form（HTML表单，前端直接 document.write 提交）
          mock: true,
        },
      });
    }
  } catch (err) {
    console.error('[Create Payment Error]', err);
    res.status(500).json({ code: 500, message: '创建支付订单失败' });
  }
});

// ─── 微信支付异步回调 ─────────────────────────────
router.post('/wechat/notify', async (req, res) => {
  // TODO: 验证微信签名，更新支付状态，触发订单确认
  // 注意：此接口不需要JWT鉴权，微信服务器直接回调
  console.log('[WeChat Notify]', req.body);

  try {
    // 1. 验证签名（生产必做！）
    // 2. 更新 payments 表 status = 'paid'
    // 3. 更新 bookings 表 status = 'confirmed'
    // 4. 发送站内通知给教师和学员

    // 微信要求固定格式的成功响应
    res.set('Content-Type', 'application/xml');
    res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
  } catch (err) {
    res.set('Content-Type', 'application/xml');
    res.send('<xml><return_code><![CDATA[FAIL]]></return_code></xml>');
  }
});

// ─── 支付宝异步回调 ──────────────────────────────
router.post('/alipay/notify', async (req, res) => {
  // TODO: 验证支付宝签名，更新支付状态
  console.log('[Alipay Notify]', req.body);

  try {
    // 支付宝要求返回纯文本 "success"
    res.send('success');
  } catch (err) {
    res.send('fail');
  }
});

// ─── 查询支付状态 ─────────────────────────────────
router.get('/status/:outTradeNo', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT status, paid_at, amount, method FROM payments WHERE out_trade_no = ?',
      [req.params.outTradeNo]
    );
    if (!rows.length) return res.status(404).json({ code: 404, message: '支付记录不存在' });
    res.json({ code: 0, data: rows[0] });
  } catch (err) {
    res.status(500).json({ code: 500, message: '查询失败' });
  }
});

module.exports = router;
