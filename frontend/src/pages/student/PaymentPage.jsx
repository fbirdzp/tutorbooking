import { useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import api from '../../utils/api';

export default function PaymentPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { bookingNo, amount } = location.state || {};
  const [method, setMethod] = useState('wechat');
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      const res = await api.post('/payment/create', {
        booking_id: parseInt(bookingId),
        method,
      });
      if (res.code === 0) {
        // TODO: 根据 method 调起对应支付
        // 微信：调起 wx.chooseWXPay(res.data)
        // 支付宝：document.write(res.data.form)
        alert('支付功能对接中（开发模式）\n实际需接入微信/支付宝SDK');
        navigate('/booking/success', { state: { bookingNo } });
      }
    } catch (err) {
      alert(err.message || '支付失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-12">
      <div className="card text-center">
        <h1 className="text-xl font-bold mb-2">完成支付</h1>
        <p className="text-gray-500 text-sm mb-6">订单号：{bookingNo}</p>

        <div className="text-4xl font-bold text-primary-600 mb-8">
          ¥{amount}
        </div>

        {/* 支付方式选择 */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => setMethod('wechat')}
            className={`flex-1 flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition-all ${
              method === 'wechat' ? 'border-green-500 bg-green-50' : 'border-gray-200'
            }`}
          >
            <span className="text-2xl">💚</span>
            <span className="text-sm font-medium">微信支付</span>
          </button>
          <button
            onClick={() => setMethod('alipay')}
            className={`flex-1 flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition-all ${
              method === 'alipay' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
            }`}
          >
            <span className="text-2xl">💙</span>
            <span className="text-sm font-medium">支付宝</span>
          </button>
        </div>

        <button
          onClick={handlePay}
          disabled={loading}
          className="btn-primary w-full py-3 text-base"
        >
          {loading ? '跳转中...' : `确认支付 ¥${amount}`}
        </button>

        <p className="text-xs text-gray-400 mt-4">
          支付即代表同意服务协议 · 支持上课前24小时取消退款
        </p>
      </div>
    </div>
  );
}
