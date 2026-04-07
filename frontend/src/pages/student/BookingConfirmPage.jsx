import { useState } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';

const SUBJECTS = ['数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理', '政治'];
const GRADES = ['小一', '小二', '小三', '小四', '小五', '小六', '初一', '初二', '初三', '高一', '高二', '高三'];

export default function BookingConfirmPage() {
  const { availabilityId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { teacher, slot } = location.state || {};

  const [form, setForm] = useState({ subject: '', grade: '', requirement: '' });
  const [loading, setLoading] = useState(false);

  if (!teacher || !slot) {
    return <div className="text-center py-32 text-gray-400">请从教师详情页选择时段</div>;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject) return alert('请选择科目');

    setLoading(true);
    try {
      const res = await api.post('/bookings', {
        availability_id: parseInt(availabilityId),
        ...form,
      });
      if (res.code === 0) {
        navigate(`/payment/${res.data.bookingId}`, {
          state: { bookingNo: res.data.bookingNo, amount: res.data.lessonPrice }
        });
      }
    } catch (err) {
      alert(err.message || '预约失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">确认预约</h1>

      {/* 预约信息摘要 */}
      <div className="card mb-6 bg-blue-50 border-blue-200">
        <div className="flex items-center gap-3 mb-3">
          <img
            src={teacher.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${teacher.name}`}
            alt={teacher.name}
            className="w-12 h-12 rounded-full"
          />
          <div>
            <p className="font-semibold">{teacher.name} 老师</p>
            <p className="text-sm text-gray-500">¥{teacher.hourly_price}/小时</p>
          </div>
        </div>
        <div className="text-sm text-gray-600 space-y-1">
          <p>📅 上课日期：<strong>{slot.date}</strong></p>
          <p>🕐 上课时间：<strong>{slot.start_time} - {slot.end_time}</strong></p>
          <p>💰 课程费用：<strong className="text-primary-600">¥{teacher.hourly_price}</strong></p>
        </div>
      </div>

      {/* 填写需求 */}
      <form onSubmit={handleSubmit} className="card space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">
            辅导科目 <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map(s => (
              <button
                type="button"
                key={s}
                onClick={() => setForm(f => ({ ...f, subject: s }))}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  form.subject === s
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'border-gray-300 text-gray-600 hover:border-primary-400'
                }`}
              >{s}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">学员年级</label>
          <select
            value={form.grade}
            onChange={e => setForm(f => ({ ...f, grade: e.target.value }))}
            className="input"
          >
            <option value="">请选择年级</option>
            {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 mb-1 block">学习需求（选填）</label>
          <textarea
            value={form.requirement}
            onChange={e => setForm(f => ({ ...f, requirement: e.target.value }))}
            placeholder="例如：孩子初二，数学成绩偏差，主要是几何和代数弱..."
            rows={3}
            className="input resize-none"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading ? '提交中...' : '确认预约 · 去支付'}
        </button>
      </form>
    </div>
  );
}
