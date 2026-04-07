import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import api from '../utils/api';
import useAuthStore from '../hooks/useAuthStore';

export default function TeacherDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(null);

  useEffect(() => {
    api.get(`/teachers/${id}`)
      .then(res => { if (res.code === 0) setData(res.data); })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex justify-center py-32">
      <div className="animate-spin w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full"></div>
    </div>
  );

  if (!data) return <div className="text-center py-32 text-gray-400">教师不存在</div>;

  const { teacher, slots, reviews } = data;

  // 将时段转换为 FullCalendar 事件格式
  const calendarEvents = slots.map(s => ({
    id: String(s.id),
    title: s.is_booked ? '已预约' : '可预约',
    start: `${s.date}T${s.start_time}`,
    end:   `${s.date}T${s.end_time}`,
    backgroundColor: s.is_booked ? '#d1d5db' : '#3b82f6',
    borderColor: s.is_booked ? '#9ca3af' : '#2563eb',
    extendedProps: { ...s },
  }));

  const handleEventClick = ({ event }) => {
    if (event.extendedProps.is_booked) return;
    setSelectedSlot(event.extendedProps);
  };

  const handleBook = () => {
    if (!user) {
      navigate('/login', { state: { from: `/teachers/${id}` } });
      return;
    }
    if (user.role !== 'student') {
      alert('请使用学员账号预约');
      return;
    }
    navigate(`/booking/${selectedSlot.id}`, { state: { teacher, slot: selectedSlot } });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* 教师基本信息 */}
      <div className="card mb-6">
        <div className="flex flex-col md:flex-row gap-6">
          <img
            src={teacher.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${teacher.name}`}
            alt={teacher.name}
            className="w-24 h-24 rounded-full object-cover mx-auto md:mx-0"
          />
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{teacher.name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-yellow-500 text-lg">{'★'.repeat(Math.round(teacher.rating || 5))}</span>
              <span className="text-gray-600">{(teacher.rating || 5).toFixed(1)} 分</span>
              <span className="text-gray-400">· 累计授课 {teacher.total_lessons} 次</span>
              {teacher.experience > 0 && <span className="text-gray-400">· 从教 {teacher.experience} 年</span>}
            </div>
            {teacher.school && <p className="text-gray-500 mt-1">🎓 {teacher.school}</p>}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {(teacher.subjects || '').split(',').filter(Boolean).map(s => (
                <span key={s} className="badge bg-blue-50 text-blue-700">{s}</span>
              ))}
              {(teacher.grade_levels || '').split(',').filter(Boolean).map(g => (
                <span key={g} className="badge bg-green-50 text-green-700">{g}</span>
              ))}
            </div>
          </div>
          <div className="text-center md:text-right">
            <div className="text-3xl font-bold text-primary-600">¥{teacher.hourly_price}</div>
            <div className="text-gray-400 text-sm">元/小时</div>
          </div>
        </div>
        {teacher.bio && <p className="mt-4 text-gray-600 border-t pt-4">{teacher.bio}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 日历 */}
        <div className="lg:col-span-2 card">
          <h2 className="text-lg font-semibold mb-4">📅 选择上课时间</h2>
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="timeGridWeek"
            locale="zh-cn"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'timeGridWeek,timeGridDay',
            }}
            events={calendarEvents}
            eventClick={handleEventClick}
            slotMinTime="07:00:00"
            slotMaxTime="22:00:00"
            allDaySlot={false}
            height="auto"
            buttonText={{ today: '今天', week: '周视图', day: '日视图' }}
          />
          <p className="text-xs text-gray-400 mt-2">点击蓝色时段即可预约，灰色时段已被预约</p>
        </div>

        {/* 右侧：选中时段 + 评价 */}
        <div className="space-y-6">
          {/* 已选时段 */}
          <div className="card">
            <h3 className="font-semibold mb-3">已选时段</h3>
            {selectedSlot ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  📅 {selectedSlot.date}
                </p>
                <p className="text-sm text-gray-600">
                  🕐 {selectedSlot.start_time} - {selectedSlot.end_time}
                </p>
                <p className="text-lg font-bold text-primary-600 mt-2">
                  ¥{teacher.hourly_price}
                </p>
                <button onClick={handleBook} className="btn-primary w-full mt-3">
                  立即预约
                </button>
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">
                请在日历中选择时段
              </p>
            )}
          </div>

          {/* 学员评价 */}
          <div className="card">
            <h3 className="font-semibold mb-3">学员评价</h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">暂无评价</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r, i) => (
                  <div key={i} className="border-b last:border-0 pb-3 last:pb-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">{r.student_name}</span>
                      <span className="text-yellow-500 text-xs">{'★'.repeat(r.rating)}</span>
                    </div>
                    {r.comment && <p className="text-sm text-gray-600 mt-1">{r.comment}</p>}
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(r.created_at).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
